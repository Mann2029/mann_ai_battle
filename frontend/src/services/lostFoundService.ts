import type { Attachment, LostFoundClaim, LostFoundItem, LostFoundMatch } from '../types/api';
import { apiRequest, apiRequestPage } from './api';

export function listLostFound(page = 1, filters: { kind?: string; category?: string; q?: string } = {}) {
  const query = new URLSearchParams({ page: String(page), page_size: '20' });
  if (filters.kind) query.set('kind', filters.kind);
  if (filters.category) query.set('category', filters.category);
  if (filters.q) query.set('q', filters.q);
  return apiRequestPage<LostFoundItem>(`/lost-found?${query.toString()}`);
}
export function getLostFoundItem(id: number) { return apiRequest<LostFoundItem>(`/lost-found/${id}`); }
export function createLostFoundItem(input: { kind: 'LOST' | 'FOUND'; category: string; description: string; color: string; location: string; occurred_at: string; private_details: string }) { return apiRequest<LostFoundItem>('/lost-found', { method: 'POST', body: JSON.stringify(input) }); }
export function listItemAttachments(id: number) { return apiRequest<Attachment[]>(`/lost-found/${id}/attachments`); }
export function uploadItemAttachment(id: number, file: File) { const body = new FormData(); body.append('file', file); return apiRequest<Attachment>(`/lost-found/${id}/attachments`, { method: 'POST', body }); }
export function listMatches(id: number) { return apiRequest<LostFoundMatch[]>(`/lost-found/${id}/matches`); }
export function analyzeMatches(id: number) { return apiRequest<LostFoundMatch | { source: 'fallback'; message: string }>(`/lost-found/${id}/matches/analyze`, { method: 'POST' }); }
export function submitClaim(id: number, evidence: string) { return apiRequest<LostFoundClaim>(`/lost-found/${id}/claim`, { method: 'POST', body: JSON.stringify({ evidence }) }); }
export function listClaims(id: number) { return apiRequest<LostFoundClaim[]>(`/lost-found/${id}/claims`); }
export function decideClaim(id: number, status: 'APPROVED' | 'REJECTED') { return apiRequest<LostFoundClaim>(`/lost-found/claims/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); }
export function confirmReturn(id: number) { return apiRequest<LostFoundItem>(`/lost-found/claims/${id}/return`, { method: 'POST' }); }
