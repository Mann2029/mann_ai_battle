import type { UserProfileData } from '../types/api';
import { apiRequest } from './api';

export function updateMyProfile(input: { display_name: string; semester: number | null; language: 'en' | 'hi' | 'gu' }) {
  return apiRequest<UserProfileData & { language: string }>('/users/me', { method: 'PATCH', body: JSON.stringify(input) });
}
export function changeMyPassword(current_password: string, new_password: string) {
  return apiRequest<{ reauthenticate: boolean }>('/auth/change-password', { method: 'POST', body: JSON.stringify({ current_password, new_password }) });
}
