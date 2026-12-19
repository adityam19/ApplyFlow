import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Pencil, Plus, Trash2, User } from 'lucide-react';
import { applicationsApi, interviewsApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { INTERVIEW_OUTCOMES } from '../utils/constants.js';
import { formatDateTime, formatRelativeCountdown } from '../utils/formatters.js';
import { OutcomeBadge } from '../components/StatusBadge.jsx';
import { InterviewModal } from '../components/InterviewModal.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/States.jsx';

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'all', label: 'All' },
];

export const InterviewsPage = () => {
  const toast = useToast();
  const [scope, setScope] = useState('upcoming');
  const [outcomeFilter, setOutcomeFilter] = useState('All');
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = { scope };
      if (outcomeFilter !== 'All') params.outcome = outcomeFilter;
      const [intData, appRes] = await Promise.all([
        interviewsApi.list(params),
        applicationsApi.list({ limit: 100, sort: 'company', order: 'asc' }),
      ]);
      setInterviews(intData || []);
      setApplications(appRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load interviews.'));
    } finally {
      setLoading(false);
    }
  }, [scope, outcomeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (payload) => {
    if (editingInterview?._id) {
      await interviewsApi.update(editingInterview._id, payload);
      toast.success('Interview updated.');
    } else {
      await interviewsApi.create(payload);
      toast.success('Interview scheduled.');
    }
    await loadData();
  };

  const handleOutcomeChange = async (id, outcome) => {
    try {
      await interviewsApi.update(id, { outcome });
      toast.success(`Marked as ${outcome}.`);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update outcome.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await interviewsApi.remove(deleteTarget._id);
      toast.success('Interview deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete interview.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Interviews</h1>
          <p className="mt-1 text-sm text-slate-500">
            Stay ahead of upcoming rounds and review feedback from past interviews.
          </p>
        </div>
        <button
          type="button"
          disabled={applications.length === 0}
          onClick={() => {
            setEditingInterview(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Schedule Interview
        </button>
      </div>

      {/* Tabs and filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200/80 shadow-xs self-start">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                scope === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by outcome"
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 self-start sm:self-auto"
        >
          <option value="All">All outcomes</option>
          {INTERVIEW_OUTCOMES.map((outcome) => (
            <option key={outcome} value={outcome}>
              {outcome}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingSpinner label="Loading interviews..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Add an application first"
          description="Interviews are linked to tracked applications. Add a role before scheduling your first round."
          action={
            <Link
              to="/applications"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Go to Applications
            </Link>
          }
        />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={`No ${scope === 'all' ? '' : `${scope} `}interviews`}
          description="Schedule your next interview round to track prep notes, interviewers, and outcomes."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingInterview(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Schedule Interview
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {interviews.map((interview) => (
            <article
              key={interview._id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-slate-300/80 transition-colors"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/applications/${interview.applicationId}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
                    >
                      {interview.application?.company || 'Company'}
                    </Link>
                    <span className="text-slate-300">·</span>
                    <span className="text-sm font-medium text-slate-700">{interview.round}</span>
                    <OutcomeBadge outcome={interview.outcome} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {interview.application?.position}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <CalendarClock className="h-3.5 w-3.5 text-indigo-500" />
                      {formatDateTime(interview.scheduledAt)}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                      {interview.format}
                    </span>
                    {interview.interviewer && (
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" /> {interview.interviewer}
                      </span>
                    )}
                    {scope === 'upcoming' && (
                      <span className="font-semibold text-indigo-600">
                        {formatRelativeCountdown(interview.scheduledAt)}
                      </span>
                    )}
                  </div>
                  {interview.notes && (
                    <p className="text-xs text-slate-600 leading-relaxed pt-2 whitespace-pre-wrap">
                      {interview.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Outcome for ${interview.round}`}
                    value={interview.outcome}
                    onChange={(e) => handleOutcomeChange(interview._id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    {INTERVIEW_OUTCOMES.map((outcome) => (
                      <option key={outcome} value={outcome}>
                        {outcome}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`Edit ${interview.round}`}
                    onClick={() => {
                      setEditingInterview(interview);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${interview.round}`}
                    onClick={() => setDeleteTarget(interview)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <InterviewModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        applications={applications}
        initialData={editingInterview}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete interview?"
        message={`Permanently delete "${deleteTarget?.round}" for ${deleteTarget?.application?.company || 'this application'}?`}
        confirmLabel="Delete interview"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
