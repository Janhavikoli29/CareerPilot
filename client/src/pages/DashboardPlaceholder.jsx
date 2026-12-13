import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  GraduationCap,
  Briefcase,
  Shield,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  TrendingUp,
  FileText
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DashboardPlaceholder = () => {
  const { user, profile } = useAuth();

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <Shield className="w-3.5 h-3.5" />
            System Administrator
          </span>
        );
      case 'placement_officer':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Briefcase className="w-3.5 h-3.5" />
            Placement Officer
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <GraduationCap className="w-3.5 h-3.5" />
            Student Candidate
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 mb-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-textPrimary">
                Welcome back, {user?.fullName}!
              </h1>
              {getRoleBadge(user?.role)}
            </div>
            <p className="text-sm text-textSecondary">
              {user?.college} {profile?.branch ? `• ${profile.branch} (${profile.graduationYear})` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-success text-xs font-semibold border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Active Session
            </span>
          </div>
        </div>
      </div>

      {/* Module Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-primary/50 transition">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-primary flex items-center justify-center mb-4">
            <Briefcase className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-textPrimary mb-1">Job Discovery</h3>
          <p className="text-xs text-textSecondary mb-4">
            Browse campus drives, verified openings, and filter by eligible CGPA and department.
          </p>
          <span className="text-xs font-semibold text-primary flex items-center gap-1">
            Phase 2 Enabled Soon <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-primary/50 transition">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-primary flex items-center justify-center mb-4">
            <TrendingUp className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-textPrimary mb-1">Application Tracker</h3>
          <p className="text-xs text-textSecondary mb-4">
            Manage your applications with Kanban drag-and-drop, interviews, and recruiter contacts.
          </p>
          <span className="text-xs font-semibold text-primary flex items-center gap-1">
            Phase 3 Enabled Soon <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-primary/50 transition">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-primary flex items-center justify-center mb-4">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-textPrimary mb-1">AI Resume & Matcher</h3>
          <p className="text-xs text-textSecondary mb-4">
            Upload your resume for real-time ATS scoring, keyword gap diagnostics, and tailoring.
          </p>
          <span className="text-xs font-semibold text-primary flex items-center gap-1">
            Phase 4 Enabled Soon <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* System Status info */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-textSecondary gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          <span>Session Token: Valid for 7 days</span>
          <span>•</span>
          <span>User ID: <code className="font-mono">{user?.id}</code></span>
        </div>
        <div>
          Role Guard: <span className="font-semibold text-textPrimary uppercase">{user?.role}</span>
        </div>
      </div>
    </div>
  );
};
