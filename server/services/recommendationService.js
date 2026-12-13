import { StudentProfile } from '../models/StudentProfile.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { Bookmark } from '../models/Bookmark.js';
import { GeminiService } from './geminiService.js';
import { ApiError } from '../utils/ApiError.js';

export class RecommendationService {
  /**
   * Normalizes skill strings for robust matching (e.g., "React.js" -> "react", "Node JS" -> "nodejs")
   */
  static normalizeSkill(skill) {
    if (!skill || typeof skill !== 'string') return '';
    return skill
      .toLowerCase()
      .trim()
      .replace(/[\s\-_.]+/g, '');
  }

  /**
   * Get personalized job recommendations for a student
   * Step 1: Deterministic filtering and skill overlap calculation
   * Step 2: Gemini AI candidate ranking & rationale writing (with fallback)
   */
  static async getRecommendationsForStudent(userId, options = {}) {
    const { limit = 10, minMatch = 0 } = options;

    const profile = await StudentProfile.findOne({ user: userId });
    if (!profile) {
      throw new ApiError(
        404,
        'Student profile not found. Please complete your profile to receive personalized recommendations.'
      );
    }

    // 1. Fetch jobs student has already applied to and bookmarked
    const [existingApplications, existingBookmarks] = await Promise.all([
      Application.find({ student: userId }).select('job'),
      Bookmark.find({ user: userId }).select('job')
    ]);
    const appliedJobIds = new Set(existingApplications.map((app) => app.job.toString()));
    const bookmarkedJobIds = new Set(existingBookmarks.map((b) => b.job.toString()));

    // 2. Fetch active jobs that have not expired and student hasn't applied to
    const now = new Date();
    const candidateJobs = await Job.find({
      isActive: true,
      deadline: { $gt: now },
      _id: { $nin: Array.from(appliedJobIds) }
    })
      .populate('company', 'name logoUrl website industry')
      .lean();

    if (!candidateJobs || candidateJobs.length === 0) {
      return {
        recommendations: [],
        totalAvailable: 0,
        isAiPowered: false,
        message: 'No open jobs available matching your profile criteria at this time.'
      };
    }

    // 3. Filter by academic eligibility (CGPA, Branch, Graduation Year)
    const eligibleJobs = candidateJobs.filter((job) => {
      // Check CGPA cutoff
      if (job.eligibility?.minCgpa && profile.cgpa < job.eligibility.minCgpa) {
        return false;
      }
      // Check Branch restriction
      if (
        job.eligibility?.branches?.length > 0 &&
        profile.branch &&
        !job.eligibility.branches.includes(profile.branch)
      ) {
        return false;
      }
      // Check Graduation Year
      if (
        job.eligibility?.graduationYears?.length > 0 &&
        profile.graduationYear &&
        !job.eligibility.graduationYears.includes(profile.graduationYear)
      ) {
        return false;
      }
      return true;
    });

    if (eligibleJobs.length === 0) {
      return {
        recommendations: [],
        totalAvailable: candidateJobs.length,
        isAiPowered: false,
        message: 'No campus roles currently meet your academic eligibility criteria.'
      };
    }

    // 4. Build student normalized skill set
    const studentRawSkills = profile.skills || [];
    const studentSkillMap = new Map();
    studentRawSkills.forEach((s) => {
      studentSkillMap.set(this.normalizeSkill(s), s);
    });

    const preferredLocations = (profile.preferredLocations || []).map((l) => l.toLowerCase().trim());
    const preferredRoles = (profile.preferredRoles || []).map((r) => r.toLowerCase().trim());

    // 5. Deterministic Scoring & Overlap Calculation
    const scoredCandidates = eligibleJobs.map((job) => {
      const reqSkills = job.requiredTechnicalSkills || [];
      const matchingSkills = [];
      const missingSkills = [];

      reqSkills.forEach((req) => {
        const normReq = this.normalizeSkill(req);
        let found = false;

        for (const [normUser, originalUser] of studentSkillMap.entries()) {
          if (
            normUser === normReq ||
            normUser.includes(normReq) ||
            normReq.includes(normUser)
          ) {
            matchingSkills.push(req);
            found = true;
            break;
          }
        }

        if (!found) {
          missingSkills.push(req);
        }
      });

      // Calculate base score from skills overlap
      const totalReq = Math.max(reqSkills.length, 1);
      const skillMatchRatio = matchingSkills.length / totalReq;
      let calculatedScore = skillMatchRatio * 75;

      // Bonus for location preference
      const locationMatch = preferredLocations.some((prefLoc) =>
        job.location?.toLowerCase().includes(prefLoc)
      );
      if (locationMatch) calculatedScore += 12;

      // Bonus for preferred role match
      const roleMatch = preferredRoles.some((prefRole) =>
        job.title?.toLowerCase().includes(prefRole)
      );
      if (roleMatch) calculatedScore += 13;

      // Bound between 30 and 98
      const matchPercentage = Math.min(98, Math.max(30, Math.round(calculatedScore)));

      // Generate initial deterministic rationale
      let reason = '';
      if (matchingSkills.length > 0) {
        reason = `Matches your key competencies in ${matchingSkills.slice(0, 3).join(', ')} with your ${profile.branch} background.`;
      } else {
        reason = `Strong career growth potential in ${job.location} aligning with your engineering education.`;
      }

      return {
        job,
        jobId: job._id.toString(),
        matchPercentage,
        matchingSkills,
        missingSkills,
        reason
      };
    });

    // 6. Sort by matchPercentage descending and take candidate pool
    scoredCandidates.sort((a, b) => b.matchPercentage - a.matchPercentage);
    const candidatePool = scoredCandidates.slice(0, Math.max(limit, 10));

    // 7. Re-rank with Gemini AI (with fallback & strict ID verification)
    const result = await GeminiService.rankJobRecommendations(
      {
        skills: profile.skills,
        branch: profile.branch,
        cgpa: profile.cgpa,
        preferredRoles: profile.preferredRoles,
        preferredLocations: profile.preferredLocations
      },
      candidatePool,
      userId
    );

    // Apply minMatch filter if specified and slice to requested limit
    const finalRecommendations = (result.recommendations || candidatePool)
      .filter((r) => r.matchPercentage >= minMatch)
      .slice(0, limit)
      .map((r) => ({
        ...r,
        isBookmarked: bookmarkedJobIds.has(r.jobId)
      }));

    return {
      recommendations: finalRecommendations,
      totalCount: finalRecommendations.length,
      isAiPowered: result.isAiPowered,
      modelUsed: result.modelUsed,
      disclaimer: result.disclaimer,
      studentSkillsCount: studentRawSkills.length
    };
  }
}
