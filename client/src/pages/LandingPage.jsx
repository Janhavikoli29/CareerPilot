import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ArrowRight,
  Sparkles,
  Kanban,
  FileSearch,
  MessageSquare,
  ShieldCheck,
  Loader2
} from 'lucide-react';

export const LandingPage = () => {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [quickLoadingRole, setQuickLoadingRole] = useState(null);

  const getRoleDashboard = (role) => {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'placement_officer') return '/officer/dashboard';
    return '/student/dashboard';
  };

  const handleQuickLogin = async (roleKey, email, password) => {
    if (quickLoadingRole) return;
    setQuickLoadingRole(roleKey);
    try {
      const data = await login({ email, password });
      toast.success(`Signed in as ${data.user?.fullName}`);
      navigate(getRoleDashboard(data.user?.role));
    } catch (err) {
      toast.error(err.message || 'Demo login failed. Please sign in manually.');
      navigate('/login');
    } finally {
      setQuickLoadingRole(null);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-32">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.indigo.100),theme(colors.slate.50))] opacity-60" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-light border border-primary/20 text-xs font-semibold text-primary mb-6 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Gen Placement & Application Copilot</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-textPrimary tracking-tight max-w-4xl mx-auto leading-tight sm:leading-none">
            Land your dream role with <span className="text-primary">AI Precision</span> & Effortless Tracking.
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-textSecondary max-w-2xl mx-auto leading-relaxed">
            The full-stack platform bridging students, campus placement officers, and recruiters with ATS resume intelligence, Kanban trackers, and interactive interview coaching.
          </p>

          {/* Action CTAs */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            {isAuthenticated ? (
              <Link
                to={getRoleDashboard(user?.role)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition"
              >
                Go to Dashboard ({user?.role?.replace('_', ' ')})
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition"
                >
                  Create Student Account
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 bg-white border border-slate-200 text-slate-800 font-semibold rounded-xl hover:bg-slate-50 shadow-sm transition"
                >
                  Sign In to Existing Portal
                </Link>
              </>
            )}
          </div>

          {/* Quick Demo Credentials Card */}
          <div className="mt-12 max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <span className="text-sm font-bold text-textPrimary">Demo Accounts Available</span>
              </div>
              <span className="text-xs text-textSecondary">Click any role card to sign in immediately</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={quickLoadingRole !== null}
                onClick={() => handleQuickLogin('student', 'student@apex.edu', 'Student123!')}
                className="text-left p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-primary hover:bg-primary-light/30 transition focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-primary uppercase tracking-wider">Student</span>
                  {quickLoadingRole === 'student' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
                <p className="text-xs font-mono text-slate-800 truncate">student@apex.edu</p>
                <p className="text-xs font-mono text-slate-500">Student123!</p>
              </button>

              <button
                type="button"
                disabled={quickLoadingRole !== null}
                onClick={() => handleQuickLogin('officer', 'officer@apex.edu', 'Officer123!')}
                className="text-left p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-secondary hover:bg-indigo-50/40 transition focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-secondary uppercase tracking-wider">Officer</span>
                  {quickLoadingRole === 'officer' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-secondary" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
                <p className="text-xs font-mono text-slate-800 truncate">officer@apex.edu</p>
                <p className="text-xs font-mono text-slate-500">Officer123!</p>
              </button>

              <button
                type="button"
                disabled={quickLoadingRole !== null}
                onClick={() => handleQuickLogin('admin', 'admin@careerpilot.com', 'AdminSecure123!')}
                className="text-left p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-400 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Admin</span>
                  {quickLoadingRole === 'admin' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-700" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
                <p className="text-xs font-mono text-slate-800 truncate">admin@careerpilot.com</p>
                <p className="text-xs font-mono text-slate-500">AdminSecure123!</p>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillar Grid */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-textPrimary">
              Engineered for Real-World Placement Success
            </h2>
            <p className="mt-3 text-textSecondary text-sm sm:text-base">
              A single synchronized engine connecting students, placement cells, and recruiters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl border border-slate-200 bg-background hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-primary flex items-center justify-center mb-4">
                <FileSearch className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-textPrimary mb-2">AI ATS Resume Analysis</h3>
              <p className="text-sm text-textSecondary leading-relaxed">
                Upload your PDF or DOCX resume to receive instant score breakdowns, keyword gaps, and job-tailoring recommendations powered by Google Gemini.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-background hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-primary flex items-center justify-center mb-4">
                <Kanban className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-textPrimary mb-2">Kanban & Table Tracking</h3>
              <p className="text-sm text-textSecondary leading-relaxed">
                Organize applications across review, interview, and selection pipelines with drag-and-drop state updates, recruiter notes, and scheduled dates.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-background hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-primary flex items-center justify-center mb-4">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-textPrimary mb-2">Mock Interview Coach</h3>
              <p className="text-sm text-textSecondary leading-relaxed">
                Practice technical, system design, and behavioral questions tailored to your target company and skills with real-time feedback and scoring.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
