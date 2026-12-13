import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { appService } from '../services/appService';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  LayoutGrid,
  List,
  Search,
  Calendar,
  Clock,
  AlertCircle,
  Trash2,
  History,
  Edit3,
  X,
  Loader2,
  Briefcase
} from 'lucide-react';

const COLUMNS = [
  { id: 'Applied', title: 'Applied', color: 'border-indigo-500 text-indigo-700 bg-indigo-50' },
  { id: 'Under Review', title: 'Under Review', color: 'border-amber-500 text-amber-700 bg-amber-50' },
  { id: 'Shortlisted', title: 'Shortlisted', color: 'border-purple-500 text-purple-700 bg-purple-50' },
  { id: 'Interview Scheduled', title: 'Interview', color: 'border-sky-500 text-sky-700 bg-sky-50' },
  { id: 'Selected', title: 'Selected', color: 'border-emerald-500 text-emerald-700 bg-emerald-50' },
  { id: 'Rejected', title: 'Rejected', color: 'border-red-500 text-red-700 bg-red-50' }
];

export const ApplicationTrackerPage = () => {
  const toast = useToast();
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'table'
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Modals & Action States
  const [activeAppForNotes, setActiveAppForNotes] = useState(null);
  const [savingNotes, setSavingNotes] = useState(false);
  const [activeAppForHistory, setActiveAppForHistory] = useState(null);
  const [archiveTargetId, setArchiveTargetId] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setErrorBanner('');
      const res = await appService.getMyApplications({
        limit: 100,
        ...(debouncedSearch && { search: debouncedSearch }),
        ...(statusFilter && { status: statusFilter })
      });
      if (res.success) {
        setApplications(res.data);
      }
    } catch (err) {
      setErrorBanner(err.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Escape handler for modals
  useEffect(() => {
    const onEsc = (e) => {
      if (e.key !== 'Escape') return;
      if (activeAppForNotes && !savingNotes) setActiveAppForNotes(null);
      if (activeAppForHistory) setActiveAppForHistory(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [activeAppForNotes, savingNotes, activeAppForHistory]);

  const updateStage = async (appId, newStatus) => {
    const previousApplications = [...applications];
    setApplications((prev) =>
      prev.map((app) => (app._id === appId ? { ...app, status: newStatus } : app))
    );

    try {
      const res = await appService.updateStatus(appId, {
        status: newStatus,
        notes: `Moved stage to ${newStatus}`
      });
      if (res.success && res.data) {
        setApplications((prev) =>
          prev.map((app) =>
            app._id === appId
              ? { ...app, status: res.data.status, statusHistory: res.data.statusHistory }
              : app
          )
        );
      }
      toast.success(`Stage updated to "${newStatus}"`);
    } catch (err) {
      setApplications(previousApplications);
      const msg = err.message || 'Failed to update stage on server. Changes reverted.';
      setErrorBanner(msg);
      toast.error(msg);
      setTimeout(() => setErrorBanner(''), 4000);
    }
  };

  // Handle Drag & Drop Optimistic Update
  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }
    await updateStage(draggableId, destination.droppableId);
  };

  const confirmArchive = async () => {
    if (!archiveTargetId || archiving) return;
    setArchiving(true);
    try {
      await appService.deleteApplication(archiveTargetId);
      setApplications((prev) => prev.filter((a) => a._id !== archiveTargetId));
      setArchiveTargetId(null);
      toast.success('Application archived from your active tracker');
    } catch (err) {
      toast.error(err.message || 'Failed to archive application');
    } finally {
      setArchiving(false);
    }
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!activeAppForNotes || savingNotes) return;

    setSavingNotes(true);
    try {
      await appService.updateNotesAndRecruiter(activeAppForNotes._id, {
        notes: activeAppForNotes.notes || '',
        interviewDate: activeAppForNotes.interviewDate || null,
        recruiter: activeAppForNotes.recruiter || {}
      });
      setApplications((prev) =>
        prev.map((a) => (a._id === activeAppForNotes._id ? activeAppForNotes : a))
      );
      setActiveAppForNotes(null);
      toast.success('Application notes updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update notes');
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-textPrimary tracking-tight">
            Application Pipeline Tracker
          </h1>
          <p className="text-sm text-textSecondary mt-1">
            Track status transitions, recruiter notes, and scheduled interviews across your target companies
          </p>
        </div>

        {/* View Mode Toggle Buttons */}
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'kanban'
                ? 'bg-white text-textPrimary shadow-xs'
                : 'text-textSecondary hover:text-textPrimary'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'table'
                ? 'bg-white text-textPrimary shadow-xs'
                : 'text-textSecondary hover:text-textPrimary'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Table View
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm mb-6 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            aria-label="Search applications by company or role"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company or role..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary transition w-full sm:w-auto"
          >
            <option value="">All Statuses ({applications.length})</option>
            {COLUMNS.map((col) => (
              <option key={col.id} value={col.id}>
                {col.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {errorBanner && (
        <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-danger text-xs font-semibold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={fetchApplications}
            className="px-3 py-1 bg-white border border-red-200 rounded-lg text-danger hover:bg-red-100 transition"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main View Area */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-sm">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-xs font-medium text-textSecondary">Loading your application pipeline...</p>
        </div>
      ) : applications.length === 0 && !search && !statusFilter ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center shadow-sm space-y-3">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-textPrimary">No Applications Tracked Yet</h3>
          <p className="text-xs text-textSecondary max-w-md mx-auto">
            Apply to open campus roles in Job Discovery to start tracking stages, interviews, and recruiter notes here.
          </p>
          <Link
            to="/student/jobs"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover transition"
          >
            Explore Job Openings
          </Link>
        </div>
      ) : viewMode === 'kanban' ? (
        /* ==================== KANBAN BOARD ==================== */
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-6 snap-x">
            {COLUMNS.map((col) => {
              const colApps = applications.filter((a) => a.status === col.id);
              return (
                <div
                  key={col.id}
                  className="bg-slate-100/70 border border-slate-200/80 rounded-2xl p-3 flex flex-col min-h-[460px] min-w-[260px] flex-1 snap-start"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between mb-3 px-1">
                    <span className="text-xs font-bold text-slate-700 tracking-tight">
                      {col.title}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200 shadow-2xs">
                      {colApps.length}
                    </span>
                  </div>

                  {/* Droppable Area */}
                  <Droppable droppableId={col.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`flex-1 rounded-xl p-1 space-y-2.5 transition ${
                          snapshot.isDraggingOver ? 'bg-primary-light/40' : ''
                        }`}
                      >
                        {colApps.map((app, index) => (
                          <Draggable key={app._id} draggableId={app._id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`bg-white border rounded-xl p-3.5 shadow-xs transition hover:shadow-md cursor-grab active:cursor-grabbing ${
                                  snapshot.isDragging
                                    ? 'border-primary ring-2 ring-primary/20 shadow-lg'
                                    : 'border-slate-200'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2 mb-1.5">
                                  <span className="text-[11px] font-semibold text-textSecondary truncate">
                                    {app.job?.companyName || 'Company'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setActiveAppForNotes({ ...app })}
                                    className="text-slate-400 hover:text-primary p-0.5"
                                    aria-label="Edit notes and recruiter info"
                                    title="Edit Notes & Recruiter"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <h4 className="text-xs font-bold text-textPrimary leading-snug line-clamp-1 mb-2">
                                  {app.job?.title || 'Role'}
                                </h4>

                                {app.interviewDate && (
                                  <div className="mb-2 p-1.5 rounded-lg bg-sky-50 border border-sky-100 flex items-center gap-1.5 text-[10px] font-semibold text-sky-800">
                                    <Clock className="w-3 h-3 text-sky-600 shrink-0" />
                                    <span>
                                      Interview: {new Date(app.interviewDate).toLocaleDateString()}
                                    </span>
                                  </div>
                                )}

                                {app.notes && (
                                  <p className="text-[11px] text-slate-500 line-clamp-2 italic mb-2">
                                    &ldquo;{app.notes}&rdquo;
                                  </p>
                                )}

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-textSecondary">
                                  <span>{new Date(app.appliedAt).toLocaleDateString()}</span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setActiveAppForHistory(app)}
                                      className="hover:text-primary flex items-center gap-0.5"
                                      title="View Audit Timeline"
                                    >
                                      <History className="w-3 h-3" />
                                      <span>History</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setArchiveTargetId(app._id)}
                                      className="text-slate-400 hover:text-danger"
                                      aria-label="Archive application"
                                      title="Archive"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              );
            })}
          </div>
        </DragDropContext>
      ) : (
        /* ==================== TABLE VIEW ==================== */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Company & Role</th>
                  <th className="px-5 py-3.5">Current Stage</th>
                  <th className="px-5 py-3.5">Applied Date</th>
                  <th className="px-5 py-3.5">Interview Date</th>
                  <th className="px-5 py-3.5">Recruiter Contact</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {applications.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-textSecondary">
                      No applications match your search or status filter.
                    </td>
                  </tr>
                ) : (
                  applications.map((app) => (
                    <tr key={app._id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-4">
                        <div className="font-bold text-textPrimary text-xs sm:text-sm">
                          {app.job?.title || 'Role'}
                        </div>
                        <div className="text-textSecondary text-xs">
                          {app.job?.companyName || 'Company'} • {app.job?.location || ''}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <select
                          aria-label={`Change status for ${app.job?.title}`}
                          value={app.status}
                          onChange={(e) => updateStage(app._id, e.target.value)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 font-semibold text-xs bg-slate-50 focus:outline-none focus:border-primary"
                        >
                          {COLUMNS.map((col) => (
                            <option key={col.id} value={col.id}>
                              {col.title}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-5 py-4 text-textSecondary">
                        {new Date(app.appliedAt).toLocaleDateString()}
                      </td>

                      <td className="px-5 py-4">
                        {app.interviewDate ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md text-[11px]">
                            <Calendar className="w-3 h-3" />
                            {new Date(app.interviewDate).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">None scheduled</span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-textSecondary text-[11px]">
                        {app.recruiter?.name ? (
                          <div>
                            <span className="font-medium text-slate-800">{app.recruiter.name}</span>
                            {app.recruiter.phone && <div>{app.recruiter.phone}</div>}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">&mdash;</span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setActiveAppForNotes({ ...app })}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs"
                          title="Edit Notes"
                        >
                          Notes
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveAppForHistory(app)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs"
                          title="History"
                        >
                          History
                        </button>
                        <button
                          type="button"
                          onClick={() => setArchiveTargetId(app._id)}
                          className="px-2 py-1 text-slate-400 hover:text-danger rounded-lg text-xs"
                          aria-label="Archive application"
                          title="Archive"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== EDIT NOTES & RECRUITER MODAL ==================== */}
      {activeAppForNotes && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingNotes && setActiveAppForNotes(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-textPrimary">
                  Application Details & Notes
                </h3>
                <p className="text-xs text-textSecondary">
                  {activeAppForNotes.job?.title} at {activeAppForNotes.job?.companyName}
                </p>
              </div>
              <button
                type="button"
                disabled={savingNotes}
                onClick={() => setActiveAppForNotes(null)}
                className="text-slate-400 hover:text-textPrimary p-1"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNotes} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Private Candidate Notes
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={activeAppForNotes.notes || ''}
                  onChange={(e) =>
                    setActiveAppForNotes({ ...activeAppForNotes, notes: e.target.value })
                  }
                  placeholder="Round notes, preparation checklist, or questions asked..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Scheduled Interview Date
                </label>
                <input
                  type="date"
                  value={
                    activeAppForNotes.interviewDate
                      ? new Date(activeAppForNotes.interviewDate).toISOString().split('T')[0]
                      : ''
                  }
                  onChange={(e) =>
                    setActiveAppForNotes({
                      ...activeAppForNotes,
                      interviewDate: e.target.value || null
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recruiter Name
                  </label>
                  <input
                    type="text"
                    value={activeAppForNotes.recruiter?.name || ''}
                    onChange={(e) =>
                      setActiveAppForNotes({
                        ...activeAppForNotes,
                        recruiter: { ...activeAppForNotes.recruiter, name: e.target.value }
                      })
                    }
                    placeholder="e.g. Jennifer Smith"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recruiter Phone
                  </label>
                  <input
                    type="text"
                    value={activeAppForNotes.recruiter?.phone || ''}
                    onChange={(e) =>
                      setActiveAppForNotes({
                        ...activeAppForNotes,
                        recruiter: { ...activeAppForNotes.recruiter, phone: e.target.value }
                      })
                    }
                    placeholder="+1 555-0123"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={() => setActiveAppForNotes(null)}
                  className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-xl hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingNotes}
                  className="px-5 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs flex items-center gap-1.5 disabled:opacity-60"
                >
                  {savingNotes && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{savingNotes ? 'Saving...' : 'Save Notes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== AUDIT HISTORY MODAL ==================== */}
      {activeAppForHistory && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveAppForHistory(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-textPrimary">Status Timeline History</h3>
                <p className="text-xs text-textSecondary">
                  {activeAppForHistory.job?.title} at {activeAppForHistory.job?.companyName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveAppForHistory(null)}
                className="text-slate-400 hover:text-textPrimary p-1"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {activeAppForHistory.statusHistory?.length > 0 ? (
                activeAppForHistory.statusHistory.map((item, idx) => (
                  <div key={idx} className="flex gap-3 text-xs border-l-2 border-primary/40 pl-3 py-1">
                    <div>
                      <span className="font-bold text-textPrimary block">{item.status}</span>
                      <span className="text-[10px] text-textSecondary">
                        {new Date(item.changedAt).toLocaleString()}
                      </span>
                      {(item.notes || item.note) && (
                        <p className="text-slate-600 mt-1 italic">&ldquo;{item.notes || item.note}&rdquo;</p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-textSecondary italic">No history events recorded.</p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveAppForHistory(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CONFIRM ARCHIVE MODAL ==================== */}
      <ConfirmModal
        isOpen={!!archiveTargetId}
        title="Archive Application"
        message="Are you sure you want to archive this application from your active tracker?"
        confirmLabel="Archive"
        loading={archiving}
        onConfirm={confirmArchive}
        onCancel={() => setArchiveTargetId(null)}
      />
    </div>
  );
};
