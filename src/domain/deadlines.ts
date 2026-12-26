const DAY = 86400000
export const REMINDERS = [14, 7, 3, 1]
export function todayIn(timezone: string, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
/** True only for real calendar dates in YYYY-MM-DD form. */
export function isDate(s: string | null | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(s + 'T00:00:00Z')
  return !isNaN(+d) && d.toISOString().slice(0, 10) === s
}
export const addDays = (s: string, n: number) => new Date(Date.parse(s + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10)
export const daysRemaining = (due: string, today: string) => Math.round((Date.parse(due + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / DAY)
export const priority = (days: number) => (days < 0 ? 'Overdue' : days <= 7 ? 'High priority' : days <= 14 ? 'Medium priority' : 'Normal')
export function reminders(due: string, today: string) {
  return REMINDERS.map((n) => {
    const date = addDays(due, -n)
    const state = date < today ? 'Elapsed' : date === today ? 'Due today' : 'Scheduled'
    return { daysBefore: n, date, state }
  })
}
/** Unconfirmed estimate when no BIL deadline is recorded. */
export const estimateBil = (receipt: string) => addDays(receipt, 30)
export const isWeekend = (s: string) => [0, 6].includes(new Date(s + 'T00:00:00Z').getUTCDay())
export function ageOn(dob: string, on: string) {
  let a = +on.slice(0, 4) - +dob.slice(0, 4)
  if (on.slice(5) < dob.slice(5)) a--
  return a
}
export const biometricsAgeRequired = (age: number) => age >= 14 && age <= 79
