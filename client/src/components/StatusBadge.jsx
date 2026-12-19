import { STATUS_STYLES, OUTCOME_STYLES } from '../utils/constants.js';

export const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Applied;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
};

export const OutcomeBadge = ({ outcome }) => {
  const style = OUTCOME_STYLES[outcome] || OUTCOME_STYLES.Pending;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${style}`}
    >
      {outcome}
    </span>
  );
};
