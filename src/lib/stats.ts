/**
 * Estatísticas e Retrospectiva: lógica pura e testada.
 *
 * "Assistiu" = sessão registrada (watch_sessions) ou, se não houver, o título estar
 * em "Já vi" ou ter nota. Assim quem nunca usa o "registrar sessão" também tem números.
 */
import { seasonList, totalEpisodes, watchedEpisodes } from './series'
import type { Title } from './tmdb'

export interface StatsItem { title_id: string; status: string; user_id: string | null; couple_id: string | null; updated_at: string }
export interface StatsRating { user_id: string; title_id: string; score: number | null; favorite: boolean; comment?: string | null; updated_at: string }
export interface StatsSession { user_id: string; title_id: string; together: boolean; watched_on: string }
export interface StatsProgress { title_id: string; user_id: string | null; couple_id: string | null; season: number; episode: number; updated_at: string }

export interface StatsInput {
  items: StatsItem[]
  ratings: StatsRating[]
  sessions: StatsSession[]
  progress: StatsProgress[]
  titles: Record<string, Title>
}

/** De quem são os números: uma pessoa (id) ou o casal. */
export type Subject = { kind: 'person'; id: string } | { kind: 'couple' }

export interface WatchEvent { titleId: string; date: string; together: boolean; rewatch: boolean }

const DEFAULT_EPISODE_MIN = 40

const yearOf = (d: string) => Number(d.slice(0, 4))
const monthOf = (d: string) => Number(d.slice(5, 7)) - 1

/** Linha do tempo do que foi assistido (uma entrada por sessão; reprises contam). */
export function watchEvents(input: StatsInput, who: Subject): WatchEvent[] {
  const events: WatchEvent[] = []
  const seen = new Set<string>()
  const push = (titleId: string, date: string, together: boolean) => {
    if (!input.titles[titleId]) return
    events.push({ titleId, date: date.slice(0, 10), together, rewatch: seen.has(titleId) })
    seen.add(titleId)
  }

  const sessions = [...input.sessions].sort((a, b) => a.watched_on.localeCompare(b.watched_on))
  if (who.kind === 'person') {
    for (const s of sessions) if (s.user_id === who.id) push(s.title_id, s.watched_on, s.together)
  } else {
    // juntos: sessões marcadas como "juntos" de qualquer um (sem duplicar o mesmo dia)
    const days = new Set<string>()
    for (const s of sessions) {
      if (!s.together) continue
      const k = `${s.title_id}@${s.watched_on}`
      if (days.has(k)) continue
      days.add(k)
      push(s.title_id, s.watched_on, true)
    }
  }

  const covered = new Set(events.map((e) => e.titleId))
  const fallback: { titleId: string; date: string }[] = []
  for (const i of input.items) {
    if (i.status !== 'ja_vi' || covered.has(i.title_id)) continue
    const mine = who.kind === 'person' ? i.user_id === who.id || !!i.couple_id : !!i.couple_id
    if (mine) {
      fallback.push({ titleId: i.title_id, date: i.updated_at })
      covered.add(i.title_id)
    }
  }
  if (who.kind === 'person') {
    for (const r of input.ratings) {
      if (r.user_id !== who.id || r.score == null || covered.has(r.title_id)) continue
      fallback.push({ titleId: r.title_id, date: r.updated_at })
      covered.add(r.title_id)
    }
  }
  for (const f of fallback) push(f.titleId, f.date, who.kind === 'couple')
  return events.sort((a, b) => a.date.localeCompare(b.date))
}

export function inYear(events: WatchEvent[], year: number | null) {
  return year == null ? events : events.filter((e) => yearOf(e.date) === year)
}

/** Episódios vistos de uma série por esse sujeito (progresso pessoal/do casal ou série concluída). */
function seriesEpisodes(input: StatsInput, t: Title, who: Subject): number {
  const seasons = seasonList(t.seasons)
  const prog = input.progress.find(
    (p) => p.title_id === t.id && (p.couple_id ? true : who.kind === 'person' && p.user_id === who.id),
  )
  if (prog) return watchedEpisodes({ season: prog.season, episode: prog.episode }, seasons)
  return t.number_of_episodes ?? totalEpisodes(seasons)
}

export interface Summary {
  titles: number
  movies: number
  series: number
  minutes: number
  rewatches: number
  together: number
  genres: { name: string; count: number }[]
  byMonth: number[]
}

export function summarize(input: StatsInput, events: WatchEvent[], who: Subject): Summary {
  const distinct = [...new Set(events.map((e) => e.titleId))]
  const genres = new Map<string, number>()
  let minutes = 0
  let movies = 0
  let series = 0
  for (const id of distinct) {
    const t = input.titles[id]
    if (t.media_type === 'movie') movies++
    else {
      series++
      minutes += seriesEpisodes(input, t, who) * (t.runtime || DEFAULT_EPISODE_MIN)
    }
    for (const g of t.genres) genres.set(g, (genres.get(g) ?? 0) + 1)
  }
  for (const e of events) {
    const t = input.titles[e.titleId]
    if (t.media_type === 'movie') minutes += t.runtime ?? 0
  }
  const byMonth = Array.from({ length: 12 }, () => 0)
  for (const e of events) byMonth[monthOf(e.date)]++
  return {
    titles: distinct.length,
    movies,
    series,
    minutes,
    rewatches: events.filter((e) => e.rewatch).length,
    together: events.filter((e) => e.together).length,
    genres: [...genres.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    byMonth,
  }
}

export interface RatingStats {
  count: number
  average: number | null
  /** média do TMDB (em estrelas, 0–5) nos mesmos títulos */
  tmdbAverage: number | null
  /** sua média menos a do TMDB: negativo = mais exigente que o público */
  delta: number | null
  favorites: number
  /** contagem por nota: índice 0 = 0,5 estrela … índice 9 = 5 estrelas */
  distribution: number[]
  top: { title: Title; score: number; favorite: boolean }[]
}

export function ratingStats(input: StatsInput, userId: string, year: number | null = null): RatingStats {
  const mine = input.ratings.filter((r) => r.user_id === userId && input.titles[r.title_id] && (year == null || yearOf(r.updated_at) === year))
  const scored = mine.filter((r) => r.score != null) as (StatsRating & { score: number })[]
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
  const average = avg(scored.map((r) => r.score))
  const tmdbVotes = scored.map((r) => input.titles[r.title_id].vote_average).filter((v): v is number => v != null && v > 0).map((v) => v / 2)
  const tmdbAverage = avg(tmdbVotes)
  const distribution = Array.from({ length: 10 }, () => 0)
  for (const r of scored) distribution[Math.round(r.score * 2) - 1]++
  const top = [...scored]
    .sort((a, b) => b.score - a.score || Number(b.favorite) - Number(a.favorite) || b.updated_at.localeCompare(a.updated_at))
    .slice(0, 10)
    .map((r) => ({ title: input.titles[r.title_id], score: r.score, favorite: r.favorite }))
  return {
    count: scored.length,
    average,
    tmdbAverage,
    delta: average != null && tmdbAverage != null ? average - tmdbAverage : null,
    favorites: mine.filter((r) => r.favorite).length,
    distribution,
    top,
  }
}

export interface Pair { title: Title; a: number; b: number; diff: number }

/** Títulos que os dois avaliaram, do mais concordado ao mais discordado. */
export function comparePair(input: StatsInput, a: string, b: string, year: number | null = null) {
  const byA = new Map(input.ratings.filter((r) => r.user_id === a && r.score != null).map((r) => [r.title_id, r]))
  const pairs: Pair[] = []
  for (const r of input.ratings) {
    if (r.user_id !== b || r.score == null) continue
    const o = byA.get(r.title_id)
    const t = input.titles[r.title_id]
    if (!o || !t) continue
    if (year != null && yearOf(o.updated_at) !== year && yearOf(r.updated_at) !== year) continue
    pairs.push({ title: t, a: o.score!, b: r.score, diff: Math.abs(o.score! - r.score) })
  }
  const agreed = pairs.filter((p) => p.diff <= 1).sort((x, y) => x.diff - y.diff || y.a + y.b - (x.a + x.b)).slice(0, 5)
  const disagreed = pairs.filter((p) => p.diff >= 1).sort((x, y) => y.diff - x.diff || x.title.title.localeCompare(y.title.title)).slice(0, 5)
  const sintonia = pairs.length ? Math.round((pairs.filter((p) => p.diff <= 0.5).length / pairs.length) * 100) : null
  return { pairs, agreed, disagreed, sintonia }
}

/** Quem é mais exigente? Precisa de pelo menos 3 notas de cada. */
export function pickiest(a: { id: string; stats: RatingStats }, b: { id: string; stats: RatingStats }, min = 3): { id: string; gap: number } | null {
  if (a.stats.count < min || b.stats.count < min || a.stats.average == null || b.stats.average == null) return null
  const gap = Math.abs(a.stats.average - b.stats.average)
  if (gap < 0.05) return null
  return { id: a.stats.average < b.stats.average ? a.id : b.id, gap }
}

export function formatHours(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = minutes / 60
  return h < 10 ? `${h.toFixed(1).replace('.', ',')} h` : `${Math.round(h).toLocaleString('pt-BR')} h`
}

export const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** Anos com alguma atividade (mais recente primeiro). */
export function activeYears(input: StatsInput): number[] {
  const ys = new Set<number>()
  for (const s of input.sessions) ys.add(yearOf(s.watched_on))
  for (const r of input.ratings) ys.add(yearOf(r.updated_at))
  for (const i of input.items) if (i.status === 'ja_vi') ys.add(yearOf(i.updated_at))
  return [...ys].filter((y) => y > 1900).sort((a, b) => b - a)
}

/** "Personalidade" de cinema a partir do gênero favorito (para a Retrospectiva). */
export function persona(topGenre: string | undefined): { label: string; emoji: string } {
  const map: Record<string, { label: string; emoji: string }> = {
    'Comédia': { label: 'Rei(nha) da risada', emoji: '😂' },
    'Drama': { label: 'Coração de manteiga', emoji: '🥹' },
    'Terror': { label: 'Sem medo do escuro', emoji: '👻' },
    'Thriller': { label: 'Viciado(a) em tensão', emoji: '😱' },
    'Ficção científica': { label: 'Explorador(a) de galáxias', emoji: '🚀' },
    'Romance': { label: 'Romântico(a) incurável', emoji: '💘' },
    'Animação': { label: 'Criança interior ativa', emoji: '🧸' },
    'Ação': { label: 'Adrenalina pura', emoji: '💥' },
    'Aventura': { label: 'Espírito aventureiro', emoji: '🗺️' },
    'Crime': { label: 'Detetive de sofá', emoji: '🕵️' },
    'Documentário': { label: 'Curioso(a) de carteirinha', emoji: '🧠' },
    'Fantasia': { label: 'Mora em outro mundo', emoji: '🐉' },
    'Mistério': { label: 'Detetive de sofá', emoji: '🔎' },
    'Família': { label: 'Sessão da tarde eterna', emoji: '🏡' },
    'Música': { label: 'Trilha sonora ambulante', emoji: '🎶' },
  }
  return (topGenre && map[topGenre]) || { label: 'Cinéfilo(a) eclético(a)', emoji: '🎬' }
}

export interface Wrapped {
  year: number
  summary: Summary
  ratings: RatingStats | null
  topMonth: { month: number; count: number } | null
  firstTitle: Title | null
  lastTitle: Title | null
  persona: { label: string; emoji: string }
  pair: ReturnType<typeof comparePair> | null
}

/** Retrospectiva do ano para uma pessoa ou para o casal. */
export function buildWrapped(input: StatsInput, who: Subject, year: number, people: [string, string | null]): Wrapped {
  const events = inYear(watchEvents(input, who), year)
  const summary = summarize(input, events, who)
  const max = Math.max(...summary.byMonth)
  const pairIds = people[1] ? ([people[0], people[1]] as const) : null
  return {
    year,
    summary,
    ratings: who.kind === 'person' ? ratingStats(input, who.id, year) : null,
    topMonth: max > 0 ? { month: summary.byMonth.indexOf(max), count: max } : null,
    firstTitle: events[0] ? input.titles[events[0].titleId] : null,
    lastTitle: events.length ? input.titles[events[events.length - 1].titleId] : null,
    persona: persona(summary.genres[0]?.name),
    pair: pairIds ? comparePair(input, pairIds[0], pairIds[1], year) : null,
  }
}
