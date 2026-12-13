import { Job } from '../models/Job.js';
import { Company } from '../models/Company.js';
import { Bookmark } from '../models/Bookmark.js';
import { Application } from '../models/Application.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/regexHelper.js';

export class JobService {
  static async getJobs(queryParams, userId = null) {
    const {
      page = 1,
      limit = 12,
      search,
      location,
      jobType,
      skills,
      minSalary,
      maxSalary,
      minCgpa,
      sort = 'newest',
      bookmarkedOnly
    } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { isActive: true };

    // Search filter across title and companyName
    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: searchRegex },
        { companyName: searchRegex },
        { requiredTechnicalSkills: searchRegex }
      ];
    }

    // Location filter
    if (location && location.trim()) {
      filter.location = new RegExp(escapeRegex(location.trim()), 'i');
    }

    // Job type filter
    if (jobType) {
      filter.jobType = jobType;
    }

    // Skills filter (comma-separated)
    if (skills && skills.trim()) {
      const skillList = skills.split(',').map((s) => new RegExp(escapeRegex(s.trim()), 'i'));
      filter.requiredTechnicalSkills = { $in: skillList };
    }

    // Salary filter
    if (minSalary !== undefined && minSalary > 0) {
      filter.salaryMax = { $gte: Number(minSalary) };
    }
    if (maxSalary !== undefined && maxSalary > 0) {
      filter.salaryMin = { $lte: Number(maxSalary) };
    }

    // CGPA filter
    if (minCgpa !== undefined && minCgpa > 0) {
      filter['eligibility.minCgpa'] = { $lte: Number(minCgpa) };
    }

    // Filter bookmarked only if requested and user is authenticated
    if (bookmarkedOnly === 'true' && userId) {
      const userBookmarks = await Bookmark.find({ user: userId }).select('job');
      const bookmarkedJobIds = userBookmarks.map((b) => b.job);
      filter._id = { $in: bookmarkedJobIds };
    }

    // Sort definition
    let sortObj = { createdAt: -1 };
    if (sort === 'salary_high') {
      sortObj = { salaryMax: -1, createdAt: -1 };
    } else if (sort === 'salary_low') {
      sortObj = { salaryMin: 1, createdAt: -1 };
    } else if (sort === 'deadline') {
      sortObj = { deadline: 1 };
    }

    const [total, jobs] = await Promise.all([
      Job.countDocuments(filter),
      Job.find(filter)
        .populate('company', 'name logoUrl website industry tier')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
    ]);

    // Annotate with user bookmark and application status if authenticated
    let userBookmarkedIds = new Set();
    let userAppliedIds = new Set();

    if (userId) {
      const [bookmarks, applications] = await Promise.all([
        Bookmark.find({ user: userId }).select('job'),
        Application.find({ student: userId }).select('job')
      ]);
      userBookmarkedIds = new Set(bookmarks.map((b) => b.job.toString()));
      userAppliedIds = new Set(applications.map((a) => a.job.toString()));
    }

    const annotatedJobs = jobs.map((job) => {
      const jobObj = job.toObject();
      jobObj.isBookmarked = userBookmarkedIds.has(job._id.toString());
      jobObj.hasApplied = userAppliedIds.has(job._id.toString());
      return jobObj;
    });

    return {
      jobs: annotatedJobs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }

  static async getJobById(jobId, userId = null) {
    const job = await Job.findById(jobId)
      .populate('company', 'name logoUrl website industry headquarters tier description')
      .populate('postedBy', 'fullName email role college');

    if (!job) {
      throw new ApiError(404, 'Job posting not found');
    }

    const jobObj = job.toObject();

    // Default metadata
    jobObj.isBookmarked = false;
    jobObj.hasApplied = false;
    jobObj.isEligible = true;
    jobObj.ineligibilityReasons = [];

    if (userId) {
      const [bookmark, application, profile] = await Promise.all([
        Bookmark.findOne({ user: userId, job: jobId }),
        Application.findOne({ student: userId, job: jobId }),
        StudentProfile.findOne({ user: userId })
      ]);

      jobObj.isBookmarked = !!bookmark;
      jobObj.hasApplied = !!application;
      if (application) {
        jobObj.applicationStatus = application.status;
      }

      // Check eligibility if user is student
      if (profile) {
        const reasons = [];

        // 1. CGPA check
        if (
          job.eligibility?.minCgpa &&
          profile.cgpa !== undefined &&
          profile.cgpa < job.eligibility.minCgpa
        ) {
          reasons.push(
            `Minimum CGPA required is ${job.eligibility.minCgpa}. Your CGPA is ${profile.cgpa}.`
          );
        }

        // 2. Branch check
        if (
          job.eligibility?.branches &&
          job.eligibility.branches.length > 0 &&
          profile.branch &&
          !job.eligibility.branches.includes(profile.branch)
        ) {
          reasons.push(
            `Eligible branches: ${job.eligibility.branches.join(', ')}. Your branch is ${profile.branch}.`
          );
        }

        // 3. Graduation year check
        if (
          job.eligibility?.graduationYears &&
          job.eligibility.graduationYears.length > 0 &&
          profile.graduationYear &&
          !job.eligibility.graduationYears.includes(profile.graduationYear)
        ) {
          reasons.push(
            `Eligible graduation years: ${job.eligibility.graduationYears.join(', ')}. Your year is ${profile.graduationYear}.`
          );
        }

        // 4. Deadline check
        if (new Date(job.deadline) < new Date()) {
          reasons.push(`Application deadline expired on ${new Date(job.deadline).toLocaleDateString()}.`);
        }

        jobObj.ineligibilityReasons = reasons;
        jobObj.isEligible = reasons.length === 0;
      }
    }

    return jobObj;
  }

  static async toggleBookmark(jobId, userId) {
    const job = await Job.findById(jobId);
    if (!job) {
      throw new ApiError(404, 'Job not found');
    }

    const existing = await Bookmark.findOne({ user: userId, job: jobId });
    if (existing) {
      await Bookmark.deleteOne({ _id: existing._id });
      return { isBookmarked: false, message: 'Job removed from bookmarks' };
    } else {
      await Bookmark.create({ user: userId, job: jobId });
      return { isBookmarked: true, message: 'Job saved to bookmarks' };
    }
  }

  static async getMyBookmarks(userId, queryParams) {
    const page = Math.max(1, parseInt(queryParams.page || 1, 10));
    const limit = Math.min(50, Math.max(1, parseInt(queryParams.limit || 12, 10)));
    const skip = (page - 1) * limit;

    const [total, bookmarks] = await Promise.all([
      Bookmark.countDocuments({ user: userId }),
      Bookmark.find({ user: userId })
        .populate({
          path: 'job',
          populate: { path: 'company', select: 'name logoUrl website industry tier' }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ]);

    const jobs = bookmarks
      .filter((b) => b.job && b.job.isActive)
      .map((b) => {
        const j = b.job.toObject();
        j.isBookmarked = true;
        return j;
      });

    return {
      jobs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }

  static async createJob(jobData, user) {
    let companyId = jobData.companyId;

    if (!companyId && jobData.companyName) {
      // Find or create company
      let comp = await Company.findOne({ name: new RegExp(`^${escapeRegex(jobData.companyName.trim())}$`, 'i') });
      if (!comp) {
        comp = await Company.create({
          name: jobData.companyName.trim(),
          industry: 'Technology',
          createdBy: user._id
        });
      }
      companyId = comp._id;
    }

    const job = await Job.create({
      ...jobData,
      company: companyId,
      postedBy: user._id
    });

    return job;
  }

  static async updateJob(jobId, updateData, user) {
    const job = await Job.findById(jobId);
    if (!job) {
      throw new ApiError(404, 'Job not found');
    }

    // Ownership check: Officer can only update own jobs; Admin can update any
    if (user.role === 'placement_officer' && job.postedBy.toString() !== user._id.toString()) {
      throw new ApiError(404, 'Job posting not found or you are not authorized to modify it');
    }

    Object.assign(job, updateData);
    await job.save();

    return job;
  }

  static async deleteJob(jobId, user) {
    const job = await Job.findById(jobId);
    if (!job) {
      throw new ApiError(404, 'Job not found');
    }

    if (user.role === 'placement_officer' && job.postedBy.toString() !== user._id.toString()) {
      throw new ApiError(404, 'Job posting not found or you are not authorized to delete it');
    }

    // Soft delete by setting isActive to false
    job.isActive = false;
    await job.save();

    return { message: 'Job posting deactivated successfully' };
  }
}
