export const APPLICATION_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];
export const JOB_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract'];
export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];

export const INTERVIEW_FORMATS = [
  'Phone',
  'Video',
  'Technical',
  'System Design',
  'HR',
  'On-site',
  'Take-home',
  'Other',
];

export const INTERVIEW_OUTCOMES = ['Scheduled', 'Passed', 'Failed', 'Cancelled', 'Pending'];

export const STATUS_STYLES = {
  Applied: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-200/80',
    dot: 'bg-sky-500',
    chart: '#0284c7',
  },
  Assessment: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-200/80',
    dot: 'bg-amber-500',
    chart: '#d97706',
  },
  Interview: {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
    dot: 'bg-indigo-500',
    chart: '#4f46e5',
  },
  Offer: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    dot: 'bg-emerald-500',
    chart: '#059669',
  },
  Rejected: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200/80',
    dot: 'bg-rose-500',
    chart: '#e11d48',
  },
};

export const OUTCOME_STYLES = {
  Scheduled: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
  Passed: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  Failed: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  Cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200/80',
};
