import type {
  Attachment,
  CampusLocation,
  Complaint,
  DeadlineHistory,
  Escalation,
  MaintenanceRecommendation,
  QRCreateResponse,
  QRRevokeResponse,
  RecurringGroup,
  SLAPolicy,
  Verification,
  VerificationAction,
} from '../types/api';
import { apiRequest, apiRequestPage } from './api';

export function resolveQrLocation(token: string) {
  return apiRequest<CampusLocation>(`/campus/locations/qr/${encodeURIComponent(token.trim())}`, {}, false);
}

export function createLocationQr(locationId: number) {
  return apiRequest<QRCreateResponse>(`/campus/locations/${locationId}/qr`, { method: 'POST' });
}

export function updateLocationQr(locationId: number, active: boolean) {
  return apiRequest<QRCreateResponse | QRRevokeResponse>(`/campus/locations/${locationId}/qr`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
}

export function listSlaPolicies() {
  return apiRequest<SLAPolicy[]>('/admin/sla-policies');
}

export function updateSlaPolicy(policyId: number, resolutionMinutes: number, escalationIntervalMinutes: number) {
  return apiRequest<SLAPolicy>(`/admin/sla-policies/${policyId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      resolution_minutes: resolutionMinutes,
      escalation_interval_minutes: escalationIntervalMinutes,
    }),
  });
}

export function listComplaintEscalations(complaintId: number) {
  return apiRequest<Escalation[]>(`/complaints/${complaintId}/escalations`);
}

export function listAllEscalations(page = 1, pageSize = 20) {
  return apiRequestPage<Escalation>(`/admin/escalations?page=${page}&page_size=${pageSize}`);
}

export function extendComplaintDeadline(complaintId: number, minutes: number, reason: string) {
  return apiRequest<Complaint>(`/complaints/${complaintId}/deadline-extension`, {
    method: 'POST',
    body: JSON.stringify({ minutes, reason }),
  });
}

export function listDeadlineHistory(complaintId: number) {
  return apiRequest<DeadlineHistory[]>(`/complaints/${complaintId}/deadline-history`);
}

export function uploadRepairEvidence(
  complaintId: number,
  file: File,
  description: string,
  resolutionNotes: string,
) {
  const body = new FormData();
  body.append('file', file);
  body.append('description', description);
  body.append('resolution_notes', resolutionNotes);
  return apiRequest<Attachment>(`/complaints/${complaintId}/repair-evidence`, {
    method: 'POST',
    body,
  });
}

export function verifyComplaintResolution(
  complaintId: number,
  action: VerificationAction,
  reason: string,
) {
  return apiRequest<Complaint>(`/complaints/${complaintId}/verification`, {
    method: 'POST',
    body: JSON.stringify({ action, reason }),
  });
}

export function listComplaintVerifications(complaintId: number) {
  return apiRequest<Verification[]>(`/complaints/${complaintId}/verifications`);
}

export function listPendingVerifications() {
  return apiRequest<Complaint[]>('/admin/verifications/pending');
}

export interface RecurrenceFilterParams {
  start?: string;
  end?: string;
  locationId?: number;
  departmentId?: number;
  page?: number;
  pageSize?: number;
}

function buildRecurrenceQuery(params: RecurrenceFilterParams): string {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    page_size: String(params.pageSize ?? 20),
  });
  if (params.start) query.set('start', params.start);
  if (params.end) query.set('end', params.end);
  if (params.locationId) query.set('location_id', String(params.locationId));
  if (params.departmentId) query.set('department_id', String(params.departmentId));
  return query.toString();
}

export function listRecurringIssues(params: RecurrenceFilterParams = {}) {
  return apiRequestPage<RecurringGroup>(`/analytics/recurring-issues?${buildRecurrenceQuery(params)}`);
}

export function getRecurringIssue(groupId: number) {
  return apiRequest<RecurringGroup>(`/analytics/recurring-issues/${groupId}`);
}

export function listMaintenanceRecommendations(params: RecurrenceFilterParams = {}) {
  return apiRequestPage<MaintenanceRecommendation>(
    `/analytics/maintenance-recommendations?${buildRecurrenceQuery(params)}`,
  );
}
