export type IssueCategory = 'road_damage' | 'waste_sanitation' | 'streetlight';

export type TicketStatus =
  | 'received'
  | 'under_review'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'needs_more_information'
  | 'unable_to_proceed';

export type PriorityLevel = 'standard' | 'elevated' | 'urgent_safety';

export type TriageConfidence = 'high_match' | 'review_suggested' | 'uncertain';

export type DemoDepartmentId =
  | 'sanitation_demo'
  | 'roads_demo'
  | 'lighting_demo';

export interface TriageSuggestion {
  category_suggestion: IssueCategory;
  summary_suggestion: string;
  translation_suggestion?: string;
  missing_information: string[];
  priority_suggestion: PriorityLevel;
  priority_rationale: string;
  duplicate_candidate_ids: string[];
  language_detected: 'en' | 'hi' | 'hinglish' | 'mixed';
  confidence: TriageConfidence;
  provider: string;
  fallback_used: boolean;
  created_at: string;
}

export interface PossibleDuplicate {
  candidate_id: string;
  candidate_code: string;
  candidate_summary: string;
  candidate_locality: string;
  candidate_status: TicketStatus;
  similarity_score: number;
  decision_state: 'pending' | 'linked' | 'dismissed';
  reviewer_id?: string;
  reviewed_at?: string;
}

export interface StatusEvent {
  id: string;
  previous_state: TicketStatus | null;
  next_state: TicketStatus;
  actor_id: string;
  actor_role: 'resident' | 'operator' | 'system';
  resident_message: string;
  internal_reason?: string;
  timestamp: string;
}

export interface InternalNote {
  id: string;
  author_id: string;
  author_name: string;
  text: string;
  created_at: string;
}

export interface ReportLocation {
  locality_id: string;
  locality_name: string;
  landmark?: string;
  /** Exact coordinates are restricted to authorized operators; never exposed publicly. */
  exact_lat?: number;
  exact_lng?: number;
  /** Rounded coarse coordinates for aggregate/public display only. */
  coarse_lat: number;
  coarse_lng: number;
  geolocation_used: boolean;
}

export interface ReportAttachment {
  id: string;
  mime_type: 'image/jpeg' | 'image/png' | 'image/webp';
  size_bytes: number;
  /** Stored as sanitized data URL in prototype; never exposed on public tracker. */
  data_url: string;
  uploaded_at: string;
}

export interface ReportRecord {
  id: string;
  tracking_code: string;
  tracking_code_hash: string;
  category: IssueCategory;
  description: string;
  preferred_language: 'en' | 'hi';
  location: ReportLocation;
  attachment?: ReportAttachment;
  triage_suggestion?: TriageSuggestion;
  ai_skipped_by_user: boolean;
  possible_duplicates: PossibleDuplicate[];
  status: TicketStatus;
  assigned_department?: DemoDepartmentId;
  priority: PriorityLevel;
  status_events: StatusEvent[];
  internal_notes: InternalNote[];
  resolution_note?: string;
  /** Masked phone stored privately only when resident opts in for SMS confirmation; never exposed publicly. */
  reporter_phone_masked?: string;
  consent_version: string;
  is_seeded_demo: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Strictly allowlisted public tracking projection.
 * Never includes internal_notes, exact coordinates, reporter contact, or raw uploaded files.
 */
export interface PublicTrackingProjection {
  tracking_code: string;
  category: IssueCategory;
  description: string;
  coarse_locality: string;
  landmark?: string;
  status: TicketStatus;
  assigned_department_label?: string;
  priority_label: string;
  ai_summary_suggestion?: string;
  status_timeline: Array<{
    id: string;
    previous_state: TicketStatus | null;
    next_state: TicketStatus;
    resident_message: string;
    timestamp: string;
  }>;
  resolution_note?: string;
  created_at: string;
  updated_at: string;
  is_demo_record: boolean;
}

export type StaffRole = 'admin' | 'municipal_head' | 'field_operator' | 'inspector';

export interface OperatorAccount {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  assigned_locality_id: string; // 'all' or specific locality id
  password_hash: string;
  active: boolean;
  created_by: string;
  created_at: string;
}

export interface AuditEvent {
  id: string;
  action: string;
  actor_id: string;
  actor_role: 'operator' | 'system' | 'public';
  target_id?: string;
  outcome: 'success' | 'failure' | 'blocked';
  timestamp: string;
}

export interface OverviewMetrics {
  total_reports: number;
  by_category: Record<IssueCategory, number>;
  by_status: Record<TicketStatus, number>;
  by_locality: Array<{
    locality_id: string;
    locality_name: string;
    coarse_lat: number;
    coarse_lng: number;
    count: number;
    open_count: number;
    resolved_count: number;
  }>;
  recent_trend: Array<{
    label: string;
    count: number;
  }>;
  is_sample_demo_data: true;
  generated_at: string;
}
