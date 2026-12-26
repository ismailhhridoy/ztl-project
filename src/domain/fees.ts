export const PROCESSING = { per: 100, cap: 500 }
export const BIOMETRIC = { per: 85, cap: 170 }
export const RATE = { bdtPerCad: 90, dated: 'synthetic demo rate' }
export interface FeeGroup { applicants: number; chargeable: number; eligibleFamily: boolean }
export function fees(groups: FeeGroup[], rate = RATE.bdtPerCad) {
  let processing = 0, biometrics = 0
  const lines: string[] = []
  groups.forEach((g, i) => {
    const p = g.eligibleFamily ? Math.min(PROCESSING.per * g.applicants, PROCESSING.cap) : PROCESSING.per * g.applicants
    const b = g.eligibleFamily ? Math.min(BIOMETRIC.per * g.chargeable, BIOMETRIC.cap) : BIOMETRIC.per * g.chargeable
    processing += p; biometrics += b
    const n = groups.length > 1 ? `Group ${i + 1}: ` : ''
    lines.push(`${n}Processing: ${g.eligibleFamily ? `min(100 × ${g.applicants}, 500)` : `100 × ${g.applicants}`} = CAD ${p}`)
    lines.push(`${n}Biometrics: ${g.eligibleFamily ? `min(85 × ${g.chargeable}, 170)` : `85 × ${g.chargeable}`} = CAD ${b}`)
  })
  const total = processing + biometrics
  return { processing, biometrics, total, bdt: Math.round(total * rate), lines }
}
