import { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';
import { INTERVIEW_FORMATS, INTERVIEW_OUTCOMES } from '../utils/constants.js';
import { toDateTimeLocalValue } from '../utils/formatters.js';
import { getErrorMessage, getFieldErrors } from '../api/client.js';

const inputClass = (hasError) =>
  `w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-colors focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
      : 'border-slate-200 focus:border-indigo-400 focus:ring-indigo-100'
  }`;

export const InterviewModal = ({
  open,
  onClose,
  onSubmit,
  applications = [],
  defaultApplicationId = '',
  initialData = null,
}) => {
  const isEditing = Boolean(initialData?._id);

  const buildInitial = () => ({
    applicationId:
      initialData?.applicationId?._id || initialData?.applicationId || defaultApplicationId || '',
    scheduledAt: toDateTimeLocalValue(initialData?.scheduledAt),
    round: initialData?.round || '',
    format: initialData?.format || 'Video',
    interviewer: initialData?.interviewer || '',
    outcome: initialData?.outcome || 'Scheduled',
    notes: initialData?.notes || '',
  });

  const [form, setForm] = useState(buildInitial);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInitial());
      setErrors({});
      setSubmitError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialData, defaultApplicationId]);

  const validate = () => {
    const next = {};
    if (!isEditing && !form.applicationId) next.applicationId = 'Please select an application.';
    if (!form.round.trim()) next.round = 'Interview round is required.';
    if (!form.scheduledAt) next.scheduledAt = 'Date and time is required.';
    return next;
  };

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        round: form.round.trim(),
        format: form.format,
        interviewer: form.interviewer.trim(),
        outcome: form.outcome,
        notes: form.notes.trim(),
      };
      if (!isEditing) {
        payload.applicationId = form.applicationId;
      }
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...getFieldErrors(err) }));
      setSubmitError(getErrorMessage(err, 'Could not save interview.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? 'Edit Interview' : 'Schedule Interview'}
      description={
        isEditing
          ? 'Update timing, outcome, or preparation notes.'
          : 'Link an interview round to one of your tracked applications.'
      }
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {submitError}
          </div>
        )}

        {!isEditing && !defaultApplicationId && (
          <div>
            <label htmlFor="int-app" className="block text-sm font-medium text-slate-700 mb-1">
              Application <span className="text-rose-500">*</span>
            </label>
            <select
              id="int-app"
              value={form.applicationId}
              onChange={handleChange('applicationId')}
              className={inputClass(errors.applicationId)}
            >
              <option value="">Select an application...</option>
              {applications.map((app) => (
                <option key={app._id} value={app._id}>
                  {app.company} — {app.position}
                </option>
              ))}
            </select>
            {errors.applicationId && <p className="mt-1 text-xs text-rose-600">{errors.applicationId}</p>}
          </div>
        )}

        <div>
          <label htmlFor="int-round" className="block text-sm font-medium text-slate-700 mb-1">
            Round Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="int-round"
            type="text"
            value={form.round}
            onChange={handleChange('round')}
            placeholder="e.g. Technical Round 1 — MERN & DSA"
            className={inputClass(errors.round)}
          />
          {errors.round && <p className="mt-1 text-xs text-rose-600">{errors.round}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="int-date" className="block text-sm font-medium text-slate-700 mb-1">
              Date & Time <span className="text-rose-500">*</span>
            </label>
            <input
              id="int-date"
              type="datetime-local"
              value={form.scheduledAt}
              onChange={handleChange('scheduledAt')}
              className={inputClass(errors.scheduledAt)}
            />
            {errors.scheduledAt && <p className="mt-1 text-xs text-rose-600">{errors.scheduledAt}</p>}
          </div>

          <div>
            <label htmlFor="int-format" className="block text-sm font-medium text-slate-700 mb-1">
              Format
            </label>
            <select
              id="int-format"
              value={form.format}
              onChange={handleChange('format')}
              className={inputClass(errors.format)}
            >
              {INTERVIEW_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="int-interviewer" className="block text-sm font-medium text-slate-700 mb-1">
              Interviewer
            </label>
            <input
              id="int-interviewer"
              type="text"
              value={form.interviewer}
              onChange={handleChange('interviewer')}
              placeholder="Optional name"
              className={inputClass(errors.interviewer)}
            />
          </div>

          <div>
            <label htmlFor="int-outcome" className="block text-sm font-medium text-slate-700 mb-1">
              Outcome
            </label>
            <select
              id="int-outcome"
              value={form.outcome}
              onChange={handleChange('outcome')}
              className={inputClass(errors.outcome)}
            >
              {INTERVIEW_OUTCOMES.map((outcome) => (
                <option key={outcome} value={outcome}>
                  {outcome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="int-notes" className="block text-sm font-medium text-slate-700 mb-1">
            Preparation Notes / Feedback
          </label>
          <textarea
            id="int-notes"
            rows={3}
            value={form.notes}
            onChange={handleChange('notes')}
            placeholder="Topics to revise, questions to ask, or feedback received..."
            className={inputClass(errors.notes)}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Schedule Interview'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
