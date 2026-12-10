/** Textos do feed de atividade (lógica pura, testada). */
export type ActivityType =
  | 'added' | 'moved' | 'started' | 'rated' | 'favorited' | 'watched'
  | 'season_finished' | 'series_finished' | 'match' | 'joined'

export interface ActivityLike {
  type: string
  actor_id: string | null
  data: Record<string, unknown> | null
}

export interface Described {
  emoji: string
  /** texto depois do nome da pessoa, ex.: "avaliou" */
  verb: string
  /** complemento depois do título, ex.: "na lista do casal" */
  suffix?: string
  score?: number
  comment?: string
}

const scopeText = (scope: unknown) => (scope === 'casal' ? 'na lista do casal' : scope === 'pessoal' ? 'na lista pessoal' : undefined)

export function describeActivity(a: ActivityLike): Described {
  const d = a.data ?? {}
  switch (a.type) {
    case 'added':
      return { emoji: '➕', verb: 'adicionou', suffix: scopeText(d.scope) }
    case 'moved':
      return { emoji: '↔️', verb: 'moveu', suffix: d.scope === 'casal' ? 'para a lista do casal' : 'para a lista pessoal' }
    case 'started':
      return { emoji: '▶️', verb: 'começou a ver' }
    case 'rated':
      return {
        emoji: '⭐',
        verb: 'avaliou',
        score: typeof d.score === 'number' ? d.score : Number(d.score) || undefined,
        comment: typeof d.comment === 'string' && d.comment.trim() ? d.comment.trim() : undefined,
      }
    case 'favorited':
      return { emoji: '❤️', verb: 'favoritou' }
    case 'watched':
      return {
        emoji: d.rewatch ? '🔁' : '🍿',
        verb: d.rewatch ? 'viu de novo' : 'assistiu',
        suffix: d.together ? 'juntinhos 💑' : undefined,
      }
    case 'season_finished':
      return { emoji: '🏁', verb: `terminou a temporada ${d.season ?? ''}`.trim() + ' de' }
    case 'series_finished':
      return { emoji: '🏆', verb: 'terminou a série' }
    case 'match':
      return { emoji: '💘', verb: 'Deu match em' }
    case 'joined':
      return { emoji: '🎉', verb: 'entrou no casal. Bem-vindo(a) ao Pipoca!' }
    default:
      return { emoji: '•', verb: 'mexeu em' }
  }
}

/** Agrupa itens já ordenados (mais novo primeiro) por rótulo de dia, mantendo a ordem. */
export function groupBy<T>(items: T[], label: (t: T) => string): { label: string; items: T[] }[] {
  const out: { label: string; items: T[] }[] = []
  for (const it of items) {
    const l = label(it)
    const last = out[out.length - 1]
    if (last && last.label === l) last.items.push(it)
    else out.push({ label: l, items: [it] })
  }
  return out
}

/** Há novidade do par desde a última visita ao feed? */
export function hasUnread(latestFromPartner: string | null | undefined, lastSeen: string | null | undefined): boolean {
  if (!latestFromPartner) return false
  if (!lastSeen) return true
  return new Date(latestFromPartner).getTime() > new Date(lastSeen).getTime()
}
