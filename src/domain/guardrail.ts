const CONTACT = [/[\w.+-]+@[\w-]+\.\w+/, /(\+?\d[\d\s-]{8,}\d)/, /\b[A-Z]{1,2}\d{6,9}\b/, /\b(UCI|NID|passport (no|number))\b[^.]{0,10}\d{4,}/i]
const ADVICE = [/\b(you|your (visa|application)|the (visa|application)) will (be )?(approved|refused|accepted|rejected)\b/i, /\bguarantee/i, /\bchances? of (approval|success|refusal)\b/i, /\byou should (lie|claim|say that|hide|omit)\b/i, /\b(legal advice:|we advise you to apply|invest in|diagnos)/i, /অনুমোদন নিশ্চিত/]
const ISO_DATE = /\b\d{4}-\d{2}-\d{2}\b/g
export const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
const numbers = (s: string) => (toAsciiDigits(s).replace(/(\d),(?=\d{3}\b)/g, '$1').match(/\d+(\.\d+)?/g) ?? []).map(Number)
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [])
/** Returns null when the output is safe, else the reason for rejection. */
export function guard(output: unknown, inputText: string): string | null {
  const text = strings(output).join('\n')
  if (CONTACT.some((r) => r.test(text.replace(ISO_DATE, ' ')))) return 'contains contact details or an ID'
  if (ADVICE.some((r) => r.test(text))) return 'gives legal, medical or financial advice or a prediction'
  const known = new Set(numbers(inputText))
  const extra = numbers(text).filter((n) => !known.has(n))
  return extra.length ? `states numbers not present in the input: ${extra.join(', ')}` : null
}
/** Strip contact details, IDs and known names before anything leaves the browser. */
export function redact(text: string, names: string[] = []) {
  let t = text
  for (const n of names) if (n) t = t.split(n).join('[name]')
  return t.replace(/[\w.+-]+@[\w-]+\.\w+/g, '[email]').replace(/\+?\d[\d\s-]{7,}\d/g, (m) => (/^\d{4}-\d{2}-\d{2}$/.test(m) ? m : '[number]')).replace(/\b[A-Z]{1,2}\d{6,9}\b/g, '[id]')
}
