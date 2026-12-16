import { useTranslation } from 'react-i18next';
import type { ComplaintStatus } from '../../types/api';

const statusClass: Record<ComplaintStatus, string> = {
  SUBMITTED: 'status--submitted', UNDER_REVIEW: 'status--review', ASSIGNED: 'status--assigned',
  IN_PROGRESS: 'status--progress', AWAITING_VERIFICATION: 'status--verification', RESOLVED: 'status--resolved', CLOSED: 'status--closed',
  REOPENED: 'status--reopened', REJECTED: 'status--rejected',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const { t } = useTranslation();
  return <span className={`status-badge ${statusClass[status] || ''}`}><span className="status-badge__dot" aria-hidden="true" />{t(`status.${status}`, { defaultValue: status.replaceAll('_', ' ') })}</span>;
}
