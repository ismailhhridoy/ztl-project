// Shared by the server function and the browser: retrieval query, rule-based results, output checks.
import { guard } from '../domain/guardrail'
import { retrieve, type Record_ } from '../domain/retrieval'
import { OUTPUT } from './schemas'
import type { Agent } from './prompts'

export const DOC: Record<string, [string, string]> = {
  passport: ['passport', 'পাসপোর্ট'], bank_statement: ['bank statement', 'ব্যাংক স্টেটমেন্ট'], employment_letter: ['employment letter', 'চাকরির প্রত্যয়নপত্র'], invitation_letter: ['invitation letter', 'আমন্ত্রণপত্র'], travel_plan: ['travel plan', 'ভ্রমণ পরিকল্পনা'], marriage_certificate: ['marriage certificate', 'বিবাহ সনদ'], marriage_translation: ['marriage certificate translation', 'বিবাহ সনদের অনুবাদ'], family_info: ['family information form', 'পারিবারিক তথ্য ফর্ম'], photo: ['photo', 'ছবি'], property_record: ['property record', 'সম্পত্তির কাগজ'], income_tax: ['income tax return', 'আয়কর রিটার্ন'],
}
export const phrase = (c: string) => ({ en: `Please provide your ${DOC[c][0]}.`, bn: `অনুগ্রহ করে আপনার ${DOC[c][1]} দিন।` })
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
type Input = any

export function queryFor(agent: Agent, input: Input) {
  if (agent === 'evidence') return ['evidence', ...input.statuses.map((s: Input) => s.category.replaceAll('_', ' ')), ...input.conflicts, ...input.excerpts].join(' ')
  if (agent === 'interview') return `interview practice truthful ${input.durations.length > 1 ? 'duration inconsistency' : 'question'} ${input.purpose}`
  return `message bilingual request document approval ${input.missing.join(' ').replaceAll('_', ' ')}`
}
export const retrieveFor = (agent: Agent, input: Input): Record_[] => retrieve(queryFor(agent, input))

export function ruleResult(agent: Agent, input: Input) {
  if (agent === 'evidence') {
    const gaps = input.statuses.filter((s: Input) => s.status === 'missing').map((s: Input) => `${cap(DOC[s.category][0])} missing`)
    return { categories: [...new Set(input.statuses.map((s: Input) => s.category))] as string[], gaps, conflicts: input.conflicts as string[], suggestedActions: gaps.map((g: string) => `Request: ${g.replace(' missing', '')}`), confidence: 'medium' as const, why: 'Rule-based result from checklist statuses and recorded conflicts.' }
  }
  if (agent === 'interview') {
    const [a, b] = input.durations
    const differ = b !== undefined && a !== b
    const discrepancies = differ ? [`Travel duration mismatch: ${a} vs ${b} days`] : []
    if (input.mode === 'feedback') {
      const r = input.response.toLowerCase()
      const feedback = [
        ...(differ ? [r.includes(String(a)) && r.includes(String(b)) ? `Your answer mentions both ${a} and ${b} days. Check that the reason matches the invitation letter and travel plan.` : `Your answer does not address both durations (${a} and ${b} days). Explain the difference truthfully and point to the invitation letter.`] : []),
        ...input.gaps.map((g: string) => `Evidence gap: ${DOC[g][0]}. Say honestly if you do not have it yet.`),
        'Answer only with facts you can support with your documents.',
      ]
      return { questions: [] as string[], discrepancies, feedback, confidence: 'medium' as const, why: 'Rule-based check of the response against recorded durations and evidence gaps.' }
    }
    return {
      questions: [
        'What is the purpose of your visit to Canada?',
        differ ? `Your intake says ${a} days but the invitation letter says ${b} days. Can you truthfully explain the difference?` : 'How long do you plan to stay, and why that length?',
        'Who will you visit, and how do you know them?',
        'How will your travel and stay be paid for, and which documents show this?',
        'What commitments will bring you back to Bangladesh at the end of your visit?',
      ], discrepancies, feedback: [] as string[], confidence: 'medium' as const, why: 'Rule-based questions from the intake purpose and recorded discrepancies.',
    }
  }
  const lines = input.missing.map(phrase)
  const due = input.deadlines[0]
  return {
    english: ['Hello,', ...lines.map((l: Input) => l.en), ...(due ? [`We need it by ${due}.`] : []), 'Thank you.'].join('\n'),
    bangla: ['আসসালামু আলাইকুম / নমস্কার,', ...lines.map((l: Input) => l.bn), ...(due ? [`${due} তারিখের মধ্যে প্রয়োজন।`] : []), 'ধন্যবাদ।'].join('\n'),
    reviewFlags: ['Human approval required before release'], confidence: 'high' as const, why: 'Built from approved bilingual template phrases.',
  }
}

/** Schema + guardrail check of a model output. Returns an error string or the parsed value. */
export function checkOutput(agent: Agent, raw: unknown, input: Input, records: Record_[]): { error: string } | { value: Input } {
  const p = OUTPUT[agent].safeParse(raw)
  if (!p.success) return { error: 'schema: ' + p.error.issues.map((i) => i.path.join('.') + ' ' + i.message).join('; ') }
  const v = p.data as Input
  const bad = guard(v, JSON.stringify(input) + records.map((r) => r.body).join(' '))
  if (bad) return { error: 'guardrail: ' + bad }
  if (agent === 'interview' && input.mode === 'questions' && v.questions.length !== 5) return { error: 'exactly five questions are required' }
  const [a, b] = input.durations ?? []
  if (agent === 'interview' && input.mode === 'questions' && b !== undefined && a !== b && !v.questions.some((q: string) => q.includes(String(a)) && q.includes(String(b)) && q.includes('explain the difference'))) return { error: `one question must mention ${a} and ${b} days and ask the applicant to "explain the difference" truthfully` }
  if (agent === 'message' && input.missing.some((c: string) => !v.english.includes(phrase(c).en) || !v.bangla.includes(phrase(c).bn))) return { error: 'approved phrases must be copied word for word' }
  return { value: v }
}
