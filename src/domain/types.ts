export type Role = 'applicant' | 'coordinator' | 'representative' | 'admin'
export type Lang = 'en' | 'bn'
export interface Base { id: string; created_at: string; updated_at: string; source: 'seed' | 'user' }
export interface User extends Base { alias: string; role: Role; language: Lang; authorized: boolean }
export interface Case extends Base { title: string; owner_id: string; coordinator_id: string; applicant_ids: string[]; stage: string; consent: boolean; route: string; flags: string[]; fee_snapshot: Record<string, unknown>; applying_together: boolean; family_eligible: boolean }
export interface Intake { purpose: string; travel_start?: string | null; travel_start_raw?: string; travel_days: number; invitation_days?: number; previous_refusal: boolean; invitation_mentions_refusal?: boolean }
export interface Applicant extends Base { case_id: string; alias: string; dob: string; relationship: string; intake: Intake; biometric_status: string; biometric_expiry?: string }
export interface Evidence extends Base { applicant_id: string; case_id: string; category: string; label: string; language: string; hash: string; version: number; status: string; required: boolean; source_fields: Record<string, string> }
export interface Task extends Base { case_id: string; type: string; title: string; assignee: string; due_at: string | null; received_at?: string; timezone: string; confirmed: boolean; status: string; supersedes: string | null }
export interface History { version: number; by: string; action: string; at: string }
export interface Artifact extends Base { case_id: string; type: string; content: Record<string, string>; version: number; citations: string[]; approval: string; flagged: boolean; history: History[] }
export interface Review extends Base { artifact_id: string; reviewer_id: string; decision: string; reason: string }
export interface Workflow extends Base { case_id: string; action: string; actor: string }
export interface AiMeta { agent: string; prompt_version: string; model: string | null; key_index: number | null; latency_ms: number; tokens: number; schema_ok: boolean; fallback: boolean; decision?: string }
export interface AuditEvent extends Base { actor: string; action: string; record_id: string; ai_meta: AiMeta | null; timestamp: string }
export interface DB { users: User[]; cases: Case[]; applicants: Applicant[]; evidence: Evidence[]; tasks: Task[]; artifacts: Artifact[]; reviews: Review[]; events: Workflow[]; audit_events: AuditEvent[] }
