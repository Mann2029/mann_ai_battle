export type UserRole = 'STUDENT' | 'FACULTY' | 'DEPARTMENT_STAFF' | 'ADMIN' | (string & {});
export type ComplaintStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'AWAITING_VERIFICATION' | 'RESOLVED' | 'CLOSED' | 'REOPENED' | 'REJECTED';
export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface UserProfileData { user_id: number; display_name: string; semester: number | null; }
export interface UserProfile { id: number; username: string; email: string; role: UserRole; language?: 'en' | 'hi' | 'gu' | string; profile?: UserProfileData | null; }
export interface AuthTokens { access_token: string; refresh_token: string; token_type: 'bearer' | string; expires_in?: number; }
export interface ComplaintAnalysis {
  category?: string; priority?: ComplaintPriority; summary?: string; explanation?: string; manual_review?: boolean;
  recommended_department_id?: number | null; possible_duplicate_id?: number | null; emergency_notice?: string | null; source?: string;
}
export interface Complaint {
  id: number; user_id: number; title: string; description: string; location: string; status: ComplaintStatus;
  department_id: number | null; idempotency_key: string; analysis: ComplaintAnalysis | null; created_at: string;
  location_id?: number | null; equipment_identifier?: string | null;
  deadline_at?: string | null; original_deadline_at?: string | null;
  sla_policy_id?: number | null; sla_policy_version?: number | null; escalation_level?: number | null;
}
export interface ComplaintHistoryEntry { id: number; complaint_id: number; actor_id: number; status: ComplaintStatus; created_at: string; }
export interface ComplaintComment { id: number; complaint_id: number; user_id: number; text: string; created_at: string; }
export interface ComplaintFeedback { id: number; user_id: number; complaint_id: number | null; rating: number; text: string; created_at: string; }
export interface Department { id: number; name: string; }
export interface CampusLocation { id: number; name: string; kind: 'BUILDING' | 'CLASSROOM' | 'LAB' | 'SERVICE' | string; building: string; description: string; verified: boolean; }
export interface TimetableEntry { id: number; subject: string; semester: number; faculty_id: number; location_id: number; day: number; start_time: string; end_time: string; }
export interface Resource { id: number; user_id: number; title: string; description: string; subject: string; semester: number; created_at: string; }
export interface Attachment { id: number; user_id: number; complaint_id: number | null; item_id: number | null; resource_id: number | null; mime: string; size: number; purpose?: 'ORIGINAL' | 'REPAIR_EVIDENCE' | string; }
export interface LostFoundItem { id: number; user_id: number; kind: 'LOST' | 'FOUND'; category: string; description: string; color: string; location: string; occurred_at: string; status: 'OPEN' | 'RETURNED' | string; created_at: string; private_details?: string; }
export interface LostFoundMatch { id: number; item_id: number; candidate_id: number; score: number; explanation: string; source: string; }
export interface LostFoundClaim { id: number; item_id: number; user_id: number; evidence: string; status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED' | string; verified_by: number | null; }
export interface ChatSession { id: number; user_id: number; created_at: string; }
export interface ChatMessage { id: number; session_id: number; role: 'user' | 'assistant' | string; text: string; source: string; created_at: string; }
export interface CampusNotification { id: number; user_id: number; message: string; kind: string; read: boolean; created_at: string; }
export interface EmergencyContact { id: number; name: string; phone: string; location: string; verified: boolean; }
export interface AdminOverview {
  total_complaints: number; open_complaints: number; resolved_complaints: number; complaints_by_status: Partial<Record<ComplaintStatus, number>>;
  lost_found_total: number; items_returned: number; active_users: number; chat_messages: number;
}
export interface ComplaintAnalytics { category: Record<string, number>; priority: Record<string, number>; locations: Record<string, number>; average_resolution_seconds: number | null; }
export interface DepartmentAnalytics { id: number; name: string; complaints: number; }
export interface ApiPagination { page: number; page_size: number; total: number; total_pages: number; }
export interface ApiEnvelope<T> { success: boolean; message?: string; data: T; request_id?: string; pagination?: ApiPagination; error?: { code?: string; details?: unknown }; }
export interface HealthStatus { status?: string; database?: string; }

export interface QRCreateResponse { id: number; location_id: number; token: string; is_active?: boolean; }
export interface QRRevokeResponse { revoked: number; }
export interface SLAPolicy {
  id: number; department_id: number | null; priority: ComplaintPriority;
  resolution_minutes: number; escalation_interval_minutes: number;
  policy_version: number; is_active: boolean; created_at: string; updated_at: string;
}
export interface Escalation {
  id: number; complaint_id: number; escalation_level: number;
  escalated_to: number | null; reason: string; created_at: string; acknowledged_at: string | null;
}
export interface DeadlineHistory {
  id: number; complaint_id: number; previous_deadline: string | null;
  new_deadline: string; changed_by: number; reason: string; created_at: string;
}
export type VerificationAction = 'CONFIRM' | 'REJECT' | 'REOPEN' | 'OVERRIDE_RESOLVE' | 'OVERRIDE_CLOSE';
export interface Verification {
  id: number; complaint_id: number; verified_by: number;
  verification_status: VerificationAction | string; verification_notes: string; created_at: string;
}
export interface RecurringGroup {
  id: number; location_id: number | null; category: string;
  equipment_identifier: string | null; incident_count: number;
  analysis_start: string; analysis_end: string;
  first_detected_at: string; last_detected_at: string; status: string;
  complaint_ids?: number[];
}
export interface MaintenanceRecommendation {
  id: number; recurring_issue_id: number; recommendation: string;
  recommendation_source: string; created_at: string;
  reviewed_by: number | null; reviewed_at: string | null; status: string;
}
