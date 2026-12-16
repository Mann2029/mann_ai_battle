import type { AdminOverview, ComplaintAnalytics, DepartmentAnalytics } from '../types/api';
import { apiRequest } from './api';

export function getAdminOverview() { return apiRequest<AdminOverview>('/analytics/overview'); }
export function getComplaintAnalytics() { return apiRequest<ComplaintAnalytics>('/analytics/complaints'); }
export function getDepartmentAnalytics() { return apiRequest<DepartmentAnalytics[]>('/analytics/departments'); }
