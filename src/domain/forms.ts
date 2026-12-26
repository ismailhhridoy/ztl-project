import type { Evidence } from './types'
const SRC = 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=425'
export const FIELDS: [string, string][] = [
  ['family_name', 'Family name'], ['given_name', 'Given name'], ['date_of_birth', 'Date of birth'], ['place_of_birth', 'Place of birth'], ['citizenship', 'Citizenship'], ['sex', 'Sex'], ['passport_expiry', 'Passport expiry'], ['occupation', 'Occupation'], ['employer', 'Employer'], ['employment_start', 'Employment start date'], ['purpose', 'Purpose of visit'], ['travel_days', 'Length of stay (days)'], ['funds_cad', 'Funds available (CAD)'], ['previous_refusal_details', 'Previous refusal details'],
]
/** Maps verified evidence only. Unknown fields stay empty. */
export function mapForm(evidence: Evidence[]) {
  const rows = FIELDS.map(([key, label]) => {
    const src = evidence.find((e) => e.status === 'verified' && e.source_fields[key])
    return { key, label, value: src?.source_fields[key] ?? '', source: src?.id ?? null, link: SRC }
  })
  return { rows, filled: rows.filter((r) => r.value).length, total: rows.length, missing: rows.filter((r) => !r.value).map((r) => r.label) }
}
