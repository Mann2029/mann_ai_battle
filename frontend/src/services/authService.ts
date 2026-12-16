import type { AuthTokens, UserProfile } from '../types/api';
import { apiRequest, clearSessionTokens, setAccessToken, setRefreshToken } from './api';

export async function login(identity: string, password: string): Promise<UserProfile> {
  const tokens = await apiRequest<AuthTokens>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identity, password }),
  }, false);
  setAccessToken(tokens.access_token);
  setRefreshToken(tokens.refresh_token);
  try {
    return await apiRequest<UserProfile>('/auth/me');
  } catch (error) {
    clearSessionTokens();
    throw error;
  }
}

export async function register(input: { username: string; email: string; password: string }): Promise<UserProfile> {
  await apiRequest<{ id: number }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  }, false);
  return login(input.email, input.password);
}

export async function restoreSession(): Promise<UserProfile | null> {
  const { refreshSession } = await import('./api');
  const restored = await refreshSession();
  if (!restored) return null;
  try {
    return await apiRequest<UserProfile>('/auth/me');
  } catch {
    clearSessionTokens();
    return null;
  }
}

export async function logout(): Promise<void> {
  const refreshToken = typeof window === 'undefined' ? null : window.sessionStorage.getItem('campusone.refresh.v1');
  try {
    if (refreshToken) {
      await apiRequest<{}>('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      }, false);
    }
  } finally {
    clearSessionTokens();
  }
}
