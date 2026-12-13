import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { adminService } from '../services/adminService';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  ShieldAlert,
  Users,
  Building,
  Briefcase,
  Sparkles,
  CheckCircle,
  XCircle,
  Search,
  PlusCircle,
  ExternalLink,
  Loader2,
  Activity,
  Layers,
  AlertTriangle,
  Edit3,
  X
} from 'lucide-react';

const EMPTY_COMPANY_FORM = {
  name: '',
  industry: 'Technology',
  headquarters: 'San Francisco, CA',
  tier: 'Enterprise',
  website: '',
  description: ''
};

export const AdminDashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'companies' | 'telemetry'
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Users State
  const [users, setUsers] = useState([]);
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const debouncedUserSearch = useDebounce(userSearch, 300);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [toggleConfirmUser, setToggleConfirmUser] = useState(null);

  // Companies State
  const [companies, setCompanies] = useState([]);
  const [companyPage, setCompanyPage] = useState(1);
  const [companyPagination, setCompanyPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companySearch, setCompanySearch] = useState('');
  const debouncedCompanySearch = useDebounce(companySearch, 300);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState(null);
  const [companyForm, setCompanyForm] = useState(EMPTY_COMPANY_FORM);
  const [submittingCompany, setSubmittingCompany] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      const res = await adminService.getStats();
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load platform telemetry');
    } finally {
      setLoadingStats(false);
    }
  }, [toast]);

  const fetchUsers = useCallback(
    async (pageToLoad = userPage) => {
      try {
        setUsersLoading(true);
        const params = { page: pageToLoad, limit: 15 };
        if (debouncedUserSearch.trim()) params.search = debouncedUserSearch.trim();
        if (roleFilter !== 'all') params.role = roleFilter;
        if (statusFilter !== 'all') params.isActive = statusFilter === 'active';
        const res = await adminService.getUsers(params);
        if (res.success) {
          setUsers(res.data || []);
          if (res.pagination) setUserPagination(res.pagination);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load users directory');
      } finally {
        setUsersLoading(false);
      }
    },
    [userPage, debouncedUserSearch, roleFilter, statusFilter, toast]
  );

  const fetchCompanies = useCallback(
    async (pageToLoad = companyPage) => {
      try {
        setCompaniesLoading(true);
        const params = { page: pageToLoad, limit: 12 };
        if (debouncedCompanySearch.trim()) params.search = debouncedCompanySearch.trim();
        const res = await adminService.getCompanies(params);
        if (res.success) {
          setCompanies(res.data || []);
          if (res.pagination) setCompanyPagination(res.pagination);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load partner companies');
      } finally {
        setCompaniesLoading(false);
      }
    },
    [companyPage, debouncedCompanySearch, toast]
  );

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers(userPage);
    if (activeTab === 'companies') fetchCompanies(companyPage);
  }, [activeTab, userPage, companyPage, fetchUsers, fetchCompanies]);

  useEffect(() => {
    if (!showCompanyModal) return;
    const onEsc = (e) => {
      if (e.key === 'Escape' && !submittingCompany) setShowCompanyModal(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [showCompanyModal, submittingCompany]);

  const requestToggleStatus = (targetUser) => {
    if (targetUser._id === user?._id || targetUser._id === user?.id) {
      toast.error('Administrators cannot deactivate their own account');
      return;
    }
    setToggleConfirmUser(targetUser);
  };

  const confirmToggleStatus = async () => {
    if (!toggleConfirmUser || actionLoadingId) return;
    try {
      setActionLoadingId(toggleConfirmUser._id);
      const res = await adminService.toggleUserStatus(toggleConfirmUser._id);
      if (res.success) {
        toast.success(
          `${toggleConfirmUser.fullName} is now ${res.data.isActive ? 'active' : 'deactivated'}`
        );
        setToggleConfirmUser(null);
        fetchUsers(userPage);
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update user status');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleApproveOfficer = async (officerId) => {
    if (actionLoadingId) return;
    try {
      setActionLoadingId(officerId);
      const res = await adminService.approveOfficer(officerId);
      if (res.success) {
        toast.success('Placement officer approved');
        fetchUsers(userPage);
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to approve officer');
    } finally {
      setActionLoadingId(null);
    }
  };

  const openCreateCompanyModal = () => {
    setEditingCompanyId(null);
    setCompanyForm(EMPTY_COMPANY_FORM);
    setShowCompanyModal(true);
  };

  const openEditCompanyModal = (company) => {
    setEditingCompanyId(company._id);
    setCompanyForm({
      name: company.name || '',
      industry: company.industry || 'Technology',
      headquarters: company.headquarters || '',
      tier: company.tier || 'Enterprise',
      website: company.website || '',
      description: company.description || ''
    });
    setShowCompanyModal(true);
  };

  const handleSaveCompanySubmit = async (e) => {
    e.preventDefault();
    if (submittingCompany) return;

    try {
      setSubmittingCompany(true);
      const payload = {
        ...companyForm,
        name: companyForm.name.trim(),
        industry: companyForm.industry.trim(),
        headquarters: companyForm.headquarters.trim(),
        website: companyForm.website.trim(),
        description: companyForm.description.trim()
      };
      const res = editingCompanyId
        ? await adminService.updateCompany(editingCompanyId, payload)
        : await adminService.createCompany(payload);

      if (res.success) {
        toast.success(editingCompanyId ? 'Partner company updated' : 'Partner company registered');
        setShowCompanyModal(false);
        setCompanyForm(EMPTY_COMPANY_FORM);
        fetchCompanies(companyPage);
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save partner company');
    } finally {
      setSubmittingCompany(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 p-6 md:p-8 rounded-2xl text-white shadow-lg">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-purple-200 uppercase tracking-wider mb-3">
            <ShieldAlert className="w-3.5 h-3.5" />
            Root Authority &bull; System Administration
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Platform Governance Console
          </h1>
          <p className="text-slate-300 text-sm mt-1 max-w-xl">
            User security &amp; role authorization, institutional partner companies, AI operations telemetry, and system metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openCreateCompanyModal}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 rounded-xl font-medium shadow-md transition text-xs sm:text-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Add Partner Company
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Platform Users</span>
            <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-textPrimary">
            {loadingStats ? '...' : stats?.users?.total || 0}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">
            {stats?.users?.students || 0} Students &bull; {stats?.users?.officers || 0} Officers
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Active Jobs</span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-textPrimary">
            {loadingStats ? '...' : stats?.jobs?.active || 0}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">
            {stats?.jobs?.total || 0} total postings
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">Applications</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-textPrimary">
            {loadingStats ? '...' : stats?.applications?.total || 0}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">Pipeline submissions</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-textSecondary uppercase">AI Operations Run</span>
            <div className="p-2 bg-purple-50 rounded-xl text-purple-600">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-purple-600">
            {loadingStats ? '...' : stats?.ai?.totalAnalyses || 0}
          </p>
          <span className="text-xs text-textSecondary mt-1 block">Audited AI executions</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`pb-3 px-4 font-semibold text-xs sm:text-sm transition border-b-2 flex items-center gap-2 ${
            activeTab === 'users'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-textSecondary hover:text-textPrimary'
          }`}
        >
          <Users className="w-4 h-4" />
          User Governance
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('companies')}
          className={`pb-3 px-4 font-semibold text-xs sm:text-sm transition border-b-2 flex items-center gap-2 ${
            activeTab === 'companies'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-textSecondary hover:text-textPrimary'
          }`}
        >
          <Building className="w-4 h-4" />
          Partner Companies
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('telemetry')}
          className={`pb-3 px-4 font-semibold text-xs sm:text-sm transition border-b-2 flex items-center gap-2 ${
            activeTab === 'telemetry'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-textSecondary hover:text-textPrimary'
          }`}
        >
          <Activity className="w-4 h-4" />
          Platform Telemetry
        </button>
      </div>

      {/* TAB 1: USER GOVERNANCE */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setUserPage(1);
              fetchUsers(1);
            }}
            className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm"
          >
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                aria-label="Search users"
                placeholder="Search user by name, email, or college..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-purple-600 focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setUserPage(1);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-purple-600"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="placement_officer">Placement Officers</option>
                <option value="admin">Administrators</option>
              </select>

              <select
                aria-label="Filter by account status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setUserPage(1);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-purple-600"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>

              <button
                type="submit"
                className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-purple-700 transition"
              >
                Filter
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {usersLoading ? (
              <div className="py-16 flex flex-col items-center justify-center text-textSecondary">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-purple-600" />
                <p className="text-xs">Loading users directory...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="py-16 text-center text-textSecondary">
                <Users className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-textPrimary">No users match query</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">User</th>
                      <th className="px-6 py-3.5">Role</th>
                      <th className="px-6 py-3.5">Affiliation / College</th>
                      <th className="px-6 py-3.5">Account Status</th>
                      <th className="px-6 py-3.5">Approval</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-textPrimary text-xs sm:text-sm">{u.fullName}</div>
                          <div className="text-xs text-textSecondary">{u.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                            u.role === 'admin'
                              ? 'bg-purple-100 text-purple-700'
                              : u.role === 'placement_officer'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {u.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 text-xs">{u.college || 'N/A'}</td>
                        <td className="px-6 py-4">
                          {u.isActive ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                              <CheckCircle className="w-3.5 h-3.5" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                              <XCircle className="w-3.5 h-3.5" /> Deactivated
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {u.role === 'placement_officer' ? (
                            u.isApproved ? (
                              <span className="text-xs font-semibold text-emerald-600">Approved</span>
                            ) : (
                              <span className="text-xs font-semibold text-amber-600 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> Pending Approval
                              </span>
                            )
                          ) : (
                            <span className="text-xs text-slate-400">&mdash;</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {u.role === 'placement_officer' && !u.isApproved && (
                            <button
                              type="button"
                              onClick={() => handleApproveOfficer(u._id)}
                              disabled={actionLoadingId === u._id}
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 transition disabled:opacity-50"
                            >
                              Approve
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => requestToggleStatus(u)}
                            disabled={actionLoadingId === u._id || u._id === user?._id || u._id === user?.id}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition disabled:opacity-40 ${
                              u.isActive
                                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                            }`}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {userPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={userPage <= 1}
                onClick={() => setUserPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-textSecondary px-2">
                Page {userPagination.page} of {userPagination.totalPages}
              </span>
              <button
                type="button"
                disabled={userPage >= userPagination.totalPages}
                onClick={() => setUserPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PARTNER COMPANIES */}
      {activeTab === 'companies' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                aria-label="Search partner companies"
                placeholder="Search partner companies by name, industry, or HQ..."
                value={companySearch}
                onChange={(e) => {
                  setCompanySearch(e.target.value);
                  setCompanyPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:border-purple-600 focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={openCreateCompanyModal}
              className="flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              Add Partner
            </button>
          </div>

          {companiesLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-textSecondary">
              <Loader2 className="w-8 h-8 animate-spin mb-2 text-purple-600" />
              <p className="text-xs">Loading corporate partners...</p>
            </div>
          ) : companies.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
              <Building className="w-12 h-12 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-textPrimary">No partner companies found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {companies.map((company) => (
                <div
                  key={company._id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-textPrimary text-base">{company.name}</h3>
                        <p className="text-xs text-textSecondary">{company.industry}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 shrink-0">
                        {company.tier || 'Enterprise'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2">
                      {company.description || 'Leading partner hiring across software engineering, cloud, and AI.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                    <span className="text-textSecondary font-medium">
                      {company.activeJobsCount || 0} active openings
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEditCompanyModal(company)}
                        className="text-slate-600 hover:text-purple-600 inline-flex items-center gap-1 font-semibold"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      {company.website && (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-purple-600 hover:text-purple-700 inline-flex items-center gap-1 font-semibold"
                        >
                          Site <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {companyPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={companyPage <= 1}
                onClick={() => setCompanyPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-textSecondary px-2">
                Page {companyPagination.page} of {companyPagination.totalPages}
              </span>
              <button
                type="button"
                disabled={companyPage >= companyPagination.totalPages}
                onClick={() => setCompanyPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PLATFORM TELEMETRY */}
      {activeTab === 'telemetry' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-textPrimary flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                AI Operations Telemetry Breakdown
              </h3>
              <p className="text-xs text-textSecondary">
                Audited operations logged to AIAnalysisHistory with model latency and telemetry.
              </p>

              <div className="space-y-3">
                {[
                  { label: 'Resume ATS Analysis', count: stats?.ai?.byType?.resume_analysis || 0, style: 'bg-purple-100 text-purple-700' },
                  { label: 'Resume JD Matcher', count: stats?.ai?.byType?.resume_job_match || 0, style: 'bg-blue-100 text-blue-700' },
                  { label: 'Job Recommendation Engine', count: stats?.ai?.byType?.job_recommendation || 0, style: 'bg-emerald-100 text-emerald-700' },
                  { label: 'Mock Interview Evaluations', count: stats?.ai?.byType?.interview_feedback || 0, style: 'bg-amber-100 text-amber-700' }
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-xs font-semibold text-slate-700">{row.label}</span>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${row.style}`}>
                      {row.count} runs
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-textPrimary flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                Application Pipeline Distribution
              </h3>
              <p className="text-xs text-textSecondary">
                Global status distribution of candidate job applications.
              </p>

              <div className="space-y-3">
                {['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'].map((st) => (
                  <div key={st} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-xs font-semibold text-slate-700">{st}</span>
                    <span className="text-xs font-bold px-2.5 py-0.5 bg-slate-200 text-slate-800 rounded-md">
                      {stats?.applications?.byStatus?.[st] || 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT COMPANY MODAL */}
      {showCompanyModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !submittingCompany && setShowCompanyModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-lg font-bold text-textPrimary">
                  {editingCompanyId ? 'Edit Partner Company' : 'Add Partner Company'}
                </h3>
                <p className="text-xs text-textSecondary">
                  Manage corporate partner profile for campus drives &amp; job listings.
                </p>
              </div>
              <button
                type="button"
                disabled={submittingCompany}
                onClick={() => setShowCompanyModal(false)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCompanySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  placeholder="e.g. Anthropic AI"
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Industry *</label>
                  <input
                    type="text"
                    required
                    value={companyForm.industry}
                    onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tier</label>
                  <select
                    value={companyForm.tier}
                    onChange={(e) => setCompanyForm({ ...companyForm, tier: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-purple-600"
                  >
                    <option value="Startup">Startup</option>
                    <option value="Mid-Size">Mid-Size</option>
                    <option value="Enterprise">Enterprise</option>
                    <option value="FAANG+">FAANG+</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Headquarters</label>
                <input
                  type="text"
                  value={companyForm.headquarters}
                  onChange={(e) => setCompanyForm({ ...companyForm, headquarters: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Website URL</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={companyForm.website}
                  onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={companyForm.description}
                  onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                  placeholder="Brief corporate overview..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-purple-600 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingCompany}
                  onClick={() => setShowCompanyModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCompany}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submittingCompany && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submittingCompany ? 'Saving...' : editingCompanyId ? 'Save Changes' : 'Add Company'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM USER STATUS TOGGLE MODAL */}
      <ConfirmModal
        isOpen={!!toggleConfirmUser}
        title={toggleConfirmUser?.isActive ? 'Deactivate User Account' : 'Activate User Account'}
        message={
          toggleConfirmUser?.isActive
            ? `Are you sure you want to deactivate ${toggleConfirmUser?.fullName}? Active tokens will be invalidated immediately.`
            : `Re-activate ${toggleConfirmUser?.fullName} so they can sign in again?`
        }
        confirmLabel={toggleConfirmUser?.isActive ? 'Deactivate' : 'Activate'}
        variant={toggleConfirmUser?.isActive ? 'danger' : 'primary'}
        loading={!!actionLoadingId}
        onConfirm={confirmToggleStatus}
        onCancel={() => setToggleConfirmUser(null)}
      />
    </div>
  );
};

export default AdminDashboardPage;
