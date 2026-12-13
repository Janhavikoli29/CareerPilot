import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { appService } from '../services/appService';
import {
  Briefcase,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Calendar,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Loader2,
  ChevronRight,
  GraduationCap
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

export const StudentDashboard = () => {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await appService.getStudentDashboardStats();
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white border border-red-200 rounded-2xl p-8 text-center shadow-sm">
          <AlertCircle className="w-10 h-10 text-danger mx-auto mb-3" />
          <h2 className="text-base font-bold text-textPrimary mb-1">Could Not Load Dashboard</h2>
          <p className="text-xs text-textSecondary mb-4">{error}</p>
          <button
            type="button"
            onClick={fetchStats}
            className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const counts = stats?.counts || {
    total: 0,
    applied: 0,
    underReview: 0,
    shortlisted: 0,
    interviewScheduled: 0,
    selected: 0,
    rejected: 0
  };

  const statusDistribution = stats?.statusDistribution || [];
  const monthlyActivity = stats?.monthlyActivity || [];
  const upcomingInterviews = stats?.upcomingInterviews || [];
  const recentApplications = stats?.recentApplications || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-primary uppercase tracking-wider">
                Student Placement Portal
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-textSecondary font-medium">
                {profile?.collegeName || user?.college}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-textPrimary tracking-tight">
              Hello, {user?.fullName}!
            </h1>
            <p className="text-xs sm:text-sm text-textSecondary mt-1">
              {profile?.branch || 'Engineering'}
              {profile?.graduationYear ? ` • Class of ${profile.graduationYear}` : ''}
              {' • '}
              CGPA:{' '}
              <span className="font-semibold text-textPrimary">
                {profile?.cgpa !== undefined && profile?.cgpa !== null ? Number(profile.cgpa).toFixed(2) : 'Not set'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Link
              to="/student/jobs"
              className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs transition flex items-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Explore Open Jobs</span>
            </Link>
            <Link
              to="/student/applications"
              className="px-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100 transition"
            >
              Kanban Tracker
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-xs font-medium text-textSecondary block">Total Applied</span>
          <div className="text-2xl font-black text-textPrimary mt-1">{counts.total}</div>
          <span className="text-[10px] text-textSecondary mt-1 block">Active opportunities</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-xs font-medium text-amber-700 block">Under Review</span>
          <div className="text-2xl font-black text-amber-600 mt-1">{counts.underReview}</div>
          <span className="text-[10px] text-textSecondary mt-1 block">Screening resume</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-xs font-medium text-purple-700 block">Shortlisted</span>
          <div className="text-2xl font-black text-purple-600 mt-1">{counts.shortlisted}</div>
          <span className="text-[10px] text-textSecondary mt-1 block">Assessment passed</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-xs font-medium text-sky-700 block">Interviews</span>
          <div className="text-2xl font-black text-sky-600 mt-1">{counts.interviewScheduled}</div>
          <span className="text-[10px] text-textSecondary mt-1 block">Technical screens</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs col-span-2 lg:col-span-1">
          <span className="text-xs font-medium text-emerald-700 block">Offers / Selected</span>
          <div className="text-2xl font-black text-emerald-600 mt-1">{counts.selected}</div>
          <span className="text-[10px] text-textSecondary mt-1 block">Successful placements</span>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Status Distribution Donut Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-textPrimary tracking-tight">
              Application Pipeline Distribution
            </h3>
            <p className="text-xs text-textSecondary mt-0.5">
              Breakdown by recruitment funnel status
            </p>
          </div>

          <div className="h-64 my-2">
            {statusDistribution.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-textSecondary italic">
                No active applications to plot.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '0.75rem',
                      borderColor: '#E2E8F0',
                      fontSize: '12px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Legend */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-[11px]">
            {statusDistribution.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-600 truncate">
                  {item.name} ({item.value})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Activity Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-textPrimary tracking-tight">
              Application Activity Cadence
            </h3>
            <p className="text-xs text-textSecondary mt-0.5">
              Applications submitted over the last 6 months
            </p>
          </div>

          <div className="h-64 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyActivity} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '0.75rem',
                    borderColor: '#E2E8F0',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="applications" fill="#4F46E5" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-textSecondary">
            <span>Keep a steady submission pace for higher callback rates</span>
            <Link to="/student/jobs" className="text-primary font-semibold hover:underline">
              Browse More Jobs →
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Section: Upcoming Interviews & Recent Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Upcoming Interviews Widget */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-600" />
              <h3 className="text-sm font-bold text-textPrimary">Upcoming Interviews</h3>
            </div>
            <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">
              {upcomingInterviews.length} Scheduled
            </span>
          </div>

          {upcomingInterviews.length === 0 ? (
            <div className="py-8 text-center text-xs text-textSecondary">
              No interviews scheduled yet. Keep applying and practicing!
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingInterviews.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="text-[11px] font-semibold text-textSecondary block">
                      {item.companyName}
                    </span>
                    <h4 className="text-xs font-bold text-textPrimary">{item.jobTitle}</h4>
                    {item.recruiter?.name && (
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Recruiter: {item.recruiter.name}
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block text-[11px] font-bold text-sky-800 bg-sky-100/70 px-2.5 py-1 rounded-lg">
                      {new Date(item.interviewDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Applications Feed */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-textPrimary">Recent Applications</h3>
            </div>
            <Link
              to="/student/applications"
              className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-0.5"
            >
              View Tracker <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentApplications.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-xs text-textSecondary">
                You haven&apos;t submitted any applications yet.
              </p>
              <Link
                to="/student/jobs"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-light text-primary text-xs font-semibold rounded-xl hover:bg-indigo-100 transition"
              >
                <Briefcase className="w-3.5 h-3.5" />
                Browse Job Openings
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentApplications.map((app) => (
                <div
                  key={app._id}
                  className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 flex items-center justify-between gap-3 transition"
                >
                  <div>
                    <h4 className="text-xs font-bold text-textPrimary">{app.job?.title || 'Role'}</h4>
                    <span className="text-[11px] text-textSecondary">
                      {app.job?.companyName || 'Company'} • Applied {new Date(app.appliedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                      app.status === 'Selected'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : app.status === 'Rejected'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : app.status === 'Interview Scheduled'
                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
