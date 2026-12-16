import type { ApiEnvelope, ApiPagination, Complaint, ComplaintHistoryEntry, ComplaintStatus, Department, UserProfile } from '../types/api';

const DEMO_IDENTITY = 'demo@student.local';
const DEMO_PASSWORD = 'CampusOneDemo!';
const DEMO_ACCESS = 'campusone-demo-access';
const DEMO_REFRESH = 'campusone-demo-refresh';
let demoIdentity = DEMO_IDENTITY;
let demoPassword = DEMO_PASSWORD;
let nextId = 2;
let user: UserProfile = { id: 1, username: 'demo_student', email: DEMO_IDENTITY, role: 'STUDENT', language: 'en' };
let complaints: Complaint[] = [{
  id: 1, user_id: 1, title: 'Demo issue report', description: 'This record exists only in the local development mock. It is not a real campus report.', location: 'Demo location (not a campus site)', status: 'UNDER_REVIEW', department_id: null,
  idempotency_key: 'demo-seed', analysis: null, created_at: '2026-01-15T09:00:00Z',
}];
let history: ComplaintHistoryEntry[] = [{ id: 1, complaint_id: 1, actor_id: 1, status: 'SUBMITTED', created_at: '2026-01-15T09:00:00Z' }, { id: 2, complaint_id: 1, actor_id: 1, status: 'UNDER_REVIEW', created_at: '2026-01-15T10:00:00Z' }];
const idempotency = new Map<string, number>([['demo-seed', 1]]);

function respond<T>(data: T, status = 200, pagination?: ApiPagination, message?: string): Response {
  const envelope: ApiEnvelope<T> = { success: status < 400, data, ...(pagination ? { pagination } : {}), ...(message ? { message } : {}) };
  return new Response(JSON.stringify(envelope), { status, headers: { 'Content-Type': 'application/json' } });
}
function fail(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ success: false, message, error: { code, details: [] }, request_id: 'demo-request' }), { status, headers: { 'Content-Type': 'application/json' } });
}
function bodyOf(init: RequestInit): Record<string, unknown> {
  try { return JSON.parse(String(init.body || '{}')) as Record<string, unknown>; } catch { return {}; }
}
function userForRole(role: string): UserProfile {
  const accepted = ['STUDENT', 'FACULTY', 'STAFF', 'ADMIN'].includes(role) ? role as UserProfile['role'] : 'STUDENT';
  return { id: 1, username: accepted === 'STUDENT' ? 'demo_student' : `demo_${accepted.toLowerCase()}`, email: DEMO_IDENTITY, role: accepted, language: 'en' };
}
const transitions: Record<ComplaintStatus, ComplaintStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED'], UNDER_REVIEW: ['ASSIGNED', 'REJECTED'], ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['AWAITING_VERIFICATION'], AWAITING_VERIFICATION: ['RESOLVED', 'REOPENED'], RESOLVED: ['CLOSED', 'REOPENED'], CLOSED: [], REOPENED: ['UNDER_REVIEW'], REJECTED: [],
};

export async function mockApiFetch(path: string, init: RequestInit, authenticated: boolean): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const body = bodyOf(init);
  const headers = new Headers(init.headers);
  const userAuth = !authenticated || headers.get('Authorization') === `Bearer ${DEMO_ACCESS}`;
  const p = path.split('?')[0];
  if (p === '/auth/login' && method === 'POST') {
    const identity = String(body.identity || '').toLowerCase();
    if ((identity !== demoIdentity.toLowerCase() && identity !== user.username.toLowerCase()) || body.password !== demoPassword) return fail(401, 'HTTP_401', 'Demo sign-in failed. Use the demo credentials shown in the demo banner.');
    user = userForRole('STUDENT');
    return respond({ access_token: DEMO_ACCESS, refresh_token: DEMO_REFRESH, token_type: 'bearer' });
  }
  if (p === '/auth/register' && method === 'POST') {
    if (typeof body.username !== 'string' || typeof body.email !== 'string' || typeof body.password !== 'string') return fail(422, 'VALIDATION_ERROR', 'Enter the required account information.');
    user = { id: 1, username: body.username, email: body.email, role: 'STUDENT', language: 'en' };
    demoIdentity = body.email;
    demoPassword = body.password;
    return respond({ id: 1 }, 201, undefined, 'Demo student account created locally.');
  }
  if (p === '/auth/refresh' && method === 'POST') {
    return body.refresh_token === DEMO_REFRESH ? respond({ access_token: DEMO_ACCESS, refresh_token: DEMO_REFRESH }) : fail(401, 'HTTP_401', 'The demo session has expired.');
  }
  if (p === '/auth/logout' && method === 'POST') return respond({});
  if (p === '/auth/me' && method === 'GET') return userAuth ? respond(user) : fail(401, 'HTTP_401', 'Sign in to continue.');
  if (!userAuth) return fail(401, 'HTTP_401', 'Sign in to continue.');
  if (p === '/complaints' && method === 'GET') {
    const query = new URLSearchParams(path.split('?')[1] || '');
    const page = Math.max(1, Number(query.get('page') || 1));
    const pageSize = Math.max(1, Math.min(100, Number(query.get('page_size') || 20)));
    const owned = complaints.filter((item) => item.user_id === user.id).sort((a, b) => b.id - a.id);
    return respond(owned.slice((page - 1) * pageSize, page * pageSize), 200, { page, page_size: pageSize, total: owned.length, total_pages: Math.max(1, Math.ceil(owned.length / pageSize)) });
  }
  if (p === '/complaints' && method === 'POST') {
    const key = headers.get('Idempotency-Key');
    if (!key) return fail(400, 'VALIDATION_ERROR', 'An idempotency key is required.');
    const duplicate = idempotency.get(key);
    if (duplicate) return respond(complaints.find((item) => item.id === duplicate)!);
    if (typeof body.title !== 'string' || typeof body.description !== 'string' || typeof body.location !== 'string') return fail(422, 'VALIDATION_ERROR', 'Title, description and location are required.');
    const item: Complaint = { id: nextId++, user_id: user.id, title: body.title, description: body.description, location: body.location, status: 'SUBMITTED', department_id: null, idempotency_key: key, analysis: null, created_at: new Date().toISOString() };
    complaints.push(item); idempotency.set(key, item.id);
    history.push({ id: history.length + 1, complaint_id: item.id, actor_id: user.id, status: item.status, created_at: item.created_at });
    return respond(item, 201, undefined, 'Demo report accepted locally; no campus backend was contacted.');
  }
  const historyMatch = p.match(/^\/complaints\/(\d+)\/history$/);
  if (historyMatch && method === 'GET') {
    const item = complaints.find((entry) => entry.id === Number(historyMatch[1]));
    if (!item || (user.role === 'STUDENT' && item.user_id !== user.id)) return fail(404, 'HTTP_404', 'Demo report not found.');
    return respond(history.filter((entry) => entry.complaint_id === item.id));
  }
  const detailMatch = p.match(/^\/complaints\/(\d+)$/);
  if (detailMatch && method === 'GET') {
    const item = complaints.find((entry) => entry.id === Number(detailMatch[1]));
    if (!item || (user.role === 'STUDENT' && item.user_id !== user.id)) return fail(404, 'HTTP_404', 'Demo report not found.');
    return respond(item);
  }
  const statusMatch = p.match(/^\/complaints\/(\d+)\/status$/);
  if (statusMatch && method === 'PATCH') {
    if (user.role !== 'ADMIN' && user.role !== 'STAFF') return fail(403, 'HTTP_403', 'The demo role cannot change report status.');
    const item = complaints.find((entry) => entry.id === Number(statusMatch[1]));
    const next = String(body.status) as ComplaintStatus;
    if (!item) return fail(404, 'HTTP_404', 'Demo report not found.');
    if (!transitions[item.status].includes(next)) return fail(409, 'HTTP_409', 'That status transition is not allowed in the demo workflow.');
    item.status = next;
    history.push({ id: history.length + 1, complaint_id: item.id, actor_id: user.id, status: next, created_at: new Date().toISOString() });
    return respond(item);
  }
  const assignMatch = p.match(/^\/complaints\/(\d+)\/assign$/);
  if (assignMatch && method === 'POST') {
    if (user.role !== 'ADMIN') return fail(403, 'HTTP_403', 'Only the demo administrator can assign reports.');
    const item = complaints.find((entry) => entry.id === Number(assignMatch[1]));
    if (!item) return fail(404, 'HTTP_404', 'Demo report not found.');
    item.department_id = Number(body.department_id) || null;
    return respond(item);
  }
  if (p === '/departments' && method === 'GET') return respond([{ id: 1, name: 'Demo department (not an institutional team)' }] satisfies Department[]);
  if (p === '/analytics/overview' && method === 'GET') {
    const counts: Partial<Record<ComplaintStatus, number>> = {};
    for (const item of complaints) counts[item.status] = (counts[item.status] || 0) + 1;
    return respond({ total_complaints: complaints.length, complaints_by_status: counts });
  }
  return fail(503, 'HTTP_503', 'This module is not implemented in the local demo adapter.');
}
