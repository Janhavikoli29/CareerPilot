import { User } from '../models/User.js';
import { Job } from '../models/Job.js';
import { Company } from '../models/Company.js';
import { Application } from '../models/Application.js';
import { PlacementDrive } from '../models/PlacementDrive.js';
import { AIAnalysisHistory } from '../models/AIAnalysisHistory.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/regexHelper.js';

export class AdminService {
  /**
   * List and filter platform users with pagination
   */
  static async getUsers(queryParams) {
    const {
      page = 1,
      limit = 15,
      role,
      isActive,
      isApproved,
      search
    } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    if (role && role !== 'all') {
      filter.role = role;
    }

    if (isActive !== undefined && isActive !== 'all') {
      filter.isActive = String(isActive) === 'true';
    }

    if (isApproved !== undefined && isApproved !== 'all') {
      filter.isApproved = String(isApproved) === 'true';
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { college: searchRegex }
      ];
    }

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .select('-password -resetPasswordToken -resetPasswordExpire')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    return {
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }

  /**
   * Toggle user active/inactive status (cannot deactivate own account)
   */
  static async toggleUserStatus(adminUser, targetUserId) {
    if (adminUser._id.toString() === targetUserId.toString()) {
      throw new ApiError(400, 'Security violation: Administrators cannot deactivate their own account');
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    user.isActive = !user.isActive;
    await user.save();

    return {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isApproved: user.isApproved
    };
  }

  /**
   * Approve a registered placement officer
   */
  static async approveOfficer(adminUser, targetUserId) {
    const user = await User.findById(targetUserId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (user.role !== 'placement_officer') {
      throw new ApiError(400, 'Only placement officers require administrative approval');
    }

    user.isApproved = true;
    await user.save();

    return {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isApproved: user.isApproved
    };
  }

  /**
   * List partner companies with job counts
   */
  static async getCompanies(queryParams) {
    const { page = 1, limit = 20, search, industry, tier } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    if (industry && industry !== 'all') {
      filter.industry = industry;
    }

    if (tier && tier !== 'all') {
      filter.tier = tier;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: searchRegex },
        { industry: searchRegex },
        { headquarters: searchRegex }
      ];
    }

    const [total, companies] = await Promise.all([
      Company.countDocuments(filter),
      Company.find(filter)
        .sort({ name: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    // Attach active job count to each company
    const companyIds = companies.map((c) => c._id);
    const jobs = await Job.find({
      company: { $in: companyIds },
      isActive: true
    }).select('company');

    const jobCountMap = {};
    jobs.forEach((job) => {
      const cId = job.company?.toString();
      if (cId) {
        jobCountMap[cId] = (jobCountMap[cId] || 0) + 1;
      }
    });

    const enrichedCompanies = companies.map((company) => ({
      ...company,
      activeJobsCount: jobCountMap[company._id.toString()] || 0
    }));

    return {
      companies: enrichedCompanies,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }

  /**
   * Create a new partner company
   */
  static async createCompany(adminUser, companyData) {
    const existing = await Company.findOne({ name: companyData.name?.trim() });
    if (existing) {
      throw new ApiError(400, `Company with name "${companyData.name}" already exists`);
    }

    const company = await Company.create({
      ...companyData,
      name: companyData.name.trim(),
      createdBy: adminUser._id
    });

    return company;
  }

  /**
   * Update an existing partner company
   */
  static async updateCompany(companyId, updateData) {
    const company = await Company.findById(companyId);
    if (!company) {
      throw new ApiError(404, 'Company not found');
    }

    if (updateData.name && updateData.name.trim() !== company.name) {
      const existing = await Company.findOne({ name: updateData.name.trim() });
      if (existing) {
        throw new ApiError(400, `Company with name "${updateData.name}" already exists`);
      }
      company.name = updateData.name.trim();
    }

    if (updateData.website !== undefined) company.website = updateData.website;
    if (updateData.industry !== undefined) company.industry = updateData.industry;
    if (updateData.description !== undefined) company.description = updateData.description;
    if (updateData.headquarters !== undefined) company.headquarters = updateData.headquarters;
    if (updateData.tier !== undefined) company.tier = updateData.tier;
    if (updateData.logoUrl !== undefined) company.logoUrl = updateData.logoUrl;

    await company.save();
    return company;
  }

  /**
   * Platform-wide telemetry and overview statistics
   */
  static async getPlatformStats() {
    const [
      totalUsers,
      totalStudents,
      totalOfficers,
      totalAdmins,
      activeUsers,
      pendingOfficers,
      totalJobs,
      activeJobs,
      totalApplications,
      applicationsByStatusRaw,
      totalCompanies,
      totalDrives,
      totalAiAnalyses,
      aiBreakdownRaw
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'placement_officer' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'placement_officer', isApproved: false }),
      Job.countDocuments({}),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments({ isArchived: false }),
      Application.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Company.countDocuments({}),
      PlacementDrive.countDocuments({}),
      AIAnalysisHistory.countDocuments({}),
      AIAnalysisHistory.aggregate([
        { $group: { _id: '$analysisType', count: { $sum: 1 } } }
      ])
    ]);

    const applicationsByStatus = {};
    applicationsByStatusRaw.forEach((item) => {
      applicationsByStatus[item._id] = item.count;
    });

    const aiBreakdown = {};
    aiBreakdownRaw.forEach((item) => {
      aiBreakdown[item._id] = item.count;
    });

    return {
      users: {
        total: totalUsers,
        students: totalStudents,
        officers: totalOfficers,
        admins: totalAdmins,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
        pendingApprovals: pendingOfficers
      },
      jobs: {
        total: totalJobs,
        active: activeJobs,
        closed: totalJobs - activeJobs
      },
      applications: {
        total: totalApplications,
        byStatus: applicationsByStatus
      },
      companies: totalCompanies,
      drives: totalDrives,
      ai: {
        totalAnalyses: totalAiAnalyses,
        byType: aiBreakdown
      }
    };
  }
}
