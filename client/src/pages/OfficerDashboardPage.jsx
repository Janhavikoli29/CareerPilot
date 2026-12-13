import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { officerService } from '../services/officerService';
import { jobService } from '../services/jobService';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  Users,
  Briefcase,
  Calendar,
  TrendingUp,
  CheckCircle,
  Clock,
  Filter,
  Search,
  PlusCircle,
  Loader2,
  Building,
  UserCheck,
  X,
  Edit3,
  Trash2,
  MapPin
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

const BRANCH_OPTIONS = [
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Data Science & AI',
  'Electrical Engineering',
  'Mechanical Engineering'
];

const EMPTY_JOB_FORM = {
  title: '',
  companyName: '',
  description: '',
  location: 'Bangalore',
  jobType: 'Full-time',
  salaryMin: 800000,
  salaryMax: 1500000,
  skillsText: 'JavaScript, React, Node.js, SQL',
  deadline: '',
  minCgpa: 7.0,
  branches: ['Computer Science', 'Information Technology', 'Data Science & AI'],
  graduationYears: [2026]
};

const EMPTY_DRIVE_FORM = {
  title: '',
  companyName: '',
  driveDate: '',
  venueOrLink: 'Campus Auditorium / Virtual Link',
  description: '',
  minCgpa: 7.5,
  graduationYear: 2026,
  allowedBranches: ['Computer Science', 'Information Technology', 'Data Science & AI']
};

export const OfficerDashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' | 'pipeline' | 'jobs' | 'drives' | 'analytics'
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Student Directory State
  const [students, setStudents] = useState([]);
  const [studentPage, setStudentPage] = useState(1);
  const [studentPagination, setStudentPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const debouncedStudentSearch = useDebounce(studentSearch, 300);
  const [branchFilter, setBranchFilter] = useState('all');
  const [minCgpaFilter, setMinCgpaFilter] = useState('');

  // Applications Pipeline State
  const [applications, setApplications] = useState([]);
  const [appPage, setAppPage] = useState(1);
  const [appPagination, setAppPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [appsLoading, setAppsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  // Stage update modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [targetStatus, setTargetStatus] = useState('Interview Scheduled');
  const [stageNote, setStageNote] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [submittingStage, setSubmittingStage] = useState(false);

  // Jobs State
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [showJobModal, setShowJobModal] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);
  const [submittingJob, setSubmittingJob] = useState(false);
  const [deactivateJobId, setDeactivateJobId] = useState(null);
  const [deactivatingJob, setDeactivatingJob] = useState(false);

  // Placement Drives State
  const [drives, setDrives] = useState([]);
  const [drivesLoading, setDrivesLoading] = useState(false);
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [driveForm, setDriveForm] = useState(EMPTY_DRIVE_FORM);
  const [submittingDrive, setSubmittingDrive] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      const res = await officerService.getStats();
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load institutional metrics');
    } finally {
      setLoadingStats(false);
    }
  }, [toast]);

  const fetchStudents = useCallback(
    async (pageToLoad = studentPage) => {
      try {
        setStudentsLoading(true);
        const params = { page: pageToLoad, limit: 15 };
        if (debouncedStudentSearch.trim()) params.search = debouncedStudentSearch.trim();
        if (branchFilter !== 'all') params.branch = branchFilter;
        if (minCgpaFilter) params.minCgpa = minCgpaFilter;
        const res = await officerService.getStudents(params);
        if (res.success) {
          setStudents(res.data || []);
          if (res.pagination) setStudentPagination(res.pagination);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load student directory');
      } finally {
        setStudentsLoading(false);
      }
    },
    [studentPage, debouncedStudentSearch, branchFilter, minCgpaFilter, toast]
  );

  const fetchApplications = useCallback(
    async (pageToLoad = appPage) => {
      try {
        setAppsLoading(true);
        const params = { page: pageToLoad, limit: 15 };
        if (statusFilter !== 'all') params.status = statusFilter;
        const res = await officerService.getApplications(params);
        if (res.success) {
          setApplications(res.data || []);
          if (res.pagination) setAppPagination(res.pagination);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load applicant pipeline');
      } finally {
        setAppsLoading(false);
      }
    },
    [appPage, statusFilter, toast]
  );

  const fetchJobs = useCallback(async () => {
    try {
      setJobsLoading(true);
      const res = await officerService.getJobs({ limit: 30 });
      if (res.success) {
        setJobs(res.data || []);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load campus job postings');
    } finally {
      setJobsLoading(false);
    }
  }, [toast]);

  const fetchDrives = useCallback(async () => {
    try {
      setDrivesLoading(true);
      const res = await officerService.getDrives();
      if (res.success) {
        setDrives(res.data || []);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load placement drives');
    } finally {
      setDrivesLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'directory') fetchStudents(studentPage);
    if (activeTab === 'pipeline') fetchApplications(appPage);
    if (activeTab === 'jobs') fetchJobs();
    if (activeTab === 'drives') fetchDrives();
  }, [activeTab, studentPage, appPage, fetchStudents, fetchApplications, fetchJobs, fetchDrives]);

  // Escape key dismissal for open modals
  useEffect(() => {
    const onEsc = (e) => {
      if (e.key !== 'Escape') return;
      if (selectedApp && !submittingStage) setSelectedApp(null);
      if (showDriveModal && !submittingDrive) setShowDriveModal(false);
      if (showJobModal && !submittingJob) setShowJobModal(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [selectedApp, submittingStage, showDriveModal, submittingDrive, showJobModal, submittingJob]);

  const openStageModal = (app) => {
    setSelectedApp(app);
    setTargetStatus(app.status || 'Interview Scheduled');
    setStageNote('');
    setInterviewDate(
      app.interviewDate ? new Date(app.interviewDate).toISOString().slice(0, 16) : ''
    );
  };

  const handleUpdateStageSubmit = async (e) => {
    e.preventDefault();
    if (!selectedApp || submittingStage) return;

    try {
      setSubmittingStage(true);
      const payload = {
        status: targetStatus,
        note: stageNote.trim() || undefined
      };
      if (targetStatus === 'Interview Scheduled' && interviewDate) {
        payload.interviewDate = new Date(interviewDate).toISOString();
      }

      const res = await officerService.updateApplicationStage(selectedApp._id, payload);
      if (res.success) {
        toast.success(`Application moved to "${targetStatus}"`);
        setSelectedApp(null);
        setStageNote('');
        setInterviewDate('');
        fetchApplications(appPage);
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update application stage');
    } finally {
      setSubmittingStage(false);
    }
  };

  const handleCreateDriveSubmit = async (e) => {
    e.preventDefault();
    if (submittingDrive) return;

    if (!driveForm.companyName.trim()) {
      toast.error('Please provide a recruiting company name');
      return;
    }

    try {
      setSubmittingDrive(true);
      const payload = {
        title: driveForm.title.trim(),
        companyName: driveForm.companyName.trim(),
        driveDate: new Date(driveForm.driveDate).toISOString(),
        venueOrLink: driveForm.venueOrLink.trim(),
        description: driveForm.description.trim(),
        eligibilityCriteria: {
          minCgpa: Number(driveForm.minCgpa) || 7.0,
          allowedBranches: driveForm.allowedBranches,
          graduationYear: Number(driveForm.graduationYear) || 2026
        },
        status: 'Upcoming'
      };
      const res = await officerService.createDrive(payload);
      if (res.success) {
        toast.success('Placement drive scheduled successfully!');
        setShowDriveModal(false);
        setDriveForm(EMPTY_DRIVE_FORM);
        fetchDrives();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to schedule placement drive');
    } finally {
      setSubmittingDrive(false);
    }
  };

  const openNewJobModal = () => {
    setEditingJobId(null);
    const defaultDeadline = new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0];
    setJobForm({ ...EMPTY_JOB_FORM, deadline: defaultDeadline });
    setShowJobModal(true);
  };

  const openEditJobModal = (job) => {
    setEditingJobId(job._id);
    setJobForm({
      title: job.title || '',
      companyName: job.companyName || '',
      description: job.description || '',
      location: job.location || '',
      jobType: job.jobType || 'Full-time',
      salaryMin: job.salaryMin || 0,
      salaryMax: job.salaryMax || 0,
      skillsText: (job.requiredTechnicalSkills || []).join(', '),
      deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '',
      minCgpa: job.eligibility?.minCgpa ?? 7.0,
      branches: job.eligibility?.branches || [],
      graduationYears: job.eligibility?.graduationYears || [2026]
    });
    setShowJobModal(true);
  };

  const handleSaveJobSubmit = async (e) => {
    e.preventDefault();
    if (submittingJob) return;

    const skills = jobForm.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (skills.length === 0) {
      toast.error('Please enter at least one required technical skill');
      return;
    }

    if (jobForm.description.trim().length < 20) {
      toast.error('Job description must be at least 20 characters');
      return;
    }

    try {
      setSubmittingJob(true);
      const payload = {
        title: jobForm.title.trim(),
        companyName: jobForm.companyName.trim(),
        description: jobForm.description.trim(),
        location: jobForm.location.trim(),
        jobType: jobForm.jobType,
        salaryMin: Number(jobForm.salaryMin) || 0,
        salaryMax: Number(jobForm.salaryMax) || 0,
        requiredTechnicalSkills: skills,
        deadline: new Date(jobForm.deadline).toISOString(),
        eligibility: {
          minCgpa: Number(jobForm.minCgpa) || 0,
          branches: jobForm.branches,
          graduationYears: jobForm.graduationYears
        }
      };

      const res = editingJobId
        ? await jobService.updateJob(editingJobId, payload)
        : await jobService.createJob(payload);

      if (res.success) {
        toast.success(editingJobId ? 'Job posting updated' : 'New campus job published!');
        setShowJobModal(false);
        fetchJobs();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save job posting');
    } finally {
      setSubmittingJob(false);
    }
  };

  const confirmDeactivateJob = async () => {
    if (!deactivateJobId || deactivatingJob) return;
    setDeactivatingJob(true);
    try {
      await jobService.deleteJob(deactivateJobId);
      toast.success('Job posting closed');
      setDeactivateJobId(null);
      fetchJobs();
      fetchStats();
    } catch (err) {
      toast.error(err.message || 'Failed to close job posting');
    } finally {
      setDeactivatingJob(false);
    }
  };

  const formatEligibilitySummary = (criteria) => {
    if (!criteria) return 'Open to eligible campus students';
    if (typeof criteria === 'string') return criteria;
    const parts = [];
    if (criteria.minCgpa !== undefined) parts.push(`Min CGPA: ${criteria.minCgpa}`);
    if (Array.isArray(criteria.allowedBranches) && criteria.allowedBranches.length > 0) {
      parts.push(`Branches: ${criteria.allowedBranches.join(', ')}`);
    }
    if (criteria.graduationYear) parts.push(`Batch: ${criteria.graduationYear}`);
    return parts.join(' • ') || 'Open to eligible campus students';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 md:p-8 rounded-2xl text-white shadow-lg">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-blue-200 uppercase tracking-wider mb-3">
            <Building className="w-3.5 h-3.5" />
            Placement Cell &bull; {user?.college || 'Apex Institute of Technology'}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Placement Officer Command Center
          </h1>
          <p className="text-slate-300 text-sm mt-1 max-w-xl">
            Institutional recruitment pipeline, student cohort management, campus job postings, drives, and placement telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openNewJobModal}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl font-medium transition text-xs sm:text-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Post Campus Job
          </button>
          <button
            type="button"
            onClick={() => setShowDriveModal(true)}
            className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2.5 rounded-xl font-medium shadow-md transition text-xs sm:text-sm"
          >
            <Calendar className="w-4 h-4" />
            Schedule Placement Drive
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Students</span>
            <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-textPrimary">
            {loadingStats ? '...' : stats?.totalStudents || 0}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">Active student profiles</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Placed</span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-textPrimary">
            {loadingStats ? '...' : stats?.placedStudents || 0}
          </p>
          <span className="text-xs text-emerald-600 font-medium mt-1 block">Offers confirmed</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Placement Rate</span>
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-primary">
            {loadingStats ? '...' : `${stats?.placementRate || 0}%`}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">Institutional conversion</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Active Jobs</span>
            <div className="p-2 bg-violet-50 rounded-xl text-violet-600">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-textPrimary">
            {loadingStats ? '...' : stats?.totalJobs || 0}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">Live campus openings</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm col-span-2 md:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Campus Drives</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-textPrimary">
            {loadingStats ? '...' : stats?.totalDrives || 0}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">Scheduled sprint drives</span>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex flex-wrap border-b border-slate-200 gap-1 overflow-x-auto">
        {[
          { id: 'directory', label: 'Student Directory', icon: Users },
          { id: 'pipeline', label: 'Applicant Pipeline', icon: UserCheck },
          { id: 'jobs', label: 'Manage Jobs', icon: Briefcase },
          { id: 'drives', label: 'Placement Drives', icon: Calendar },
          { id: 'analytics', label: 'Placement Analytics', icon: TrendingUp }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 px-4 font-semibold text-xs sm:text-sm transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-textSecondary hover:text-textPrimary'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: STUDENT DIRECTORY */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setStudentPage(1);
              fetchStudents(1);
            }}
            className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm"
          >
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                aria-label="Search students"
                placeholder="Search students by name or email..."
                value={studentSearch}
                onChange={(e) => {
                  setStudentSearch(e.target.value);
                  setStudentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <select
                aria-label="Filter by academic branch"
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value);
                  setStudentPage(1);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-primary"
              >
                <option value="all">All Academic Branches</option>
                {BRANCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>

              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                aria-label="Minimum CGPA"
                placeholder="Min CGPA (e.g. 8.0)"
                value={minCgpaFilter}
                onChange={(e) => {
                  setMinCgpaFilter(e.target.value);
                  setStudentPage(1);
                }}
                className="w-40 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-primary"
              />

              <button
                type="submit"
                className="px-4 py-2 bg-primary text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-primary-hover transition"
              >
                Apply Filters
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {studentsLoading ? (
              <div className="py-16 flex flex-col items-center justify-center text-textSecondary">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-primary" />
                <p className="text-xs">Loading student cohort directory...</p>
              </div>
            ) : students.length === 0 ? (
              <div className="py-16 text-center text-textSecondary">
                <Users className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-textPrimary">No students match current filters</p>
                <p className="text-xs text-textSecondary mt-1">Try resetting search keywords or lowering min CGPA.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Student Name</th>
                      <th className="px-6 py-3.5">Branch &amp; Batch</th>
                      <th className="px-6 py-3.5">CGPA</th>
                      <th className="px-6 py-3.5">Core Skills</th>
                      <th className="px-6 py-3.5">Applications</th>
                      <th className="px-6 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((student) => (
                      <tr key={student._id} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-textPrimary text-xs sm:text-sm">
                            {student.user?.fullName || 'Student'}
                          </div>
                          <div className="text-xs text-textSecondary">{student.user?.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-700 text-xs sm:text-sm">{student.branch}</div>
                          <div className="text-xs text-textSecondary">Class of {student.graduationYear}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                            student.cgpa >= 8.5
                              ? 'bg-emerald-50 text-emerald-700'
                              : student.cgpa >= 7.5
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}>
                            {student.cgpa ? Number(student.cgpa).toFixed(2) : 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {student.skills?.slice(0, 3).map((skill, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs"
                              >
                                {skill}
                              </span>
                            ))}
                            {student.skills?.length > 3 && (
                              <span className="text-xs text-textSecondary">+{student.skills.length - 3}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <span className="font-semibold text-textPrimary">{student.applicationCount || 0}</span>
                          <span className="text-textSecondary ml-1">submitted</span>
                        </td>
                        <td className="px-6 py-4">
                          {student.isPlaced ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                              <CheckCircle className="w-3.5 h-3.5" />
                              Placed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                              <Clock className="w-3.5 h-3.5" />
                              Seeking
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {studentPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={studentPage <= 1}
                onClick={() => setStudentPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-textSecondary px-2">
                Page {studentPagination.page} of {studentPagination.totalPages}
              </span>
              <button
                type="button"
                disabled={studentPage >= studentPagination.totalPages}
                onClick={() => setStudentPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: APPLICANT PIPELINE */}
      {activeTab === 'pipeline' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs sm:text-sm font-medium text-slate-700">Stage Filter:</span>
              <select
                aria-label="Filter applications by stage"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setAppPage(1);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-primary"
              >
                <option value="all">All Stages</option>
                <option value="Applied">Applied</option>
                <option value="Under Review">Under Review</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Interview Scheduled">Interview Scheduled</option>
                <option value="Selected">Selected</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <span className="text-xs text-textSecondary">
              Showing {applications.length} of {appPagination.total || applications.length} applications
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {appsLoading ? (
              <div className="py-16 flex flex-col items-center justify-center text-textSecondary">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-primary" />
                <p className="text-xs">Loading applications pipeline...</p>
              </div>
            ) : applications.length === 0 ? (
              <div className="py-16 text-center text-textSecondary">
                <Briefcase className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-textPrimary">No applications found in this stage</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Applicant</th>
                      <th className="px-6 py-3.5">Role &amp; Company</th>
                      <th className="px-6 py-3.5">Applied Date</th>
                      <th className="px-6 py-3.5">Current Stage</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applications.map((app) => (
                      <tr key={app._id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-textPrimary text-xs sm:text-sm">
                            {app.student?.fullName || 'Student'}
                          </div>
                          <div className="text-xs text-textSecondary">{app.student?.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-800 text-xs sm:text-sm">
                            {app.job?.title || 'Job Opening'}
                          </div>
                          <div className="text-xs text-textSecondary">{app.job?.companyName}</div>
                        </td>
                        <td className="px-6 py-4 text-xs text-textSecondary">
                          {new Date(app.appliedAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            app.status === 'Selected'
                              ? 'bg-emerald-100 text-emerald-700'
                              : app.status === 'Interview Scheduled'
                              ? 'bg-indigo-100 text-indigo-700'
                              : app.status === 'Shortlisted'
                              ? 'bg-blue-100 text-blue-700'
                              : app.status === 'Rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openStageModal(app)}
                            className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-xs font-semibold transition"
                          >
                            Update Stage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {appPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={appPage <= 1}
                onClick={() => setAppPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-textSecondary px-2">
                Page {appPagination.page} of {appPagination.totalPages}
              </span>
              <button
                type="button"
                disabled={appPage >= appPagination.totalPages}
                onClick={() => setAppPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MANAGE JOBS */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-textPrimary">Your Campus Job Postings</h2>
            <button
              type="button"
              onClick={openNewJobModal}
              className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <PlusCircle className="w-4 h-4" />
              Post New Job
            </button>
          </div>

          {jobsLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-textSecondary">
              <Loader2 className="w-8 h-8 animate-spin mb-2 text-primary" />
              <p className="text-xs">Loading posted campus openings...</p>
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
              <Briefcase className="w-12 h-12 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-textPrimary">No campus jobs posted yet</p>
              <p className="text-xs text-textSecondary">Click &ldquo;Post New Job&rdquo; to publish an opening for students.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {jobs.map((job) => (
                <div
                  key={job._id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-textPrimary text-base">{job.title}</h3>
                        <p className="text-xs text-textSecondary font-medium mt-0.5">
                          {job.companyName} &bull; {job.jobType}
                        </p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        job.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {job.isActive ? 'Active' : 'Closed'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-textSecondary">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {job.location}
                      </span>
                      <span>Min CGPA: {job.eligibility?.minCgpa ?? 0}</span>
                      <span className="font-semibold text-primary">
                        {job.applicantCount || 0} applicants
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                    <span className="text-textSecondary">
                      Deadline: {new Date(job.deadline).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditJobModal(job)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      {job.isActive && (
                        <button
                          type="button"
                          onClick={() => setDeactivateJobId(job._id)}
                          className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-danger rounded-lg font-medium inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Close
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PLACEMENT DRIVES */}
      {activeTab === 'drives' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-textPrimary">Scheduled Campus Drives</h2>
            <button
              type="button"
              onClick={() => setShowDriveModal(true)}
              className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <PlusCircle className="w-4 h-4" />
              Schedule Drive
            </button>
          </div>

          {drivesLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-textSecondary">
              <Loader2 className="w-8 h-8 animate-spin mb-2 text-primary" />
              <p className="text-xs">Loading placement drives...</p>
            </div>
          ) : drives.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
              <Calendar className="w-12 h-12 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-textPrimary">No Placement Drives Scheduled</p>
              <p className="text-xs text-textSecondary mt-1">Schedule campus recruitment drives for your cohort.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {drives.map((drive) => (
                <div
                  key={drive._id}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-textPrimary text-base sm:text-lg">
                        {drive.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-textSecondary font-medium mt-0.5">
                        {drive.company?.name || 'Recruiting Partner'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 shrink-0">
                      {drive.status || 'Upcoming'}
                    </span>
                  </div>

                  {drive.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">{drive.description}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                    <div>
                      <span className="block text-slate-400 font-medium">Date &amp; Time:</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(drive.driveDate).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400 font-medium">Venue / Link:</span>
                      <span className="font-semibold text-slate-800">
                        {drive.venueOrLink || drive.venue || 'Campus Auditorium / Virtual'}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                    <span className="font-semibold text-slate-600">Eligibility: </span>
                    <span className="text-slate-700">
                      {formatEligibilitySummary(drive.eligibilityCriteria)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PLACEMENT ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-base font-bold text-textPrimary mb-1">
              Branch-Wise Placement Conversion Rate (%)
            </h3>
            <p className="text-xs text-textSecondary mb-6">
              Percentage of enrolled students placed across academic departments.
            </p>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.branchStats || []} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                  <XAxis dataKey="branch" stroke="#64748b" fontSize={11} angle={-10} textAnchor="end" />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderRadius: '8px',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="placementRate" name="Placement Rate (%)" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* STAGE UPDATE MODAL */}
      {selectedApp && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !submittingStage && setSelectedApp(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h3 className="text-lg font-bold text-textPrimary">Update Candidate Stage</h3>
                <p className="text-xs text-textSecondary">
                  Updating <span className="font-semibold text-textPrimary">{selectedApp.student?.fullName}</span> ({selectedApp.job?.title}).
                </p>
              </div>
              <button
                type="button"
                disabled={submittingStage}
                onClick={() => setSelectedApp(null)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateStageSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Stage</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                >
                  <option value="Under Review">Under Review</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interview Scheduled">Interview Scheduled</option>
                  <option value="Selected">Selected (Offer Released)</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              {targetStatus === 'Interview Scheduled' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Interview Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Feedback Note for Candidate
                </label>
                <textarea
                  rows={3}
                  value={stageNote}
                  onChange={(e) => setStageNote(e.target.value)}
                  placeholder="e.g. Cleared technical screening. Round 1 scheduled via Google Meet."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingStage}
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingStage}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submittingStage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submittingStage ? 'Saving...' : 'Update Stage'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCHEDULE DRIVE MODAL */}
      {showDriveModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !submittingDrive && setShowDriveModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-lg font-bold text-textPrimary">Schedule Placement Drive</h3>
                <p className="text-xs text-textSecondary">
                  Coordinate an on-campus or virtual recruitment sprint for students.
                </p>
              </div>
              <button
                type="button"
                disabled={submittingDrive}
                onClick={() => setShowDriveModal(false)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDriveSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Drive Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="e.g. Google Campus Hiring Drive 2026"
                  value={driveForm.title}
                  onChange={(e) => setDriveForm({ ...driveForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Partner Company *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Google"
                    value={driveForm.companyName}
                    onChange={(e) => setDriveForm({ ...driveForm, companyName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Drive Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={driveForm.driveDate}
                    onChange={(e) => setDriveForm({ ...driveForm, driveDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Venue or Meeting Link</label>
                <input
                  type="text"
                  value={driveForm.venueOrLink}
                  onChange={(e) => setDriveForm({ ...driveForm, venueOrLink: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Min CGPA</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={driveForm.minCgpa}
                    onChange={(e) => setDriveForm({ ...driveForm, minCgpa: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Batch</label>
                  <input
                    type="number"
                    min="2024"
                    max="2030"
                    value={driveForm.graduationYear}
                    onChange={(e) => setDriveForm({ ...driveForm, graduationYear: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={driveForm.description}
                  onChange={(e) => setDriveForm({ ...driveForm, description: e.target.value })}
                  placeholder="Schedule overview, assessment instructions, or rounds info..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingDrive}
                  onClick={() => setShowDriveModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDrive}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submittingDrive && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submittingDrive ? 'Scheduling...' : 'Schedule Drive'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POST / EDIT JOB MODAL */}
      {showJobModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !submittingJob && setShowJobModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-lg font-bold text-textPrimary">
                  {editingJobId ? 'Edit Campus Job Opening' : 'Post Campus Job Opening'}
                </h3>
                <p className="text-xs text-textSecondary">
                  Configure eligibility criteria and role requirements for students.
                </p>
              </div>
              <button
                type="button"
                disabled={submittingJob}
                onClick={() => setShowJobModal(false)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveJobSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="e.g. Associate Software Engineer"
                    value={jobForm.title}
                    onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="e.g. Stripe"
                    value={jobForm.companyName}
                    onChange={(e) => setJobForm({ ...jobForm, companyName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Job Type</label>
                  <select
                    value={jobForm.jobType}
                    onChange={(e) => setJobForm({ ...jobForm, jobType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Co-op">Co-op</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Deadline *</label>
                  <input
                    type="date"
                    required
                    value={jobForm.deadline}
                    onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Min Salary</label>
                  <input
                    type="number"
                    min="0"
                    value={jobForm.salaryMin}
                    onChange={(e) => setJobForm({ ...jobForm, salaryMin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Max Salary</label>
                  <input
                    type="number"
                    min="0"
                    value={jobForm.salaryMax}
                    onChange={(e) => setJobForm({ ...jobForm, salaryMax: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Min CGPA</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={jobForm.minCgpa}
                    onChange={(e) => setJobForm({ ...jobForm, minCgpa: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Required Technical Skills (comma-separated) *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.skillsText}
                  onChange={(e) => setJobForm({ ...jobForm, skillsText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role Description (min 20 characters) *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={20}
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  placeholder="Describe engineering responsibilities, team stack, and growth opportunities..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingJob}
                  onClick={() => setShowJobModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingJob}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submittingJob && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submittingJob ? 'Saving...' : editingJobId ? 'Save Changes' : 'Publish Job'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM CLOSE JOB MODAL */}
      <ConfirmModal
        isOpen={!!deactivateJobId}
        title="Close Job Opening"
        message="Are you sure you want to close this campus job opening? Students will no longer be able to submit new applications."
        confirmLabel="Close Job"
        loading={deactivatingJob}
        onConfirm={confirmDeactivateJob}
        onCancel={() => setDeactivateJobId(null)}
      />
    </div>
  );
};

export default OfficerDashboardPage;
