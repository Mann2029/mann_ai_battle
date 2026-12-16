import type { Attachment, Resource } from '../types/api';
import { apiRequest, apiRequestPage, apiDownload } from './api';

export function listResources(page = 1, filters: { subject?: string; semester?: number } = {}) {
  const query = new URLSearchParams({ page: String(page), page_size: '20' });
  if (filters.subject) query.set('subject', filters.subject);
  if (filters.semester) query.set('semester', String(filters.semester));
  return apiRequestPage<Resource>(`/resources?${query.toString()}`);
}
export function createResource(input: { title: string; description: string; subject: string; semester: number }) { return apiRequest<Resource>('/resources', { method: 'POST', body: JSON.stringify(input) }); }
export function listResourceAttachments(id: number) { return apiRequest<Attachment[]>(`/resources/${id}/attachments`); }
export function uploadResourceAttachment(id: number, file: File) { const body = new FormData(); body.append('file', file); return apiRequest<Attachment>(`/resources/${id}/attachments`, { method: 'POST', body }); }
export function downloadAttachment(id: number) { return apiDownload(`/attachments/${id}`); }
export function downloadResourceAttachment(id: number) { return apiDownload(`/attachments/${id}`); }
