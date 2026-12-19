import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Eye,
  X,
} from 'lucide-react';
import { applicationsApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { APPLICATION_STATUSES, JOB_TYPES } from '../utils/constants.js';
import { formatDate, isSafeHttpUrl } from '../utils/formatters.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/States.jsx';

export const ApplicationsPage = () => {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [jobType, setJobType] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('appliedDate');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadApplications = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        sort,
        order,
      };
      if (debouncedQuery) params.q = debouncedQuery;
      if (status !== 'All') params.status = status;
      if (jobType !== 'All') params.jobType = jobType;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const response = await applicationsApi.list(params);
      setApplications(response.data || []);
      setMeta(response.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load applications.'));
    } finally {
      setLoading(false);
    }
  }, [page, sort, order, debouncedQuery, status, jobType, fromDate, toDate]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const hasActiveFilters =
    Boolean(debouncedQuery) || status !== 'All' || jobType !== 'All' || Boolean(fromDate) || Boolean(toDate);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setStatus('All');
    setJobType('All');
    setFromDate('');
    setToDate('');
    setSort('appliedDate');
    setOrder('desc');
    setPage(1);
  };

  const handleOpenCreate = () => {
    setEditingApp(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (app) => {
    setEditingApp(app);
    setFormOpen(true);
  };

  const handleSave = async (payload) => {
    if (editingApp?._id) {
      await applicationsApi.update(editingApp._id, payload);
      toast.success(`Updated ${payload.company}`);
    } else {
      await applicationsApi.create(payload);
      toast.success(`Added ${payload.company} — ${payload.position}`);
      setPage(1);
    }
    await loadApplications();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await applicationsApi.remove(deleteTarget._id);
      const removedInterviews = result?.deletedInterviewsCount || 0;
      toast.success(
        removedInterviews > 0
          ? `Deleted ${deleteTarget.company} and ${removedInterviews} linked interview(s).`
          : `Deleted ${deleteTarget.company}.`
      );
      setDeleteTarget(null);
      if (applications.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadApplications();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete application.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Applications</h1>
          <p className="mt-1 text-sm text-slate-500 tabular-nums">
            {meta.total} {meta.total === 1 ? 'application' : 'applications'} tracked
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add Application
        </button>
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...APPLICATION_STATUSES].map((item) => {
          const active = status === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => {
                setStatus(item);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Search & Filter bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search applications"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by company, position, or location..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Sort by"
              value={`${sort}:${order}`}
              onChange={(e) => {
                const [nextSort, nextOrder] = e.target.value.split(':');
                setSort(nextSort);
                setOrder(nextOrder);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="appliedDate:desc">Newest applied</option>
              <option value="appliedDate:asc">Oldest applied</option>
              <option value="company:asc">Company (A–Z)</option>
              <option value="company:desc">Company (Z–A)</option>
              <option value="status:asc">Status (A–Z)</option>
              <option value="updatedAt:desc">Recently updated</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                showFilters
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label htmlFor="filter-jobType" className="block text-xs font-medium text-slate-500 mb-1">
                Job Type
              </label>
              <select
                id="filter-jobType"
                value={jobType}
                onChange={(e) => {
                  setJobType(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="All">All types</option>
                {JOB_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-from" className="block text-xs font-medium text-slate-500 mb-1">
                Applied From
              </label>
              <input
                id="filter-from"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div>
              <label htmlFor="filter-to" className="block text-xs font-medium text-slate-500 mb-1">
                Applied To
              </label>
              <input
                id="filter-to"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={loadApplications} />}

      {loading ? (
        <LoadingSpinner label="Loading applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={hasActiveFilters ? 'No matching applications' : 'No applications yet'}
          description={
            hasActiveFilters
              ? 'Try clearing your search or adjusting the active status and date filters.'
              : 'Start tracking roles by adding your first job or internship application.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Application
              </button>
            )
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Company & Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3 text-center">Rounds</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/applications/${app._id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
                      >
                        {app.company}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                        <span>{app.position}</span>
                        {app.location && <span> · {app.location}</span>}
                        {isSafeHttpUrl(app.jobUrl) && (
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open job posting for ${app.company}`}
                            className="inline-flex align-middle ml-1.5 text-slate-400 hover:text-indigo-600"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      <p>{app.jobType}</p>
                      <p className="text-xs text-slate-400">{app.workMode}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 tabular-nums whitespace-nowrap">{app.salary || '—'}</td>
                    <td className="px-4 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDate(app.appliedDate)}
                    </td>
                    <td className="px-4 py-3.5 text-center tabular-nums">
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-100 px-2 text-xs font-medium text-slate-700">
                        {app.interviewCount || 0}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/applications/${app._id}`}
                          aria-label={`View ${app.company}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(app)}
                          aria-label={`Edit ${app.company}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(app)}
                          aria-label={`Delete ${app.company}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list */}
          <ul className="md:hidden divide-y divide-slate-100">
            {applications.map((app) => (
              <li key={app._id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/applications/${app._id}`}
                      className="font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {app.company}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">{app.position}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
                  <span>{app.jobType} · {app.workMode}</span>
                  {app.salary && <span>{app.salary}</span>}
                  <span>Applied {formatDate(app.appliedDate)}</span>
                  <span>{app.interviewCount || 0} rounds</span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Link
                    to={`/applications/${app._id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(app)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(app)}
                    className="inline-flex items-center justify-center rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    aria-label={`Delete ${app.company}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-600">
              <span className="tabular-nums">
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-45"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-45"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ApplicationModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
        initialData={editingApp}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete application?"
        message={`This will permanently remove ${deleteTarget?.company} — ${deleteTarget?.position} and any associated interview rounds.`}
        confirmLabel="Delete application"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
