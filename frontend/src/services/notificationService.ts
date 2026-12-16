import type { CampusNotification } from '../types/api';
import { apiRequest, apiRequestPage } from './api';

export function listNotifications(page = 1, unread = false) { return apiRequestPage<CampusNotification>(`/notifications?page=${page}&page_size=20&unread=${unread}`); }
export function markNotificationRead(id: number) { return apiRequest<CampusNotification>(`/notifications/${id}/read`, { method: 'PATCH' }); }
