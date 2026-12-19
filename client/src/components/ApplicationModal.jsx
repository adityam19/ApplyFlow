import { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';
import { APPLICATION_STATUSES, JOB_TYPES, WORK_MODES } from '../utils/constants.js';
import { isSafeHttpUrl, toDateInputValue } from '../utils/formatters.js';
import { getErrorMessage, getFieldErrors } from '../api/client.js';

const buildInitialForm = (initial) => ({
  company: initial?.company || '',
  position: initial?.position || '',
  location: initial?.location || '',
  jobType: initial?.jobType || 'Internship',
  workMode: initial?.workMode || 'Hybrid',
  appliedDate: toDateInputValue(initial?.appliedDate),
  jobUrl: initial?.jobUrl || '',
  salary: initial?.salary || '',
  status: initial?.status || 'Applied',
  notes: initial?.notes || '',
});

const inputClass = (hasError) =>
  `w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-colors focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
      : 'border-slate-200 focus:border-indigo-400 focus:ring-indigo-100'
  }`;

export const ApplicationModal = ({ open, onClose, onSubmit, initialData = null }) => {
  const isEditing = Boolean(initialData?._id);
  const [form, setForm] = useState(() => buildInitialForm(initialData));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(initialData));
      setErrors({});
      setSubmitError('');
    }
  }, [open, initialData]);

  const validate = () => {
    const next = {};
    if (!form.company.trim()) next.company = 'Company name is required.';
    if (!form.position.trim()) next.position = 'Position title is required.';
    if (!form.appliedDate) next.appliedDate = 'Application date is required.';
    if (form.jobUrl.trim() && !isSafeHttpUrl(form.jobUrl.trim())) {
      next.jobUrl = 'Enter a valid http:// or https:// URL.';
    }
    return next;
  };

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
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
      await onSubmit({
        company: form.company.trim(),
        position: form.position.trim(),
        location: form.location.trim(),
        jobType: form.jobType,
        workMode: form.workMode,
        appliedDate: form.appliedDate,
        jobUrl: form.jobUrl.trim(),
        salary: form.salary.trim(),
        status: form.status,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...getFieldErrors(err) }));
      setSubmitError(getErrorMessage(err, 'Could not save application.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? 'Edit Application' : 'Add Job Application'}
      description={
        isEditing
          ? 'Update status, compensation, or notes for this opportunity.'
          : 'Log a new role to track every milestone in one place.'
      }
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="app-company" className="block text-sm font-medium text-slate-700 mb-1">
              Company <span className="text-rose-500">*</span>
            </label>
            <input
              id="app-company"
              type="text"
              value={form.company}
              onChange={handleChange('company')}
              placeholder="e.g. Frigga Cloud Labs"
              className={inputClass(errors.company)}
            />
            {errors.company && <p className="mt-1 text-xs text-rose-600">{errors.company}</p>}
          </div>

          <div>
            <label htmlFor="app-position" className="block text-sm font-medium text-slate-700 mb-1">
              Position <span className="text-rose-500">*</span>
            </label>
            <input
              id="app-position"
              type="text"
              value={form.position}
              onChange={handleChange('position')}
              placeholder="e.g. Software Developer Intern"
              className={inputClass(errors.position)}
            />
            {errors.position && <p className="mt-1 text-xs text-rose-600">{errors.position}</p>}
          </div>

          <div>
            <label htmlFor="app-status" className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              id="app-status"
              value={form.status}
              onChange={handleChange('status')}
              className={inputClass(errors.status)}
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-date" className="block text-sm font-medium text-slate-700 mb-1">
              Application Date <span className="text-rose-500">*</span>
            </label>
            <input
              id="app-date"
              type="date"
              value={form.appliedDate}
              onChange={handleChange('appliedDate')}
              className={inputClass(errors.appliedDate)}
            />
            {errors.appliedDate && <p className="mt-1 text-xs text-rose-600">{errors.appliedDate}</p>}
          </div>

          <div>
            <label htmlFor="app-jobType" className="block text-sm font-medium text-slate-700 mb-1">
              Job Type
            </label>
            <select
              id="app-jobType"
              value={form.jobType}
              onChange={handleChange('jobType')}
              className={inputClass(errors.jobType)}
            >
              {JOB_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-workMode" className="block text-sm font-medium text-slate-700 mb-1">
              Work Mode
            </label>
            <select
              id="app-workMode"
              value={form.workMode}
              onChange={handleChange('workMode')}
              className={inputClass(errors.workMode)}
            >
              {WORK_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-location" className="block text-sm font-medium text-slate-700 mb-1">
              Location
            </label>
            <input
              id="app-location"
              type="text"
              value={form.location}
              onChange={handleChange('location')}
              placeholder="e.g. Bengaluru, India"
              className={inputClass(errors.location)}
            />
          </div>

          <div>
            <label htmlFor="app-salary" className="block text-sm font-medium text-slate-700 mb-1">
              Salary / Package
            </label>
            <input
              id="app-salary"
              type="text"
              value={form.salary}
              onChange={handleChange('salary')}
              placeholder="e.g. ₹30,000 / mo or ₹12 LPA"
              className={inputClass(errors.salary)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="app-url" className="block text-sm font-medium text-slate-700 mb-1">
            Job Posting URL
          </label>
          <input
            id="app-url"
            type="url"
            value={form.jobUrl}
            onChange={handleChange('jobUrl')}
            placeholder="https://company.com/careers/role"
            className={inputClass(errors.jobUrl)}
          />
          {errors.jobUrl && <p className="mt-1 text-xs text-rose-600">{errors.jobUrl}</p>}
        </div>

        <div>
          <label htmlFor="app-notes" className="block text-sm font-medium text-slate-700 mb-1">
            Notes
          </label>
          <textarea
            id="app-notes"
            rows={3}
            value={form.notes}
            onChange={handleChange('notes')}
            placeholder="Referral details, assessment deadlines, tech stack highlights..."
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
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Application'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
