import type { CampusLocation, EmergencyContact, TimetableEntry } from '../types/api';
import { apiRequest, apiRequestPage } from './api';

export function listCampusLocations(page = 1, q = '', kind = '') {
  const query = new URLSearchParams({ page: String(page), page_size: '20' });
  if (q) query.set('q', q);
  if (kind) query.set('kind', kind);
  return apiRequestPage<CampusLocation>(`/campus/locations?${query.toString()}`);
}
export function createCampusLocation(input: Omit<CampusLocation, 'id'>) { return apiRequest<CampusLocation>('/campus/locations', { method: 'POST', body: JSON.stringify(input) }); }
export function updateCampusLocation(id: number, input: Omit<CampusLocation, 'id'>) { return apiRequest<CampusLocation>(`/campus/locations/${id}`, { method: 'PATCH', body: JSON.stringify(input) }); }
export function listTimetable(page = 1, day?: number) {
  const query = new URLSearchParams({ page: String(page), page_size: '100' });
  if (day !== undefined) query.set('day', String(day));
  return apiRequestPage<TimetableEntry>(`/timetable?${query.toString()}`);
}
export function listUpcomingTimetable() { return apiRequest<TimetableEntry[]>('/timetable/upcoming'); }
export interface ScheduleInput { subject: string; semester: number; faculty_id: number; location_id: number; day: number; start_time: string; end_time: string; }
export function createSchedule(input: ScheduleInput) { return apiRequest<TimetableEntry>('/timetable', { method: 'POST', body: JSON.stringify(input) }); }
export function updateSchedule(id: number, input: ScheduleInput) { return apiRequest<TimetableEntry>(`/timetable/${id}`, { method: 'PATCH', body: JSON.stringify(input) }); }
export function deleteSchedule(id: number) { return apiRequest<Record<string, never>>(`/timetable/${id}`, { method: 'DELETE' }); }
export function listVerifiedEmergencyContacts() { return apiRequest<EmergencyContact[]>('/emergency/contacts', {}, false); }
