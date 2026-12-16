import { apiRequestPage } from './api';

export interface AuditLog { id: number; actor_id: number; action: string; target_type: string; target_id: string | number; created_at: string; }
export function listAuditLogs(page = 1) { return apiRequestPage<AuditLog>(`/audit-logs?page=${page}&page_size=20`); }
