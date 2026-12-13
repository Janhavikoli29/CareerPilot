import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Compass, Mail, Lock, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '';
  const sessionExpired = new URLSearchParams(location.search).get('session_expired');

  const isRouteAllowedForRole = (path, role) => {
    if (!path || path === '/dashboard' || path === '/login' || path === '/register') return false;
    if (path.startsWith('/admin')) return role === 'admin';
    if (path.startsWith('/officer')) return role === 'placement_officer' || role === 'admin';
    if (path.startsWith('/student')) return role === 'student';
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      const data = await login({ email: email.trim(), password });
      const role = data.user?.role;
      if (isRouteAllowedForRole(from, role)) {
        navigate(from, { replace: true });
      } else if (role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else if (role === 'placement_officer') {
        navigate('/officer/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-sm">
              <Compass className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-textPrimary">CareerPilot</span>
          </Link>
          <h2 className="text-xl font-bold text-textPrimary">Welcome back</h2>
          <p className="text-sm text-textSecondary mt-1">
            Sign in to access your applications and placement dashboard
          </p>
        </div>

        {/* Quick Demo Credentials Card */}
        <div className="mb-6 p-4 rounded-xl bg-slate-100/80 border border-slate-200">
          <span className="text-xs font-semibold text-slate-700 block mb-2">
            Quick-Fill Demo Credentials:
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDemoFill('student@apex.edu', 'Student123!')}
              className="text-xs px-2.5 py-1 bg-white border border-slate-300 rounded-lg hover:border-primary text-slate-700 font-medium transition"
            >
              🎓 Student
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('officer@apex.edu', 'Officer123!')}
              className="text-xs px-2.5 py-1 bg-white border border-slate-300 rounded-lg hover:border-primary text-slate-700 font-medium transition"
            >
              💼 Officer
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('admin@careerpilot.com', 'AdminSecure123!')}
              className="text-xs px-2.5 py-1 bg-white border border-slate-300 rounded-lg hover:border-primary text-slate-700 font-medium transition"
            >
              🛡️ Admin
            </button>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          {sessionExpired && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-warning text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Your session has expired. Please sign in again.</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-danger text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-primary hover:text-primary-hover"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary-hover focus:outline-none shadow-sm transition disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-textSecondary">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-semibold text-primary hover:text-primary-hover">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
