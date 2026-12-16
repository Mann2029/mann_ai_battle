import type { ComplaintStatus, UserRole } from '../types/api';

/** Display guidance only; FastAPI remains the authority for every transition. */
export const complaintTransitions: Record<ComplaintStatus, ComplaintStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['ASSIGNED', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['AWAITING_VERIFICATION', 'RESOLVED'],
  AWAITING_VERIFICATION: [],
  RESOLVED: ['CLOSED', 'REOPENED'],
  CLOSED: [],
  REOPENED: ['UNDER_REVIEW'],
  REJECTED: [],
};

export function availableComplaintActions(status: ComplaintStatus, role: UserRole, isReporter: boolean): ComplaintStatus[] {
  const roleName = role.toUpperCase();
  const possible = complaintTransitions[status] || [];
  if (roleName === 'ADMIN') return possible;
  if (isReporter) return possible.filter((next) => next === 'CLOSED' || next === 'REOPENED');
  if (roleName === 'DEPARTMENT_STAFF') return possible.filter((next) => next !== 'CLOSED' && next !== 'REOPENED');
  return [];
}
