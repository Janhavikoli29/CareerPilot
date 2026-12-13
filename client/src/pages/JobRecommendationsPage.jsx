import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { aiService } from '../services/aiService';
import { appService } from '../services/appService';
import { jobService } from '../services/jobService';
import { useToast } from '../context/ToastContext';
import { CompanyAvatar } from '../components/common/CompanyAvatar';
import {
  Sparkles,
  Compass,
  MapPin,
  DollarSign,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Bookmark,
  Send,
  SlidersHorizontal,
  Search,
  GraduationCap,
  RefreshCw,
  Info,
  X
} from 'lucide-react';

export const JobRecommendationsPage = () => {
  const toast = useToast();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [minMatchFilter, setMinMatchFilter] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [applyModalJob, setApplyModalJob] = useState(null);
  const [candidateNotes, setCandidateNotes] = useState('');
  const [submittingApply, setSubmittingApply] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const fetchRecommendations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await aiService.getJobRecommendations({ limit: 20 });
      if (res.success) {
        const recs = res.data.recommendations || [];
        setRecommendations(recs);
        setBookmarkedIds(
          new Set(recs.filter((r) => r.isBookmarked).map((r) => r.jobId))
        );
      }
    } catch (err) {
      setError(err.message || 'Failed to generate personalized job recommendations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  useEffect(() => {
    if (!applyModalJob) return;
    const onEsc = (e) => {
      if (e.key === 'Escape' && !submittingApply) {
        setApplyModalJob(null);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [applyModalJob, submittingApply]);

  const handleToggleBookmark = async (jobId) => {
    try {
      const res = await jobService.toggleBookmark(jobId);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (res.data?.isBookmarked) next.add(jobId);
        else next.delete(jobId);
        return next;
      });
      toast.success(res.data?.isBookmarked ? 'Job bookmarked' : 'Bookmark removed');
    } catch (err) {
      toast.error(err.message || 'Failed to update bookmark');
    }
  };

  const handleConfirmApply = async () => {
    if (!applyModalJob || submittingApply) return;
    setSubmittingApply(true);
    try {
      const res = await appService.apply({
        jobId: applyModalJob._id,
        notes: candidateNotes
      });
      if (res.success) {
        setAppliedJobIds((prev) => new Set(prev).add(applyModalJob._id));
        const msg = `Application submitted successfully for ${applyModalJob.title}!`;
        setSuccessMessage(msg);
        toast.success(msg);
        setApplyModalJob(null);
        setCandidateNotes('');
        setTimeout(() => setSuccessMessage(''), 4000);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to submit application');
    } finally {
      setSubmittingApply(false);
    }
  };

  const getMatchBadgeStyle = (percentage) => {
    if (percentage >= 80) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (percentage >= 65) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const filteredRecommendations = recommendations.filter((item) => {
    const job = item.job;
    const matchesSearch =
      !searchQuery ||
      job.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.companyName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.location?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesMinScore = item.matchPercentage >= minMatchFilter;
    const notApplied = !appliedJobIds.has(item.jobId);

    return matchesSearch && matchesMinScore && notApplied;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-semibold mb-2">
            <Compass className="w-3.5 h-3.5" />
            <span>AI Campus Matchmaker</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-textPrimary tracking-tight">
            Recommended Opportunities
          </h1>
          <p className="text-sm text-textSecondary mt-1">
            Personalized role recommendations ranked by technical skill overlap, campus eligibility, and career preferences
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchRecommendations}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Matches</span>
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center gap-4">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search recommended roles by title, company, or city..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white"
          />
        </div>

        {/* Min Match Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" />
          <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">Min Match:</span>
          <select
            value={minMatchFilter}
            onChange={(e) => setMinMatchFilter(Number(e.target.value))}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-primary"
          >
            <option value={0}>All Matches</option>
            <option value={60}>60%+ Match</option>
            <option value={75}>75%+ Match (Recommended)</option>
            <option value={85}>85%+ High Alignment</option>
          </select>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-sm">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <h3 className="text-sm font-bold text-textPrimary">Evaluating Campus Matches...</h3>
          <p className="text-xs text-textSecondary mt-1 max-w-sm mx-auto">
            Matching your skills against open campus placements and scoring eligibility criteria.
          </p>
        </div>
      ) : error ? (
        <div className="bg-white border border-red-200 rounded-2xl p-12 text-center shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-textPrimary">Failed to Load Recommendations</h3>
          <p className="text-xs text-red-600 mt-1 max-w-md mx-auto">{error}</p>
          <button
            onClick={fetchRecommendations}
            className="mt-4 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs transition"
          >
            Try Again
          </button>
        </div>
      ) : filteredRecommendations.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-sm">
          <Compass className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-textPrimary">No Recommendations Found</h3>
          <p className="text-xs text-textSecondary mt-1 max-w-md mx-auto">
            {minMatchFilter > 0
              ? `No jobs found with ${minMatchFilter}%+ match score. Try lowering your match filter.`
              : "You've applied to all currently open matching positions or need to add more skills in your Profile Settings to unlock matches."}
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <Link
              to="/student/profile"
              className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs transition"
            >
              Update Profile Skills
            </Link>
            <Link
              to="/student/jobs"
              className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 transition"
            >
              Browse All Jobs
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-textSecondary px-1">
            <span>
              Showing <strong className="text-textPrimary">{filteredRecommendations.length}</strong> AI-ranked campus opportunities
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Ranked by Skill Overlap & Profile Fit</span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {filteredRecommendations.map((item) => {
              const job = item.job;
              const isBookmarked = bookmarkedIds.has(item.jobId);
              const isApplied = appliedJobIds.has(item.jobId);

              return (
                <div
                  key={item.jobId}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-slate-300 hover:shadow-md transition-all flex flex-col gap-4 relative"
                >
                  {/* Top Row: Company & Title + Match Gauge */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {/* Company Avatar / Logo */}
                      <CompanyAvatar
                        src={job.company?.logoUrl || job.logo}
                        name={job.companyName}
                        size="lg"
                      />

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base sm:text-lg font-bold text-textPrimary">
                            {job.title}
                          </h2>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            {job.jobType}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-textSecondary mt-0.5">
                          {job.companyName} • {job.company?.industry || 'Technology'}
                        </p>
                      </div>
                    </div>

                    {/* Match Score Badge */}
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                      <div
                        className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow-2xs ${getMatchBadgeStyle(
                          item.matchPercentage
                        )}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{item.matchPercentage}% Match</span>
                      </div>

                      <button
                        onClick={() => handleToggleBookmark(item.jobId)}
                        title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Job'}
                        className={`p-2 rounded-xl border transition ${
                          isBookmarked
                            ? 'bg-amber-50 border-amber-200 text-amber-600'
                            : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* AI Match Rationale Box */}
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span className="text-[11px] font-bold text-indigo-950 block uppercase tracking-wider">
                        Why this is a great fit for you
                      </span>
                      <p className="text-xs text-indigo-900/90 leading-relaxed mt-0.5">
                        {item.reason}
                      </p>
                    </div>
                  </div>

                  {/* Skills Breakdown */}
                  <div className="space-y-2 pt-1 border-t border-slate-100">
                    {/* Matching Skills */}
                    <div className="flex flex-wrap gap-1.5 items-center">
                      <span className="text-[11px] font-bold text-slate-500 mr-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Matched Skills:
                      </span>
                      {item.matchingSkills && item.matchingSkills.length > 0 ? (
                        item.matchingSkills.map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-[11px] font-semibold"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">
                          Foundational engineering profile
                        </span>
                      )}
                    </div>

                    {/* Missing Skills */}
                    {item.missingSkills && item.missingSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className="text-[11px] font-bold text-slate-500 mr-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Skills to Learn:
                        </span>
                        {item.missingSkills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-md text-[11px] font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Meta Details & Action Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-textSecondary">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{job.location}</span>
                      </span>

                      {job.salaryMax > 0 && (
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            ₹{(job.salaryMin / 100000).toFixed(1)} - {(job.salaryMax / 100000).toFixed(1)} LPA
                          </span>
                        </span>
                      )}

                      <span className="flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        <span>Min CGPA: {job.eligibility?.minCgpa || 'Open'}</span>
                      </span>

                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Deadline: {new Date(job.deadline).toLocaleDateString()}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <Link
                        to={`/student/jobs?jobId=${item.jobId}`}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                      >
                        View in Board
                      </Link>

                      <button
                        onClick={() => setApplyModalJob(job)}
                        disabled={isApplied}
                        className={`px-4 py-1.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition shadow-xs ${
                          isApplied
                            ? 'bg-emerald-100 text-emerald-800 cursor-default'
                            : 'bg-primary text-white hover:bg-primary-hover'
                        }`}
                      >
                        {isApplied ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Applied</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Apply Now</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compliance Disclaimer Footer */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-textSecondary flex items-start gap-2.5 mt-8">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Notice:</strong> Job match percentages, skill gap evaluations, and placement rankings are AI-estimated guidance based on your academic profile, entered skills, and company eligibility criteria. They do not constitute an interview guarantee or job offer.
            </p>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {applyModalJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !submittingApply && setApplyModalJob(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                  Confirm Application
                </span>
                <h3 className="text-lg font-bold text-textPrimary mt-0.5">
                  Apply for {applyModalJob.title}
                </h3>
                <p className="text-xs text-textSecondary">
                  {applyModalJob.companyName} • {applyModalJob.location} ({applyModalJob.jobType})
                </p>
              </div>
              <button
                type="button"
                disabled={submittingApply}
                onClick={() => setApplyModalJob(null)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <p>• Your student profile and academic transcripts will be forwarded to the company recruiter.</p>
              <p>• You can track progress and stage updates in your Application Pipeline Tracker.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Candidate Note / Cover Note (Optional)
              </label>
              <textarea
                rows={3}
                value={candidateNotes}
                onChange={(e) => setCandidateNotes(e.target.value)}
                placeholder="Mention specific projects, graduation timeline, or why you're enthusiastic about this position..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setApplyModalJob(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmApply}
                disabled={submittingApply}
                className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-xl flex items-center gap-1.5 transition shadow-xs disabled:opacity-60"
              >
                {submittingApply ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Submitting Application...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Confirm & Apply</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
