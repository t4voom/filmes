/** Notas do casal (lógica pura, testada). Notas vão de 0,5 a 5. */

export function coupleAverage(a: number | null | undefined, b: number | null | undefined): number | null {
  const xs = [a, b].filter((x): x is number => typeof x === 'number')
  if (!xs.length) return null
  return Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 100) / 100
}

export type Agreement = { level: 'sintonia' | 'parecido' | 'diferente' | 'discordaram'; diff: number; message: string }

/** Classifica a diferença entre as notas dos dois. */
export function agreement(a: number | null | undefined, b: number | null | undefined): Agreement | null {
  if (a == null || b == null) return null
  const diff = Math.abs(a - b)
  if (diff === 0) return { level: 'sintonia', diff, message: 'Sintonia total nesse 💞' }
  if (diff <= 1) return { level: 'parecido', diff, message: 'Quase a mesma opinião 🤝' }
  if (diff < 2) return { level: 'diferente', diff, message: 'Opiniões um pouco diferentes 🤔' }
  return { level: 'discordaram', diff, message: 'Vocês discordaram feio nesse 😅' }
}

/** Nota do TMDB (0-10) na escala de estrelas (0-5). */
export function tmdbToStars(vote: number | null | undefined) {
  return vote ? Math.round((vote / 2) * 10) / 10 : null
}

export function clampScore(x: number) {
  return Math.min(5, Math.max(0.5, Math.round(x * 2) / 2))
}

export function formatScore(x: number | null | undefined) {
  if (x == null) return '—'
  return x.toLocaleString('pt-BR', { minimumFractionDigits: x % 1 ? 1 : 0, maximumFractionDigits: 1 })
}
