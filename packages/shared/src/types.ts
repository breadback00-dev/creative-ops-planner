// ─────────────────────────────────────────────────────────────────────────────
// CreativeOps — Shared TypeScript Interfaces
// Single source of truth for client + server.
// ─────────────────────────────────────────────────────────────────────────────

// ── Enums ────────────────────────────────────────────────────────────────────

export type OrgRole = 'owner' | 'admin' | 'member' | 'viewer';

export type ProjectStatus = 'draft' | 'active' | 'review' | 'complete' | 'archived';

export type DeliverableType =
  | 'brand_identity'
  | 'campaign'
  | 'website'
  | 'social_content'
  | 'video_production'
  | 'event'
  | 'pitch_deck'
  | 'other';

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

export type RiskStatus = 'open' | 'mitigated' | 'accepted' | 'closed';

// ── Database row types ────────────────────────────────────────────────────────

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: string;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  org_id: string | null;
  full_name: string | null;
  job_title: string | null;
  role: OrgRole | null;
  onboarded: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrgMembership {
  id: string;
  org_id: string;
  user_id: string;
  role: OrgRole;
  invited_by: string | null;
  accepted_at: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  org_id: string | null;
  owner_id: string;
  title: string;
  brief_text: string;
  deadline: string | null;
  budget: number | null;
  team_size: number | null;
  deliverable_type: DeliverableType | null;
  status: ProjectStatus;
  is_demo: boolean;
  brief_quality_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: string;
  project_id: string;
  version: number;
  is_current: boolean;
  summary: string | null;
  raw_ai_response: unknown;
  generated_at: string;
  generated_by: string | null;
}

export interface Phase {
  id: string;
  plan_id: string;
  project_id: string;
  name: string;
  description: string | null;
  order_index: number;
  duration_days: number | null;
  start_offset_days: number | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  phase_id: string;
  project_id: string;
  title: string;
  description: string | null;
  role: string | null;
  estimated_hours: number | null;
  status: TaskStatus;
  assignee_id: string | null;
  order_index: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  project_id: string;
  question_text: string;
  answer_text: string | null;
  answered_by: string | null;
  is_answered: boolean;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface Risk {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  severity: RiskSeverity;
  mitigation: string | null;
  status: RiskStatus;
  owner_id: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

// ── Composed / API response types ─────────────────────────────────────────────

export interface PhaseWithTasks extends Phase {
  tasks: Task[];
}

export interface FullPlan extends Plan {
  phases: PhaseWithTasks[];
  questions: Question[];
  risks: Risk[];
}

export interface ProjectWithPlan extends Project {
  current_plan: FullPlan | null;
  questions: Question[];
  risks: Risk[];
}

export interface OrgWithMembers extends Organization {
  members: (OrgMembership & { profile: Profile })[];
}

// ── AI response shape (what Anthropic returns, before DB persist) ──────────────

export interface AiTaskInput {
  title: string;
  description: string;
  role: string;
  estimated_hours: number;
  order_index: number;
}

export interface AiPhaseInput {
  name: string;
  description: string;
  order_index: number;
  duration_days: number;
  tasks: AiTaskInput[];
}

export interface AiQuestionInput {
  question_text: string;
  order_index: number;
}

export interface AiRiskInput {
  title: string;
  description: string;
  severity: RiskSeverity;
  mitigation: string;
  order_index: number;
}

export interface AiPlanResponse {
  summary: string;
  brief_quality_score: number;
  phases: AiPhaseInput[];
  questions: AiQuestionInput[];
  risks: AiRiskInput[];
}

// ── API request/response payloads ─────────────────────────────────────────────

export interface OnboardPayload {
  full_name: string;
  job_title: string;
}

export interface CreateProjectPayload {
  title: string;
  brief_text: string;
  deadline?: string;
  budget?: number;
  team_size?: number;
  deliverable_type?: DeliverableType;
}

export interface UpdateProjectPayload {
  title?: string;
  status?: ProjectStatus;
  brief_text?: string;
  deadline?: string;
  budget?: number;
  team_size?: number;
  deliverable_type?: DeliverableType;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  status?: TaskStatus;
  role?: string;
  estimated_hours?: number;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface ReorderTaskPayload {
  id: string;
  status: TaskStatus;
  order_index: number;
}

export interface UpdateQuestionPayload {
  is_answered: boolean;
  answer_text?: string;
}

export interface UpdateRiskPayload {
  title?: string;
  description?: string;
  severity?: RiskSeverity;
  mitigation?: string;
  status?: RiskStatus;
  owner_id?: string | null;
}

export interface CreateRiskPayload {
  title: string;
  description?: string;
  severity: RiskSeverity;
  mitigation?: string;
}

export interface CreateOrgPayload {
  name: string;
  slug: string;
}

export interface InviteMemberPayload {
  email: string;
  role?: OrgRole;
}

export interface UpdateMemberPayload {
  role: OrgRole;
}
