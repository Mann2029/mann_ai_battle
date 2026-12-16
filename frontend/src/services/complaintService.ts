import type { AdminOverview, Attachment, Complaint, ComplaintAnalysis, ComplaintComment, ComplaintFeedback, ComplaintHistoryEntry, ComplaintStatus, Department } from '../types/api';
import { apiRequest, apiRequestPage } from './api';

export function listComplaints(page = 1, pageSize = 20, filters: { status?: string; departmentId?: number } = {}) {
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
  if (filters.status) query.set('status', filters.status);
  if (filters.departmentId) query.set('department_id', String(filters.departmentId));
  return apiRequestPage<Complaint>(`/complaints?${query.toString()}`);
}
export function getComplaint(id: number) { return apiRequest<Complaint>(`/complaints/${id}`); }
export function getComplaintHistory(id: number) { return apiRequest<ComplaintHistoryEntry[]>(`/complaints/${id}/history`); }
export function listComplaintComments(id: number, page = 1) { return apiRequestPage<ComplaintComment>(`/complaints/${id}/comments?page=${page}&page_size=20`); }
export function postComplaintComment(id: number, text: string) { return apiRequest<ComplaintComment>(`/complaints/${id}/comments`, { method: 'POST', body: JSON.stringify({ text }) }); }
export function listComplaintAttachments(id: number) { return apiRequest<Attachment[]>(`/complaints/${id}/attachments`); }
export function uploadComplaintAttachment(id: number, file: File) { const body = new FormData(); body.append('file', file); return apiRequest<Attachment>(`/complaints/${id}/attachments`, { method: 'POST', body }); }
export function analyzeComplaintImage(id: number) { return apiRequest<ComplaintAnalysis>(`/complaints/${id}/analyze-image`, { method: 'POST' }); }
export function makeIdempotencyKey(): string { return globalThis.crypto?.randomUUID?.() || `campus-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`; }
export function submitComplaint(input: { title: string; description: string; location: string; location_id?: number; equipment_identifier?: string }, idempotencyKey = makeIdempotencyKey()) {
  return apiRequest<Complaint>('/complaints', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(input) });
}
export function updateComplaintStatus(id: number, status: ComplaintStatus) { return apiRequest<Complaint>(`/complaints/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); }
export function assignComplaint(id: number, departmentId: number) { return apiRequest<Complaint>(`/complaints/${id}/assign`, { method: 'POST', body: JSON.stringify({ department_id: departmentId }) }); }
export function submitComplaintFeedback(id: number, rating: number, text: string) { return apiRequest<ComplaintFeedback>(`/complaints/${id}/feedback`, { method: 'POST', body: JSON.stringify({ rating, text }) }); }
export function listDepartments() { return apiRequest<Department[]>('/departments'); }
export function getAdminOverview() { return apiRequest<AdminOverview>('/analytics/overview'); }
