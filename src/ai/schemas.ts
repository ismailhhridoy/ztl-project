import { z } from 'zod'
const short = z.string().max(200)
const list = z.array(short).max(12)
export const Category = z.enum(['passport', 'bank_statement', 'employment_letter', 'invitation_letter', 'travel_plan', 'marriage_certificate', 'marriage_translation', 'family_info', 'photo', 'property_record', 'income_tax'])
export const INPUT = {
  evidence: z.strictObject({ language: z.enum(['en', 'bn', 'mixed']), excerpts: z.array(z.string().max(300)).max(8), statuses: z.array(z.strictObject({ category: Category, status: z.enum(['verified', 'received', 'missing', 'waived']) })).max(30), conflicts: list }),
  interview: z.strictObject({ mode: z.enum(['questions', 'feedback']), purpose: z.enum(['family visit', 'tourism', 'business visit']), durations: z.array(z.number().int().min(0).max(400)).max(2), gaps: z.array(Category).max(10), response: z.string().max(1000) }),
  message: z.strictObject({ missing: z.array(Category).min(1).max(8), deadlines: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(3), tone: z.enum(['polite', 'urgent']) }),
}
const confidence = z.enum(['low', 'medium', 'high'])
export const OUTPUT = {
  evidence: z.object({ categories: list, gaps: list, conflicts: list, suggestedActions: list, confidence, why: z.string().max(500) }),
  interview: z.object({ questions: list, discrepancies: list, feedback: list, confidence, why: z.string().max(500) }),
  message: z.object({ english: z.string().min(1).max(900), bangla: z.string().min(1).max(900), reviewFlags: list, confidence, why: z.string().max(500) }),
}
const S = { type: 'STRING' }, A = { type: 'ARRAY', items: S }, CONF = { type: 'STRING', enum: ['low', 'medium', 'high'] }
const obj = (properties: Record<string, unknown>) => ({ type: 'OBJECT', properties, required: Object.keys(properties) })
export const GEMINI_SCHEMA = {
  evidence: obj({ categories: A, gaps: A, conflicts: A, suggestedActions: A, confidence: CONF, why: S }),
  interview: obj({ questions: A, discrepancies: A, feedback: A, confidence: CONF, why: S }),
  message: obj({ english: S, bangla: S, reviewFlags: A, confidence: CONF, why: S }),
}
