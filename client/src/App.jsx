import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { RoleRoute } from './components/common/RoleRoute';

const lazyNamed = (loader, name) =>
  lazy(() => loader().then((module) => ({ default: module[name] })));

const LandingPage = lazyNamed(() => import('./pages/LandingPage'), 'LandingPage');
const LoginPage = lazyNamed(() => import('./pages/LoginPage'), 'LoginPage');
const RegisterPage = lazyNamed(() => import('./pages/RegisterPage'), 'RegisterPage');
const ForgotPasswordPage = lazyNamed(() => import('./pages/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyNamed(() => import('./pages/ResetPasswordPage'), 'ResetPasswordPage');
const JobDiscoveryPage = lazyNamed(() => import('./pages/JobDiscoveryPage'), 'JobDiscoveryPage');
const ProfileSettingsPage = lazyNamed(() => import('./pages/ProfileSettingsPage'), 'ProfileSettingsPage');
const ApplicationTrackerPage = lazyNamed(() => import('./pages/ApplicationTrackerPage'), 'ApplicationTrackerPage');
const StudentDashboard = lazyNamed(() => import('./pages/StudentDashboard'), 'StudentDashboard');
const ResumeAnalyzerPage = lazyNamed(() => import('./pages/ResumeAnalyzerPage'), 'ResumeAnalyzerPage');
const JobRecommendationsPage = lazyNamed(() => import('./pages/JobRecommendationsPage'), 'JobRecommendationsPage');
const InterviewPrepPage = lazyNamed(() => import('./pages/InterviewPrepPage'), 'InterviewPrepPage');
const OfficerDashboardPage = lazyNamed(() => import('./pages/OfficerDashboardPage'), 'OfficerDashboardPage');
const AdminDashboardPage = lazyNamed(() => import('./pages/AdminDashboardPage'), 'AdminDashboardPage');

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <Loader2 className="w-7 h-7 animate-spin text-primary" />
  </div>
);

const RoleRedirect = () => {
  const { user } = useAuth();
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'placement_officer') return <Navigate to="/officer/dashboard" replace />;
  return <Navigate to="/student/dashboard" replace />;
};

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="flex flex-col min-h-screen bg-background">
            <Navbar />
            <main className="flex-1">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                  <Route path="/jobs" element={<JobDiscoveryPage />} />

                  {/* Smart Role-Based Dashboard Redirect */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <RoleRedirect />
                      </ProtectedRoute>
                    }
                  />

                  {/* Student Role Routes */}
                  <Route
                    path="/student/dashboard"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['student']}>
                          <StudentDashboard />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/applications"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['student']}>
                          <ApplicationTrackerPage />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/resume-analyzer"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['student']}>
                          <ResumeAnalyzerPage />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/recommendations"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['student']}>
                          <JobRecommendationsPage />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/interview-prep"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['student']}>
                          <InterviewPrepPage />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/student/jobs" element={<JobDiscoveryPage />} />
                  <Route
                    path="/student/profile"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['student']}>
                          <ProfileSettingsPage />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/*"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['student']}>
                          <Navigate to="/student/dashboard" replace />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* Placement Officer Role Routes */}
                  <Route
                    path="/officer/dashboard"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['placement_officer', 'admin']}>
                          <OfficerDashboardPage />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/officer/*"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['placement_officer', 'admin']}>
                          <Navigate to="/officer/dashboard" replace />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* System Admin Role Routes */}
                  <Route
                    path="/admin/dashboard"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['admin']}>
                          <AdminDashboardPage />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/*"
                    element={
                      <ProtectedRoute>
                        <RoleRoute allowedRoles={['admin']}>
                          <Navigate to="/admin/dashboard" replace />
                        </RoleRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
