/** Sorteio "O que a gente assiste hoje?" (lógica pura, testada). */
import { shuffle, type Rng } from './random'

export type DrawSource = 'mine' | 'couple' | 'all'
export type Mood = 'rir' | 'tensao' | 'chorar' | 'leve'
export type TimeLimit = 'any' | 90 | 120

export interface DrawTitle {
  id: string
  title: string
  media_type: 'movie' | 'tv'
  genre_ids: number[]
  providers: number[]
  runtime: number | null
}

export interface DrawEntry<T extends DrawTitle = DrawTitle> {
  title: T
  owner: 'me' | 'couple' | 'partner'
  status: 'quero_ver' | 'assistindo' | 'ja_vi'
}

export interface DrawFilters {
  source: DrawSource
  type: 'all' | 'movie' | 'tv'
  time: TimeLimit
  genre: number | null
  mood: Mood | null
  provider: number | null
}

export const defaultDrawFilters: DrawFilters = { source: 'couple', type: 'all', time: 'any', genre: null, mood: null, provider: null }

/** Humor → gêneros do TMDB (filmes e séries). */
export const MOODS: Record<Mood, { label: string; emoji: string; include: number[]; exclude: number[] }> = {
  rir: { label: 'Quero rir', emoji: '😂', include: [35], exclude: [27] },
  tensao: { label: 'Quero tensão', emoji: '😱', include: [53, 27, 9648, 80, 28, 10759, 10768], exclude: [10751, 16] },
  chorar: { label: 'Quero chorar', emoji: '😭', include: [18, 10749], exclude: [27] },
  leve: { label: 'Algo leve', emoji: '🌿', include: [35, 16, 10751, 10749, 10402, 14, 12], exclude: [27, 53, 80, 10752] },
}

/** Monta o "pote" do sorteio a partir das listas: só o que está em "Quero ver", sem repetidos. */
export function buildPool<T extends DrawTitle>(entries: DrawEntry<T>[], source: DrawSource): T[] {
  const owners: DrawEntry['owner'][] = source === 'mine' ? ['me'] : source === 'couple' ? ['couple'] : ['me', 'couple', 'partner']
  const seen = new Set<string>()
  const out: T[] = []
  for (const e of entries) {
    if (e.status !== 'quero_ver' || !owners.includes(e.owner) || seen.has(e.title.id)) continue
    seen.add(e.title.id)
    out.push(e.title)
  }
  return out
}

export function matchesDraw(t: DrawTitle, f: DrawFilters): boolean {
  if (f.type !== 'all' && t.media_type !== f.type) return false
  // tempo: filme inteiro; série: duração do episódio
  if (f.time !== 'any' && t.runtime != null && t.runtime > f.time) return false
  if (f.genre && !t.genre_ids.includes(f.genre)) return false
  if (f.mood) {
    const m = MOODS[f.mood]
    if (!t.genre_ids.some((g) => m.include.includes(g))) return false
    if (t.genre_ids.some((g) => m.exclude.includes(g))) return false
  }
  if (f.provider && !t.providers.includes(f.provider)) return false
  return true
}

export function filterPool<T extends DrawTitle>(pool: T[], f: DrawFilters): T[] {
  return pool.filter((t) => matchesDraw(t, f))
}

/** Sorteia um título; evita repetir os últimos sorteados quando há alternativa. */
export function pick<T extends DrawTitle>(pool: T[], rng: Rng = Math.random, avoid: string[] = []): T | null {
  if (!pool.length) return null
  const fresh = pool.filter((t) => !avoid.includes(t.id))
  const from = fresh.length ? fresh : pool
  return from[Math.floor(rng() * from.length)]
}

/** Sequência da roleta: vários pôsteres aleatórios terminando no vencedor. */
export function reel<T extends DrawTitle>(pool: T[], winner: T, length = 28, rng: Rng = Math.random): T[] {
  if (pool.length <= 1) return Array.from({ length: Math.max(1, Math.min(length, 6)) }, () => winner)
  const out: T[] = []
  let bag: T[] = []
  while (out.length < length - 1) {
    if (!bag.length) bag = shuffle(pool, rng)
    const next = bag.pop()!
    if (out[out.length - 1]?.id === next.id) continue
    out.push(next)
  }
  if (out[out.length - 1].id === winner.id) out[out.length - 1] = pool.find((t) => t.id !== winner.id)!
  out.push(winner)
  return out
}
