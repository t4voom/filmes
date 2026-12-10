/** Escolhe os títulos-semente para "Porque vocês curtiram X" (lógica pura, testada). */
export interface SeedRating {
  user_id: string
  title_id: string
  score: number | null
  favorite: boolean
  updated_at: string
}

export function pickSeeds(ratings: SeedRating[], people: string[], max = 2): string[] {
  const byTitle = new Map<string, { sum: number; n: number; fav: number; who: Set<string>; last: string }>()
  for (const r of ratings) {
    if (!people.includes(r.user_id)) continue
    const e = byTitle.get(r.title_id) ?? { sum: 0, n: 0, fav: 0, who: new Set<string>(), last: '' }
    if (r.score != null) {
      e.sum += r.score
      e.n += 1
    }
    if (r.favorite) e.fav += 1
    e.who.add(r.user_id)
    if (r.updated_at > e.last) e.last = r.updated_at
    byTitle.set(r.title_id, e)
  }
  return [...byTitle.entries()]
    .map(([id, e]) => {
      const avg = e.n ? e.sum / e.n : 0
      // favoritos e notas altas dos dois pesam mais; mais recente desempata
      const score = avg + e.fav * 0.75 + (e.who.size > 1 && avg >= 4 ? 0.5 : 0)
      return { id, score, avg, fav: e.fav, last: e.last }
    })
    .filter((x) => x.avg >= 4 || x.fav > 0)
    .sort((a, b) => b.score - a.score || b.last.localeCompare(a.last))
    .slice(0, max)
    .map((x) => x.id)
}
