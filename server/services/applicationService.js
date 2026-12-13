import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';

export class ApplicationService {
  static async apply(userId, applicationData) {
    const { jobId, resumeId, notes = '', recruiter } = applicationData;

    const job = await Job.findById(jobId);
    if (!job || !job.isActive) {
      throw new ApiError(404, 'Job posting not found or is no longer accepting applications');
    }

    // 1. Deadline check
    if (new Date(job.deadline) < new Date()) {
      throw new ApiError(
        400,
        `Application deadline expired on ${new Date(job.deadline).toLocaleDateString()}`
      );
    }

    // 2. Check for duplicate application
    const existingApplication = await Application.findOne({
      student: userId,
      job: jobId
    });

    if (existingApplication) {
      throw new ApiError(400, 'You have already applied for this position');
    }

    // 3. Student profile & Eligibility verification
    const profile = await StudentProfile.findOne({ user: userId });
    if (!profile) {
      throw new ApiError(
        400,
        'Please complete your student profile before applying for jobs'
      );
    }

    if (job.eligibility) {
      if (
        job.eligibility.minCgpa !== undefined &&
        profile.cgpa < job.eligibility.minCgpa
      ) {
        throw new ApiError(
          400,
          `Ineligible: Minimum CGPA required is ${job.eligibility.minCgpa}. Your CGPA is ${profile.cgpa}.`
        );
      }

      if (
        job.eligibility.branches &&
        job.eligibility.branches.length > 0 &&
        !job.eligibility.branches.includes(profile.branch)
      ) {
        throw new ApiError(
          400,
          `Ineligible: This position is open to branches: ${job.eligibility.branches.join(', ')}. Your branch is ${profile.branch}.`
        );
      }

      if (
        job.eligibility.graduationYears &&
        job.eligibility.graduationYears.length > 0 &&
        !job.eligibility.graduationYears.includes(profile.graduationYear)
      ) {
        throw new ApiError(
          400,
          `Ineligible: Eligible graduation years: ${job.eligibility.graduationYears.join(', ')}. Your year is ${profile.graduationYear}.`
        );
      }
    }

    // 4. Create application
    const application = await Application.create({
      student: userId,
      job: jobId,
      resumeUsed: resumeId || undefined,
      status: 'Applied',
      notes,
      recruiter: recruiter || {},
      statusHistory: [
        {
          status: 'Applied',
          changedAt: new Date(),
          notes: notes ? `Applied with notes: ${notes}` : 'Application submitted',
          updatedBy: userId
        }
      ]
    });

    // 5. Create in-app notification
    await Notification.create({
      recipient: userId,
      title: 'Application Submitted',
      message: `Your application for ${job.title} at ${job.companyName} was submitted successfully.`,
      type: 'application_update',
      link: '/student/applications'
    });

    return application;
  }

  static async getMyApplications(userId, queryParams) {
    const {
      page = 1,
      limit = 50,
      search,
      status,
      isArchived = 'false',
      sort = 'newest'
    } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {
      student: userId,
      isArchived: isArchived === 'true'
    };

    if (status) {
      filter.status = status;
    }

    let sortObj = { appliedAt: -1 };
    if (sort === 'interview_soon') {
      sortObj = { interviewDate: 1 };
    }

    const [total, applications] = await Promise.all([
      Application.countDocuments(filter),
      Application.find(filter)
        .populate({
          path: 'job',
          populate: { path: 'company', select: 'name logoUrl website industry tier' }
        })
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
    ]);

    // Client search filter across job title and company if provided
    let results = applications;
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      results = applications.filter((app) => {
        const titleMatch = app.job?.title?.toLowerCase().includes(q);
        const compMatch = app.job?.companyName?.toLowerCase().includes(q);
        return titleMatch || compMatch;
      });
    }

    return {
      applications: results,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }

  static async getApplicationById(applicationId, user) {
    const application = await Application.findById(applicationId)
      .populate({
        path: 'job',
        populate: { path: 'company', select: 'name logoUrl website industry tier' }
      })
      .populate('student', 'fullName email college')
      .populate('statusHistory.updatedBy', 'fullName role');

    if (!application) {
      throw new ApiError(404, 'Application not found');
    }

    // Ownership verification (return 404 for other users' resources)
    const isOwnerStudent = application.student._id.toString() === user._id.toString();
    const isPostingOfficer =
      user.role === 'placement_officer' &&
      application.job?.postedBy?.toString() === user._id.toString();
    const isAdmin = user.role === 'admin';

    if (!isOwnerStudent && !isPostingOfficer && !isAdmin) {
      throw new ApiError(404, 'Application not found');
    }

    return application;
  }

  static async updateStatus(applicationId, updateData, user) {
    const { status, notes, interviewDate } = updateData;

    const application = await Application.findById(applicationId).populate('job');
    if (!application) {
      throw new ApiError(404, 'Application not found');
    }

    // Ownership check
    const isOwnerStudent = application.student.toString() === user._id.toString();
    const isPostingOfficer =
      user.role === 'placement_officer' &&
      application.job?.postedBy?.toString() === user._id.toString();
    const isAdmin = user.role === 'admin';

    if (!isOwnerStudent && !isPostingOfficer && !isAdmin) {
      throw new ApiError(404, 'Application not found');
    }

    application.status = status;
    if (interviewDate !== undefined) {
      application.interviewDate = interviewDate ? new Date(interviewDate) : null;
    }

    application.statusHistory.push({
      status,
      changedAt: new Date(),
      notes: notes || `Status updated to ${status}`,
      updatedBy: user._id
    });

    await application.save();

    // Create notification for student if updated by officer/admin
    if (!isOwnerStudent) {
      await Notification.create({
        recipient: application.student,
        title: 'Application Status Updated',
        message: `Your application status for ${application.job?.title} was updated to ${status}.`,
        type: 'application_update',
        link: '/student/applications'
      });
    }

    return application;
  }

  static async updateNotesAndRecruiter(applicationId, updateData, user) {
    const application = await Application.findById(applicationId);
    if (!application) {
      throw new ApiError(404, 'Application not found');
    }

    if (application.student.toString() !== user._id.toString() && user.role !== 'admin') {
      throw new ApiError(404, 'Application not found');
    }

    if (updateData.notes !== undefined) application.notes = updateData.notes;
    if (updateData.interviewDate !== undefined) {
      application.interviewDate = updateData.interviewDate
        ? new Date(updateData.interviewDate)
        : null;
    }
    if (updateData.recruiter) {
      application.recruiter = {
        ...application.recruiter?.toObject(),
        ...updateData.recruiter
      };
    }

    await application.save();
    return application;
  }

  static async deleteApplication(applicationId, user) {
    const application = await Application.findById(applicationId);
    if (!application) {
      throw new ApiError(404, 'Application not found');
    }

    if (application.student.toString() !== user._id.toString() && user.role !== 'admin') {
      throw new ApiError(404, 'Application not found');
    }

    // Toggle archive or delete
    application.isArchived = true;
    await application.save();

    return { message: 'Application archived successfully' };
  }

  static async getStudentDashboardStats(userId) {
    const applications = await Application.find({
      student: userId,
      isArchived: false
    }).populate({
      path: 'job',
      populate: { path: 'company', select: 'name logoUrl tier' }
    });

    // Count totals
    const counts = {
      total: applications.length,
      applied: 0,
      underReview: 0,
      shortlisted: 0,
      interviewScheduled: 0,
      selected: 0,
      rejected: 0
    };

    applications.forEach((app) => {
      switch (app.status) {
        case 'Applied':
          counts.applied++;
          break;
        case 'Under Review':
          counts.underReview++;
          break;
        case 'Shortlisted':
          counts.shortlisted++;
          break;
        case 'Interview Scheduled':
          counts.interviewScheduled++;
          break;
        case 'Selected':
          counts.selected++;
          break;
        case 'Rejected':
          counts.rejected++;
          break;
      }
    });

    // Recharts Donut Data
    const statusDistribution = [
      { name: 'Applied', value: counts.applied, color: '#6366F1' },
      { name: 'Under Review', value: counts.underReview, color: '#F59E0B' },
      { name: 'Shortlisted', value: counts.shortlisted, color: '#8B5CF6' },
      { name: 'Interviews', value: counts.interviewScheduled, color: '#0EA5E9' },
      { name: 'Selected', value: counts.selected, color: '#16A34A' },
      { name: 'Rejected', value: counts.rejected, color: '#EF4444' }
    ].filter((item) => item.value > 0);

    // Recharts Monthly Cadence (last 6 months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyMap = {};

    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
      monthlyMap[key] = 0;
    }

    applications.forEach((app) => {
      const d = new Date(app.appliedAt);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
      if (monthlyMap[key] !== undefined) {
        monthlyMap[key]++;
      }
    });

    const monthlyActivity = Object.keys(monthlyMap).map((month) => ({
      month,
      applications: monthlyMap[month]
    }));

    // Upcoming Interviews
    const upcomingInterviews = applications
      .filter((app) => app.interviewDate && new Date(app.interviewDate) >= new Date())
      .sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate))
      .slice(0, 5)
      .map((app) => ({
        id: app._id,
        jobTitle: app.job?.title,
        companyName: app.job?.companyName,
        interviewDate: app.interviewDate,
        recruiter: app.recruiter
      }));

    // Recent 5 Applications
    const recentApplications = [...applications]
      .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
      .slice(0, 5);

    return {
      counts,
      statusDistribution,
      monthlyActivity,
      upcomingInterviews,
      recentApplications
    };
  }
}
