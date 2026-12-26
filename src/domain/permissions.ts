import type { Case, Role, User } from './types'
export type Action = 'intake.start' | 'deadline.confirm' | 'evidence.check' | 'evidence.verify' | 'fees.calculate' | 'interview.practice' | 'message.draft' | 'message.approve' | 'form.generate' | 'packet.approve' | 'case.close' | 'admin.manage' | 'ai.accept'
const ALLOW: Record<Role, Action[]> = {
  applicant: ['interview.practice', 'ai.accept'],
  coordinator: ['intake.start', 'evidence.check', 'evidence.verify', 'fees.calculate', 'interview.practice', 'message.draft', 'form.generate', 'ai.accept'],
  representative: ['intake.start', 'deadline.confirm', 'evidence.check', 'evidence.verify', 'fees.calculate', 'interview.practice', 'message.draft', 'message.approve', 'form.generate', 'packet.approve', 'case.close', 'ai.accept'],
  admin: ['admin.manage', 'message.approve', 'ai.accept'],
}
const NEEDS_AUTHORIZATION: Action[] = ['packet.approve', 'case.close', 'deadline.confirm']
export function ownsCase(u: User, c: Case, applicantAlias?: string) {
  if (u.role === 'admin') return true
  if (u.role === 'applicant') return c.title.replace(' Family', '') === (applicantAlias ?? u.alias)
  return c.owner_id === u.id || c.coordinator_id === u.id
}
export function can(u: User, action: Action, c?: Case): boolean {
  // Demo Admin is seeded with both admin and authorized-representative permissions.
  const roles: Role[] = u.role === 'admin' && u.authorized ? ['admin', 'representative'] : [u.role]
  if (!roles.some((r) => ALLOW[r].includes(action))) return false
  if (NEEDS_AUTHORIZATION.includes(action) && !u.authorized) return false
  return c ? ownsCase(u, c) : true
}
export const ROLE_TABLE = [
  ['Applicant', 'Own assigned requests and drafts', 'Own intake and practice answers', 'Own declarations only'],
  ['Coordinator', 'Assigned matters', 'Administrative fields, evidence and task drafts', 'Routine collection tasks'],
  ['Authorized representative', 'Assigned complete files', 'Evidence findings, forms and notices', 'Legal review, deadlines, messages, filing readiness and closure'],
  ['Admin', 'Users, settings, flagged items and audit', 'Roles, prompts and operational settings', 'Operational reviews only unless separately authorized'],
]
