import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { appService } from '../../services/appService';
import {
  Compass,
  LogOut,
  Menu,
  X,
  Shield,
  Briefcase,
  GraduationCap,
  Sparkles,
  Terminal,
  Bell,
  CheckCheck,
  FileText,
  User as UserIcon
} from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingNotifs(true);
      const res = await appService.getNotifications();
      if (res.success && Array.isArray(res.data)) {
        setNotifications(res.data);
      }
    } catch {
      // Non-blocking notification error
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications();
    } else {
      setNotifications([]);
      setNotifOpen(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      try {
        await appService.markNotificationRead(notif._id);
      } catch {
        // Ignore silent failure
      }
    }
    setNotifOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await appService.markAllNotificationsRead();
    } catch {
      fetchNotifications();
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin/dashboard';
    if (user.role === 'placement_officer') return '/officer/dashboard';
    return '/student/dashboard';
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition flex items-center gap-1.5 ${
      isActive ? 'text-primary font-semibold' : 'text-textSecondary hover:text-primary'
    }`;

  return (
    <nav className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white shadow-sm">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-textPrimary">CareerPilot</span>
              <span className="hidden sm:inline-block ml-1.5 text-[11px] px-2 py-0.5 rounded-full bg-primary-light text-primary font-semibold">
                AI Powered
              </span>
            </div>
          </Link>

          {/* Desktop Nav Actions */}
          <div className="hidden md:flex items-center gap-5">
            <NavLink to="/" end className={navLinkClass}>
              Overview
            </NavLink>

            <NavLink to="/jobs" className={navLinkClass}>
              <Briefcase className="w-4 h-4" />
              Job Discovery
            </NavLink>

            {isAuthenticated && user?.role === 'student' && (
              <>
                <NavLink to="/student/applications" className={navLinkClass}>
                  Applications
                </NavLink>
                <NavLink to="/student/recommendations" className={navLinkClass}>
                  <Compass className="w-3.5 h-3.5 text-secondary" />
                  AI Matches
                </NavLink>
                <NavLink to="/student/resume-analyzer" className={navLinkClass}>
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  Resume AI
                </NavLink>
                <NavLink to="/student/interview-prep" className={navLinkClass}>
                  <Terminal className="w-3.5 h-3.5 text-indigo-600" />
                  Interview Prep
                </NavLink>
              </>
            )}

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <NavLink to={getDashboardPath()} className={navLinkClass}>
                  {user?.role === 'admin' && <Shield className="w-4 h-4" />}
                  {user?.role === 'placement_officer' && <Briefcase className="w-4 h-4" />}
                  {user?.role === 'student' && <GraduationCap className="w-4 h-4" />}
                  Dashboard
                </NavLink>

                {user?.role === 'student' && (
                  <NavLink to="/student/profile" className={navLinkClass}>
                    Profile
                  </NavLink>
                )}

                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    onClick={() => {
                      const next = !notifOpen;
                      setNotifOpen(next);
                      if (next) fetchNotifications();
                    }}
                    className="relative p-2 rounded-xl text-slate-600 hover:text-primary hover:bg-slate-100 transition"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50">
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                        <span className="text-xs font-bold text-textPrimary">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {loadingNotifs && notifications.length === 0 ? (
                          <div className="p-6 text-center text-xs text-textSecondary">
                            Loading notifications...
                          </div>
                        ) : notifications.length === 0 ? (
                          <div className="p-6 text-center text-xs text-textSecondary">
                            You are all caught up!
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n._id}
                              type="button"
                              onClick={() => handleMarkRead(n)}
                              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition flex items-start gap-2.5 ${
                                !n.isRead ? 'bg-indigo-50/40' : ''
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                  !n.isRead ? 'bg-primary' : 'bg-transparent'
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-textPrimary truncate">{n.title}</p>
                                <p className="text-[11px] text-textSecondary line-clamp-2 mt-0.5">
                                  {n.message}
                                </p>
                                <span className="text-[10px] text-slate-400 mt-1 block">
                                  {new Date(n.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-4 w-px bg-slate-200" />

                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
                    {user?.fullName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="text-xs font-semibold text-textPrimary max-w-[110px] truncate">
                    {user?.fullName}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-medium text-slate-600 hover:text-danger flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 transition"
                  title="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-700 hover:text-primary px-3 py-2 rounded-lg transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-medium text-white bg-primary hover:bg-primary-hover px-4 py-2 rounded-lg shadow-sm transition"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 md:hidden">
            {isAuthenticated && (
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setNotifOpen((o) => !o);
                }}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-danger" />
                )}
              </button>
            )}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-textPrimary hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1.5 shadow-lg">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Overview
          </Link>
          <Link
            to="/jobs"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Briefcase className="w-4 h-4 text-slate-500" />
            Job Discovery
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to={getDashboardPath()}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-primary hover:bg-primary-light/50"
              >
                <GraduationCap className="w-4 h-4" />
                Dashboard
              </Link>
              {user?.role === 'student' && (
                <>
                  <Link
                    to="/student/applications"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FileText className="w-4 h-4 text-slate-500" />
                    Applications Tracker
                  </Link>
                  <Link
                    to="/student/recommendations"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Compass className="w-4 h-4 text-secondary" />
                    AI Matches
                  </Link>
                  <Link
                    to="/student/resume-analyzer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Sparkles className="w-4 h-4 text-primary" />
                    Resume AI
                  </Link>
                  <Link
                    to="/student/interview-prep"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Terminal className="w-4 h-4 text-indigo-600" />
                    Interview Prep
                  </Link>
                  <Link
                    to="/student/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <UserIcon className="w-4 h-4 text-slate-500" />
                    Profile Settings
                  </Link>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-danger hover:bg-red-50 flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-medium text-white bg-primary rounded-lg"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};
