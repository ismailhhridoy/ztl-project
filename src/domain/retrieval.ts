import kb from '../data/kb.json'
export interface Record_ { id: string; title: string; lang: string; tags: string[]; body: string }
export const KB = kb as Record_[]
/** Top 3 records by tag match (weight 3) and keyword match (weight 1). Empty when nothing matches. */
export function retrieve(query: string, limit = 3): Record_[] {
  const words = [...new Set(query.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 3))]
  return KB.map((r) => {
    const hay = (r.title + ' ' + r.body).toLowerCase()
    const score = words.reduce((s, w) => s + (r.tags.includes(w) ? 3 : hay.includes(w) ? 1 : 0), 0)
    return { r, score }
  }).filter((x) => x.score >= 3).sort((a, b) => b.score - a.score || a.r.id.localeCompare(b.r.id)).slice(0, limit).map((x) => x.r)
}
