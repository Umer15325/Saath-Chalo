import type { DepartmentCode, EventCategory, ReportReason } from '@/lib/constants';

export type UserRole = 'student' | 'admin';
export type EventStatus = 'active' | 'removed';
export type JoinRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';
export type NotificationType =
  | 'request_received'
  | 'request_accepted'
  | 'request_rejected';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  department: DepartmentCode;
  batch_year: number;
  role: UserRole;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileContactRow {
  user_id: string;
  whatsapp_number: string;
  updated_at: string;
}

export interface EventRow {
  id: string;
  host_id: string;
  title: string;
  category: EventCategory;
  event_date: string;
  event_time: string;
  venue: string;
  description: string;
  max_group_size: number | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface JoinRequestRow {
  id: string;
  event_id: string;
  requester_id: string;
  note: string | null;
  status: JoinRequestStatus;
  created_at: string;
  updated_at: string;
}

export interface NotificationRow {
  id: string;
  recipient_id: string;
  actor_id: string;
  event_id: string;
  request_id: string | null;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

export interface BlockRow {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface ReportRow {
  id: string;
  reporter_id: string;
  target_type: 'event' | 'user';
  target_event_id: string | null;
  target_user_id: string | null;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Record<string, string>;
}

export const INITIAL_ACTION_STATE: ActionState = { status: 'idle' };
