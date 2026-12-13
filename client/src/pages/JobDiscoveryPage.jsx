import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { jobService } from '../services/jobService';
import { appService } from '../services/appService';
import { CompanyAvatar } from '../components/common/CompanyAvatar';
import {
  Search,
  MapPin,
  Briefcase,
  DollarSign,
  Bookmark,
  Calendar,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronRight,
  ArrowUpDown,
  Building,
  X
} from 'lucide-react';

export const JobDiscoveryPage = () => {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState('');

  // Filters State
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [sort, setSort] = useState('newest');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const debouncedSearch = useDebounce(search, 300);
  const debouncedLocation = useDebounce(location, 300);

  // Selected Job Details Drawer
  const [selectedJob, setSelectedJob] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const fetchJobs = useCallback(
    async (pageToFetch = 1) => {
      setLoading(true);
      setError('');
      try {
        const params = {
          page: pageToFetch,
          limit: 12,
          sort,
          ...(debouncedSearch && { search: debouncedSearch }),
          ...(debouncedLocation && { location: debouncedLocation }),
          ...(jobType && { jobType }),
          ...(minSalary && { minSalary }),
          ...(bookmarkedOnly && { bookmarkedOnly: 'true' })
        };
        const res = await jobService.getJobs(params);
        if (res.success) {
          setJobs(res.data);
          if (res.pagination) {
            setPagination(res.pagination);
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to fetch job opportunities');
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, debouncedLocation, jobType, minSalary, sort, bookmarkedOnly]
  );

  useEffect(() => {
    fetchJobs(1);
  }, [fetchJobs]);

  const handleSelectJob = useCallback(async (jobId) => {
    setApplySuccess('');
    setDrawerOpen(true);
    setDetailsLoading(true);
    try {
      const res = await jobService.getJobById(jobId);
      if (res.success) {
        setSelectedJob(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load job details');
      setDrawerOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  }, [toast]);

  // Support deep link ?jobId=...
  useEffect(() => {
    const deepJobId = searchParams.get('jobId');
    if (deepJobId) {
      handleSelectJob(deepJobId);
    }
  }, [searchParams, handleSelectJob]);

  // Close drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setSelectedJob(null);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [drawerOpen]);

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setSelectedJob(null);
    setApplySuccess('');
    if (searchParams.has('jobId')) {
      searchParams.delete('jobId');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleToggleBookmark = async (e, jobId) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Please sign in as a student to bookmark opportunities');
      return;
    }

    const prevJobs = jobs;
    setJobs((prev) =>
      prev.map((j) => (j._id === jobId ? { ...j, isBookmarked: !j.isBookmarked } : j))
    );
    if (selectedJob && selectedJob._id === jobId) {
      setSelectedJob((prev) => ({ ...prev, isBookmarked: !prev.isBookmarked }));
    }

    try {
      const res = await jobService.toggleBookmark(jobId);
      toast.success(res.data?.isBookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks');
    } catch (err) {
      setJobs(prevJobs);
      toast.error(err.message || 'Failed to update bookmark');
    }
  };

  const handleApply = async (jobId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (applying) return;
    setApplying(true);
    setApplySuccess('');
    try {
      await appService.apply({ jobId });
      const msg = 'Application submitted successfully!';
      setApplySuccess(msg);
      toast.success(msg);
      setSelectedJob((prev) => ({
        ...prev,
        hasApplied: true,
        applicationStatus: 'Applied'
      }));
      setJobs((prev) =>
        prev.map((j) => (j._id === jobId ? { ...j, hasApplied: true } : j))
      );
    } catch (err) {
      toast.error(err.message || 'Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Competitive';
    const formatLakh = (val) => `₹${(val / 100000).toFixed(1)}L`;
    if (min >= 100000) {
      return `${formatLakh(min)} - ${formatLakh(max)}`;
    }
    return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
  };

  const showDrawer = drawerOpen && (detailsLoading || selectedJob);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-textPrimary tracking-tight">
            Job Discovery Portal
          </h1>
          <p className="text-sm text-textSecondary mt-1">
            Browse verified campus opportunities, filter by eligible department & CGPA criteria
          </p>
        </div>

        {isAuthenticated && user?.role === 'student' && (
          <button
            type="button"
            onClick={() => setBookmarkedOnly(!bookmarkedOnly)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition ${
              bookmarkedOnly
                ? 'bg-primary text-white border-primary shadow-xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarkedOnly ? 'fill-white' : ''}`} />
            {bookmarkedOnly ? 'Showing Bookmarked' : 'Show Bookmarked'}
          </button>
        )}
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm mb-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Keyword Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              aria-label="Search jobs by role, company, or skill"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role, company, or skill..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
            />
          </div>

          {/* Location Filter */}
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              aria-label="Filter by location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. Bangalore)..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
            />
          </div>

          {/* Job Type Dropdown */}
          <div className="relative">
            <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <select
              aria-label="Filter by job type"
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
            >
              <option value="">All Job Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
              <option value="Co-op">Co-op</option>
            </select>
          </div>

          {/* Min Salary Filter */}
          <div className="relative">
            <DollarSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <select
              aria-label="Minimum compensation"
              value={minSalary}
              onChange={(e) => setMinSalary(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
            >
              <option value="">Any Compensation</option>
              <option value="600000">₹6L+ LPA</option>
              <option value="1000000">₹10L+ LPA</option>
              <option value="1500000">₹15L+ LPA</option>
            </select>
          </div>
        </div>

        {/* Sort & Reset Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              aria-label="Sort jobs"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:border-primary transition"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="salary_high">Sort: Highest Salary</option>
              <option value="salary_low">Sort: Lowest Salary</option>
              <option value="deadline">Sort: Deadline Soonest</option>
            </select>
            <span className="text-textSecondary hidden sm:inline">
              • {pagination.total} opportunities found
            </span>
          </div>

          {(search || location || jobType || minSalary || bookmarkedOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setLocation('');
                setJobType('');
                setMinSalary('');
                setBookmarkedOnly(false);
              }}
              className="text-primary hover:text-primary-hover font-semibold"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Job Cards Grid */}
        <div className={`space-y-4 ${showDrawer ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          {loading ? (
            <div className={`grid grid-cols-1 ${showDrawer ? 'md:grid-cols-1' : 'md:grid-cols-2 lg:grid-cols-3'} gap-4`}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-2xl p-5 animate-pulse space-y-3"
                >
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                  <div className="h-8 bg-slate-100 rounded w-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-8 text-center bg-white border border-slate-200 rounded-2xl">
              <p className="text-danger text-sm font-semibold">{error}</p>
              <button
                type="button"
                onClick={() => fetchJobs(1)}
                className="mt-3 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary-hover"
              >
                Retry
              </button>
            </div>
          ) : jobs.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl">
              <Building className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-textPrimary">No matching jobs found</h3>
              <p className="text-xs text-textSecondary mt-1">
                Try widening your search terms or clearing selected filter criteria.
              </p>
            </div>
          ) : (
            <div className={`grid grid-cols-1 ${showDrawer ? 'md:grid-cols-1' : 'md:grid-cols-2 lg:grid-cols-3'} gap-4`}>
              {jobs.map((job) => {
                const isSelected = selectedJob?._id === job._id && drawerOpen;
                return (
                  <div
                    key={job._id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectJob(job._id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectJob(job._id);
                      }
                    }}
                    className={`bg-white border rounded-2xl p-5 cursor-pointer transition hover:shadow-md relative flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      {/* Top Row: Company & Bookmark */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CompanyAvatar
                            src={job.company?.logoUrl || job.logo}
                            name={job.companyName}
                            size="md"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-medium text-textSecondary block truncate">
                              {job.companyName}
                            </span>
                            <h3 className="text-sm font-bold text-textPrimary leading-snug line-clamp-1">
                              {job.title}
                            </h3>
                          </div>
                        </div>

                        {isAuthenticated && user?.role === 'student' && (
                          <button
                            type="button"
                            onClick={(e) => handleToggleBookmark(e, job._id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition shrink-0"
                            aria-label={job.isBookmarked ? 'Remove bookmark' : 'Bookmark job'}
                            title="Bookmark Job"
                          >
                            <Bookmark
                              className={`w-4 h-4 ${
                                job.isBookmarked ? 'text-amber-500 fill-amber-500' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      {/* Meta Tags */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          <Briefcase className="w-3 h-3 text-slate-400" />
                          {job.jobType}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          <DollarSign className="w-3 h-3" />
                          {formatSalary(job.salaryMin, job.salaryMax)}
                        </span>
                      </div>

                      {/* Skills Tags */}
                      <div className="flex flex-wrap gap-1 mb-4">
                        {job.requiredTechnicalSkills.slice(0, 3).map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] font-semibold text-primary bg-primary-light px-2 py-0.5 rounded-full"
                          >
                            {skill}
                          </span>
                        ))}
                        {job.requiredTechnicalSkills.length > 3 && (
                          <span className="text-[10px] text-textSecondary px-1 self-center">
                            +{job.requiredTechnicalSkills.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Deadline & Status */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-textSecondary">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Deadline: {new Date(job.deadline).toLocaleDateString()}
                      </span>
                      {job.hasApplied ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-success">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Applied
                        </span>
                      ) : (
                        <span className="text-primary font-semibold flex items-center gap-0.5 group">
                          Details
                          <ChevronRight className="w-3 h-3 transition group-hover:translate-x-0.5" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => fetchJobs(pagination.page - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
              >
                Previous
              </button>
              <span className="text-xs text-textSecondary px-2">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchJobs(pagination.page + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Selected Job Drawer */}
        {showDrawer && (
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm sticky top-24 max-h-[85vh] overflow-y-auto">
            {detailsLoading || !selectedJob ? (
              <div className="flex flex-col items-center justify-center py-20 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs text-textSecondary">Loading role details...</span>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Drawer Header */}
                <div className="flex items-start justify-between pb-4 border-b border-slate-100 gap-3">
                  <div>
                    <span className="text-xs font-semibold text-primary block mb-1">
                      {selectedJob.companyName}
                    </span>
                    <h2 className="text-xl font-extrabold text-textPrimary leading-tight">
                      {selectedJob.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-textSecondary">
                      <span>{selectedJob.location}</span>
                      <span>•</span>
                      <span>{selectedJob.jobType}</span>
                      <span>•</span>
                      <span className="font-semibold text-emerald-700">
                        {formatSalary(selectedJob.salaryMin, selectedJob.salaryMax)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Close details"
                    onClick={handleCloseDrawer}
                    className="text-xs font-semibold text-slate-400 hover:text-textPrimary p-1.5 rounded-lg hover:bg-slate-100 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Eligibility Verification Card */}
                {isAuthenticated && user?.role === 'student' && (
                  <div
                    className={`p-4 rounded-xl border ${
                      selectedJob.isEligible
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50/70 border-amber-200 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2 font-bold text-xs">
                      {selectedJob.isEligible ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-success" />
                          <span>You Meet All Campus Eligibility Criteria</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-warning" />
                          <span>Eligibility Criteria Notice</span>
                        </>
                      )}
                    </div>

                    {selectedJob.ineligibilityReasons?.length > 0 ? (
                      <ul className="text-xs space-y-1 list-disc list-inside">
                        {selectedJob.ineligibilityReasons.map((r, idx) => (
                          <li key={idx}>{r}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs">
                        Your CGPA and academic department are fully verified for this recruitment drive.
                      </p>
                    )}
                  </div>
                )}

                {/* Description */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Role Description
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {selectedJob.description}
                  </p>
                </div>

                {/* Technical Skills */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Required Technical Skills
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.requiredTechnicalSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-primary border border-indigo-100"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Soft Skills */}
                {selectedJob.requiredSoftSkills?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Soft Skills & Competencies
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedJob.requiredSoftSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action CTA */}
                <div className="pt-4 border-t border-slate-100">
                  {applySuccess && (
                    <div className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-success text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{applySuccess}</span>
                    </div>
                  )}

                  {!isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      className="w-full py-3 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition flex items-center justify-center gap-2"
                    >
                      <span>Sign In as Student to Apply</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : user?.role !== 'student' ? (
                    <div className="w-full py-3 bg-slate-100 text-slate-600 text-center text-xs font-semibold rounded-xl border border-slate-200">
                      Only student accounts can submit applications
                    </div>
                  ) : selectedJob.hasApplied ? (
                    <div className="w-full py-3 bg-emerald-50 text-success text-center text-xs font-bold rounded-xl border border-emerald-200 flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      Application Submitted ({selectedJob.applicationStatus || 'Applied'})
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApply(selectedJob._id)}
                      disabled={applying || !selectedJob.isEligible}
                      className="w-full py-3 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {applying ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting Application...</span>
                        </>
                      ) : !selectedJob.isEligible ? (
                        <span>Eligibility Criteria Not Met</span>
                      ) : (
                        <>
                          <span>Apply for this Position</span>
                          <ChevronRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
