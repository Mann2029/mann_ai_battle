import { appConfig } from '../config/env';
import type { ApiEnvelope, ApiPagination } from '../types/api';

const REFRESH_KEY = 'campusone.refresh.v1';
const REQUEST_TIMEOUT_MS = 15_000;
let accessToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;
  requestId?: string;

  constructor(status: number, message: string, code = 'REQUEST_FAILED', details?: unknown, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export interface PagedData<T> {
  items: T[];
  pagination: ApiPagination;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setRefreshToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) window.sessionStorage.setItem(REFRESH_KEY, token);
  else window.sessionStorage.removeItem(REFRESH_KEY);
}

function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(REFRESH_KEY);
}

export function clearSessionTokens(): void {
  accessToken = null;
  setRefreshToken(null);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('campusone:session-expired'));
}

function errorFrom(response: Response, payload: Partial<ApiEnvelope<unknown>> | null): ApiError {
  const code = payload?.error?.code || `HTTP_${response.status}`;
  const messages: Record<string, string> = {
    VALIDATION_ERROR: 'Please check the information and try again.',
    RATE_LIMITED: 'There have been too many requests. Please wait a moment and try again.',
    HTTP_401: 'Your session has expired. Please sign in again.',
    HTTP_403: 'You do not have permission to do that.',
    HTTP_404: 'We could not find that item.',
    HTTP_409: 'This item changed or already exists. Refresh and try again.',
    HTTP_429: 'There have been too many requests. Please wait a moment and try again.',
    HTTP_500: 'The campus service encountered a problem. Please try again later.',
    HTTP_503: 'The campus service is temporarily unavailable.',
  };
  return new ApiError(
    response.status,
    messages[code] || payload?.message || 'The request could not be completed.',
    code,
    payload?.error?.details,
    payload?.request_id,
  );
}

async function parseEnvelope<T>(response: Response): Promise<ApiEnvelope<T>> {
  let payload: Partial<ApiEnvelope<T>> | null = null;
  if (response.status !== 204) {
    try {
      payload = (await response.json()) as Partial<ApiEnvelope<T>>;
    } catch {
      payload = null;
    }
  }
  if (!response.ok || payload?.success === false) throw errorFrom(response, payload);
  if (!payload || !('data' in payload)) {
    throw new ApiError(response.status, 'The server returned an unexpected response.', 'INVALID_RESPONSE');
  }
  return payload as ApiEnvelope<T>;
}

async function send(path: string, init: RequestInit, useAuth: boolean): Promise<Response> {
  if (appConfig.enableMocks) {
    const { mockApiFetch } = await import('../mocks/mockApi');
    const headers = new Headers(init.headers);
    if (useAuth && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    return mockApiFetch(path, { ...init, headers }, useAuth);
  }
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = new Headers(init.headers);
  const isMultipart = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (init.body && !isMultipart && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  headers.set('Accept-Language', typeof document === 'undefined' ? appConfig.defaultLanguage : (document.documentElement.lang || appConfig.defaultLanguage));
  if (useAuth && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  try {
    return await fetch(`${appConfig.apiBaseUrl}${path}`, {
      ...init,
      headers,
      signal: init.signal || controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(0, 'The request took too long. Check your connection and try again.', 'TIMEOUT');
    }
    throw new ApiError(0, 'Could not reach the campus service. Check your connection and try again.', 'NETWORK_ERROR');
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  refreshInFlight = (async () => {
    try {
      const response = await send('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      }, false);
      const envelope = await parseEnvelope<{ access_token: string; refresh_token: string }>(response);
      accessToken = envelope.data.access_token;
      setRefreshToken(envelope.data.refresh_token);
      return true;
    } catch {
      clearSessionTokens();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
  let response = await send(path, init, authenticated);
  const canRefresh = authenticated && response.status === 401 && !['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'].includes(path.split('?')[0]);
  if (canRefresh) {
    if (await refreshSession()) response = await send(path, init, authenticated);
    else clearSessionTokens();
  }
  const envelope = await parseEnvelope<T>(response);
  return envelope.data;
}

export async function apiRequestPage<T>(path: string, init: RequestInit = {}): Promise<PagedData<T>> {
  let response = await send(path, init, true);
  if (response.status === 401) {
    if (await refreshSession()) response = await send(path, init, true);
    else clearSessionTokens();
  }
  const envelope = await parseEnvelope<T[]>(response);
  return {
    items: envelope.data,
    pagination: envelope.pagination || { page: 1, page_size: envelope.data.length, total: envelope.data.length, total_pages: 1 },
  };
}

export async function apiDownload(path: string): Promise<Blob> {
  let response = await send(path, { method: 'GET' }, true);
  if (response.status === 401) {
    if (await refreshSession()) response = await send(path, { method: 'GET' }, true);
    else clearSessionTokens();
  }
  if (!response.ok) {
    let payload: Partial<ApiEnvelope<unknown>> | null = null;
    try { payload = await response.clone().json() as Partial<ApiEnvelope<unknown>>; } catch { payload = null; }
    throw errorFrom(response, payload);
  }
  return response.blob();
}
