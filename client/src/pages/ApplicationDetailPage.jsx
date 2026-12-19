import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  Briefcase,
  User,
} from 'lucide-react';
import { applicationsApi, interviewsApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { APPLICATION_STATUSES, INTERVIEW_OUTCOMES } from '../utils/constants.js';
import { formatDate, formatDateTime, isSafeHttpUrl } from '../utils/formatters.js';
import { OutcomeBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { InterviewModal } from '../components/InterviewModal.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { ErrorBanner, LoadingSpinner } from '../components/States.jsx';

export const ApplicationDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [deleteAppOpen, setDeleteAppOpen] = useState(false);
  const [deletingApp, setDeletingApp] = useState(false);

  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState(null);
  const [deleteInterviewTarget, setDeleteInterviewTarget] = useState(null);
  const [deletingInterview, setDeletingInterview] = useState(false);

  const loadDetail = useCallback(async () => {
    setError('');
    try {
      const data = await applicationsApi.getById(id);
      setApplication(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load application details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleStatusChange = async (nextStatus) => {
    try {
      await applicationsApi.update(id, { status: nextStatus });
      toast.success(`Status updated to ${nextStatus}`);
      await loadDetail();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update status.'));
    }
  };

  const handleUpdateApplication = async (payload) => {
    await applicationsApi.update(id, payload);
    toast.success('Application updated.');
    await loadDetail();
  };

  const handleDeleteApplication = async () => {
    setDeletingApp(true);
    try {
      await applicationsApi.remove(id);
      toast.success('Application deleted.');
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete application.'));
      setDeletingApp(false);
    }
  };

  const handleSaveInterview = async (payload) => {
    if (editingInterview?._id) {
      await interviewsApi.update(editingInterview._id, payload);
      toast.success('Interview updated.');
    } else {
      await interviewsApi.create({ ...payload, applicationId: id });
      toast.success('Interview scheduled.');
    }
    await loadDetail();
  };

  const handleOutcomeChange = async (interviewId, outcome) => {
    try {
      await interviewsApi.update(interviewId, { outcome });
      toast.success(`Interview marked as ${outcome}.`);
      await loadDetail();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update outcome.'));
    }
  };

  const handleDeleteInterview = async () => {
    if (!deleteInterviewTarget) return;
    setDeletingInterview(true);
    try {
      await interviewsApi.remove(deleteInterviewTarget._id);
      toast.success('Interview deleted.');
      setDeleteInterviewTarget(null);
      await loadDetail();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete interview.'));
    } finally {
      setDeletingInterview(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading application details..." />;
  }

  if (error || !application) {
    return (
      <div className="space-y-4">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Applications
        </Link>
        <ErrorBanner message={error || 'Application not found.'} onRetry={loadDetail} />
      </div>
    );
  }

  const interviews = application.interviews || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Applications
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Pencil className="h-4 w-4" /> Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteAppOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      </div>

      {/* Main summary card */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {application.company}
              </h1>
              <StatusBadge status={application.status} />
            </div>
            <p className="text-base text-slate-600 font-medium">{application.position}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-slate-400" />
                {application.jobType} · {application.workMode}
              </span>
              {application.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {application.location}
                </span>
              )}
              {application.salary && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Wallet className="h-4 w-4 text-slate-400" />
                  {application.salary}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CalendarClock className="h-4 w-4 text-slate-400" />
                Applied {formatDate(application.appliedDate)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <label htmlFor="detail-status" className="sr-only">
              Update status
            </label>
            <select
              id="detail-status"
              value={application.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-800 focus:bg-white focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  Stage: {st}
                </option>
              ))}
            </select>

            {isSafeHttpUrl(application.jobUrl) && (
              <a
                href={application.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
              >
                Job Posting <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Notes
          </h2>
          <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
            {application.notes || 'No notes recorded yet. Click Edit to add context, referral info, or assessment notes.'}
          </p>
        </div>
      </section>

      {/* Interviews section */}
      <section className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Interview Rounds ({interviews.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track scheduled discussions, interviewers, and round outcomes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingInterview(null);
              setInterviewModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" /> Schedule Interview
          </button>
        </div>

        {interviews.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No interviews logged for this application yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {interviews.map((interview) => (
              <li key={interview._id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-sm font-semibold text-slate-900">{interview.round}</h3>
                    <OutcomeBadge outcome={interview.outcome} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
                    <span>{formatDateTime(interview.scheduledAt)}</span>
                    <span>{interview.format}</span>
                    {interview.interviewer && (
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" /> {interview.interviewer}
                      </span>
                    )}
                  </div>
                  {interview.notes && (
                    <p className="text-xs text-slate-600 leading-relaxed pt-1 whitespace-pre-wrap">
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
                      setInterviewModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${interview.round}`}
                    onClick={() => setDeleteInterviewTarget(interview)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ApplicationModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateApplication}
        initialData={application}
      />

      <InterviewModal
        open={interviewModalOpen}
        onClose={() => setInterviewModalOpen(false)}
        onSubmit={handleSaveInterview}
        defaultApplicationId={id}
        initialData={editingInterview}
      />

      <ConfirmModal
        open={deleteAppOpen}
        title="Delete application?"
        message={`This will permanently remove ${application.company} — ${application.position} and all ${interviews.length} linked interview round(s).`}
        confirmLabel="Delete application"
        loading={deletingApp}
        onConfirm={handleDeleteApplication}
        onClose={() => setDeleteAppOpen(false)}
      />

      <ConfirmModal
        open={Boolean(deleteInterviewTarget)}
        title="Delete interview round?"
        message={`Remove "${deleteInterviewTarget?.round}" from this application?`}
        confirmLabel="Delete interview"
        loading={deletingInterview}
        onConfirm={handleDeleteInterview}
        onClose={() => setDeleteInterviewTarget(null)}
      />
    </div>
  );
};
