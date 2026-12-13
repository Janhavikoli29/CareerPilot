import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { PlacementDrive } from '../models/PlacementDrive.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/regexHelper.js';

export class OfficerService {
  /**
   * Filter and search student directory
   */
  static async getStudents(queryParams) {
    const {
      page = 1,
      limit = 15,
      search,
      branch,
      graduationYear,
      minCgpa,
      skills
    } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const profileFilter = {};

    if (branch && branch !== 'all') {
      profileFilter.branch = branch;
    }

    if (graduationYear && graduationYear !== 'all') {
      profileFilter.graduationYear = Number(graduationYear);
    }

    if (minCgpa !== undefined && minCgpa > 0) {
      profileFilter.cgpa = { $gte: Number(minCgpa) };
    }

    if (skills && skills.trim()) {
      const skillRegexes = skills
        .split(',')
        .map((s) => new RegExp(escapeRegex(s.trim()), 'i'));
      profileFilter.skills = { $in: skillRegexes };
    }

    // If searching by name or email, query User collection first
    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingUsers = await User.find({
        role: 'student',
        $or: [{ fullName: searchRegex }, { email: searchRegex }]
      }).select('_id');

      const userIds = matchingUsers.map((u) => u._id);
      profileFilter.user = { $in: userIds };
    }

    const [total, profiles] = await Promise.all([
      StudentProfile.countDocuments(profileFilter),
      StudentProfile.find(profileFilter)
        .populate('user', 'fullName email role isActive createdAt')
        .sort({ cgpa: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    // Attach student application count and selection status
    const studentUserIds = profiles.map((p) => p.user?._id).filter(Boolean);
    const applications = await Application.find({
      student: { $in: studentUserIds }
    }).select('student status');

    const appMap = new Map();
    applications.forEach((app) => {
      const sId = app.student.toString();
      if (!appMap.has(sId)) {
        appMap.set(sId, { count: 0, isSelected: false });
      }
      const current = appMap.get(sId);
      current.count += 1;
      if (app.status === 'Selected') {
        current.isSelected = true;
      }
    });

    const enrichedProfiles = profiles.map((p) => {
      const sId = p.user?._id?.toString();
      const meta = appMap.get(sId) || { count: 0, isSelected: false };
      return {
        ...p,
        applicationCount: meta.count,
        isPlaced: meta.isSelected
      };
    });

    return {
      students: enrichedProfiles,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }

  /**
   * View all applications across officer's posted jobs
   */
  static async getOfficerApplications(user, queryParams) {
    const { page = 1, limit = 15, status, jobId, search } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { isArchived: false };

    // If officer, constrain to jobs posted by this officer
    if (user.role === 'placement_officer') {
      const myJobs = await Job.find({ postedBy: user._id }).select('_id');
      const myJobIds = myJobs.map((j) => j._id.toString());
      if (jobId) {
        filter.job = myJobIds.includes(jobId.toString()) ? jobId : { $in: [] };
      } else {
        filter.job = { $in: myJobIds };
      }
    } else if (jobId) {
      filter.job = jobId;
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingUsers = await User.find({
        role: 'student',
        $or: [{ fullName: searchRegex }, { email: searchRegex }]
      }).select('_id');

      filter.student = { $in: matchingUsers.map((u) => u._id) };
    }

    const [total, applications] = await Promise.all([
      Application.countDocuments(filter),
      Application.find(filter)
        .populate('student', 'fullName email')
        .populate('job', 'title location jobType companyName salaryMin salaryMax')
        .sort({ appliedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    return {
      applications,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }

  /**
   * Update student application stage with notification & audit log
   */
  static async updateApplicationStage(user, applicationId, updateData) {
    const { status, note, interviewDate } = updateData;

    const application = await Application.findById(applicationId)
      .populate('job', 'title companyName postedBy')
      .populate('student', 'fullName email');

    if (!application) {
      throw new ApiError(404, 'Application not found');
    }

    // Verify officer posted this job or is admin
    if (
      user.role === 'placement_officer' &&
      application.job?.postedBy?.toString() !== user._id.toString()
    ) {
      throw new ApiError(404, 'Application not found or unauthorized to manage this application');
    }

    const previousStatus = application.status;
    application.status = status;

    if (interviewDate) {
      application.interviewDate = new Date(interviewDate);
    }

    application.statusHistory.push({
      status,
      changedAt: new Date(),
      notes: note || `Stage updated from ${previousStatus} to ${status} by placement cell.`,
      updatedBy: user._id
    });

    await application.save();

    // Send in-app notification to the student
    await Notification.create({
      recipient: application.student._id,
      title: `Application Status: ${status}`,
      message: `Your application for ${application.job?.title} at ${application.job?.companyName} is now "${status}".`,
      type: status === 'Interview Scheduled' ? 'interview_alert' : 'application_update',
      link: '/student/applications'
    });

    return application;
  }

  /**
   * Jobs posted by officer (or all jobs for admin) with applicant counts
   */
  static async getJobs(user, queryParams = {}) {
    const { page = 1, limit = 20, search } = queryParams;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (user.role === 'placement_officer') {
      filter.postedBy = user._id;
    }
    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: searchRegex }, { companyName: searchRegex }, { location: searchRegex }];
    }

    const [total, jobs] = await Promise.all([
      Job.countDocuments(filter),
      Job.find(filter)
        .populate('company', 'name logoUrl industry tier')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    const jobIds = jobs.map((j) => j._id);
    const appCounts = await Application.aggregate([
      { $match: { job: { $in: jobIds }, isArchived: false } },
      { $group: { _id: '$job', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(appCounts.map((c) => [c._id.toString(), c.count]));

    const enrichedJobs = jobs.map((job) => ({
      ...job,
      applicantCount: countMap.get(job._id.toString()) || 0
    }));

    return {
      jobs: enrichedJobs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }

  /**
   * Placement Drives management
   */
  static async getDrives(queryParams) {
    const { status } = queryParams;
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }

    const drives = await PlacementDrive.find(filter)
      .populate('company', 'name logoUrl website industry')
      .populate('coordinators', 'fullName email')
      .sort({ driveDate: 1 });

    return drives;
  }

  static async createDrive(user, driveData) {
    let companyId = driveData.company;

    if (!companyId && driveData.companyName) {
      let comp = await Company.findOne({
        name: new RegExp(`^${escapeRegex(driveData.companyName.trim())}$`, 'i')
      });
      if (!comp) {
        comp = await Company.create({
          name: driveData.companyName.trim(),
          industry: 'Technology',
          createdBy: user._id
        });
      }
      companyId = comp._id;
    }

    if (!companyId) {
      throw new ApiError(400, 'Please select or enter a partner company for this drive');
    }

    let normalizedEligibility = driveData.eligibilityCriteria;
    if (typeof normalizedEligibility === 'string') {
      const minMatch = normalizedEligibility.match(/(\d+(?:\.\d+)?)/);
      normalizedEligibility = {
        minCgpa: minMatch ? parseFloat(minMatch[1]) : 7.0,
        allowedBranches: ['Computer Science', 'Information Technology', 'Data Science & AI'],
        graduationYear: 2026
      };
    }

    const drive = await PlacementDrive.create({
      title: driveData.title,
      company: companyId,
      academicYear: driveData.academicYear || '2025-2026',
      description: driveData.description || '',
      driveDate: driveData.driveDate,
      venueOrLink: driveData.venueOrLink || driveData.venue || 'Campus Auditorium / Virtual',
      eligibilityCriteria: normalizedEligibility || {
        minCgpa: 7.0,
        allowedBranches: ['Computer Science', 'Information Technology', 'Data Science & AI'],
        graduationYear: 2026
      },
      status: driveData.status || 'Upcoming',
      coordinators: [user._id]
    });

    return await drive.populate('company', 'name logoUrl website industry');
  }

  static async updateDrive(driveId, updateData) {
    const drive = await PlacementDrive.findById(driveId);
    if (!drive) {
      throw new ApiError(404, 'Placement drive not found');
    }

    Object.assign(drive, updateData);
    await drive.save();
    return drive;
  }

  /**
   * Placement metrics & institutional statistics
   */
  static async getPlacementStats(user) {
    const [
      totalStudents,
      placedStudents,
      totalJobs,
      totalDrives,
      totalApplications
    ] = await Promise.all([
      User.countDocuments({ role: 'student', isActive: true }),
      Application.distinct('student', { status: 'Selected' }),
      Job.countDocuments({ isActive: true }),
      PlacementDrive.countDocuments({}),
      Application.countDocuments({ isArchived: false })
    ]);

    const placedCount = placedStudents.length;
    const placementRate = totalStudents > 0 ? Math.round((placedCount / totalStudents) * 100) : 0;

    // Branch-wise placement metrics
    const branches = [
      'Computer Science',
      'Information Technology',
      'Electronics & Communication',
      'Data Science & AI',
      'Mechanical Engineering'
    ];

    const branchStats = await Promise.all(
      branches.map(async (branchName) => {
        const studentProfiles = await StudentProfile.find({ branch: branchName }).select('user');
        const studentIds = studentProfiles.map((p) => p.user);
        const totalInBranch = studentIds.length;

        const placedInBranch = await Application.distinct('student', {
          student: { $in: studentIds },
          status: 'Selected'
        });

        const rate = totalInBranch > 0 ? Math.round((placedInBranch.length / totalInBranch) * 100) : 0;

        return {
          branch: branchName,
          total: totalInBranch,
          placed: placedInBranch.length,
          placementRate: rate
        };
      })
    );

    return {
      totalStudents,
      placedStudents: placedCount,
      unplacedStudents: Math.max(0, totalStudents - placedCount),
      placementRate,
      totalJobs,
      totalDrives,
      totalApplications,
      branchStats
    };
  }
}
