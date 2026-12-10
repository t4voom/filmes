import { describe, expect, it } from 'vitest'
import type { Title } from './tmdb'
import {
  activeYears, buildWrapped, comparePair, formatHours, inYear, persona, pickiest, ratingStats, summarize, watchEvents,
  type StatsInput,
} from './stats'

const A = 'ana'
const B = 'bia'
const C = 'casal'

const T = (id: string, o: Partial<Title> = {}): Title =>
  ({ id, title: id, media_type: id.startsWith('tv') ? 'tv' : 'movie', genres: [], genre_ids: [], runtime: 100, vote_average: 8, seasons: [], number_of_episodes: null, ...o }) as Title

const titles = Object.fromEntries(
  [
    T('movie-1', { genres: ['Comédia'], runtime: 90, vote_average: 7 }),
    T('movie-2', { genres: ['Drama', 'Romance'], runtime: 120, vote_average: 9 }),
    T('movie-3', { genres: ['Comédia'], runtime: 100, vote_average: 6 }),
    T('movie-4', { genres: ['Terror'], runtime: 95, vote_average: 5 }),
    T('tv-9', { genres: ['Drama'], runtime: 50, seasons: [{ season_number: 1, episode_count: 8 }, { season_number: 2, episode_count: 10 }], number_of_episodes: 18 }),
  ].map((t) => [t.id, t]),
)

const at = (d: string) => `${d}T12:00:00Z`

const input: StatsInput = {
  titles,
  items: [
    { title_id: 'movie-3', status: 'ja_vi', user_id: null, couple_id: C, updated_at: at('2026-03-10') },
    { title_id: 'movie-4', status: 'ja_vi', user_id: B, couple_id: null, updated_at: at('2025-11-02') },
    { title_id: 'movie-2', status: 'quero_ver', user_id: A, couple_id: null, updated_at: at('2026-01-01') },
  ],
  sessions: [
    { user_id: A, title_id: 'movie-1', together: true, watched_on: '2026-02-14' },
    { user_id: B, title_id: 'movie-1', together: true, watched_on: '2026-02-14' },
    { user_id: A, title_id: 'movie-1', together: false, watched_on: '2026-06-01' },
    { user_id: A, title_id: 'movie-2', together: false, watched_on: '2026-02-20' },
  ],
  progress: [{ title_id: 'tv-9', user_id: null, couple_id: C, season: 2, episode: 3, updated_at: at('2026-05-05') }],
  ratings: [
    { user_id: A, title_id: 'movie-1', score: 4, favorite: false, updated_at: at('2026-02-14') },
    { user_id: B, title_id: 'movie-1', score: 4.5, favorite: true, updated_at: at('2026-02-14') },
    { user_id: A, title_id: 'movie-2', score: 5, favorite: true, updated_at: at('2026-02-20') },
    { user_id: B, title_id: 'movie-2', score: 2, favorite: false, updated_at: at('2026-02-21') },
    { user_id: A, title_id: 'movie-3', score: 3, favorite: false, updated_at: at('2026-03-10') },
    { user_id: B, title_id: 'movie-3', score: 1.5, favorite: false, updated_at: at('2026-03-10') },
    { user_id: B, title_id: 'tv-9', score: 3, favorite: false, updated_at: at('2026-05-05') },
  ],
}

describe('watchEvents', () => {
  it('pessoa: sessões + Já vi (pessoal ou do casal) + notas sem sessão', () => {
    const ev = watchEvents(input, { kind: 'person', id: A })
    expect(ev.map((e) => e.titleId)).toEqual(['movie-1', 'movie-2', 'movie-3', 'movie-1'])
    expect(ev.at(-1)!.rewatch).toBe(true)
    const evB = watchEvents(input, { kind: 'person', id: B }).map((e) => e.titleId)
    expect(evB).toEqual(['movie-4', 'movie-1', 'movie-2', 'movie-3', 'tv-9'])
  })
  it('casal: só o que viram juntos (sem duplicar o mesmo dia) e Já vi do casal', () => {
    const ev = watchEvents(input, { kind: 'couple' })
    expect(ev.map((e) => e.titleId)).toEqual(['movie-1', 'movie-3'])
    expect(ev.every((e) => e.together)).toBe(true)
  })
  it('filtra por ano', () => {
    expect(inYear(watchEvents(input, { kind: 'person', id: B }), 2025).map((e) => e.titleId)).toEqual(['movie-4'])
  })
})

describe('summarize', () => {
  it('conta títulos, horas, gêneros e meses', () => {
    const who = { kind: 'person', id: A } as const
    const s = summarize(input, watchEvents(input, who), who)
    expect(s).toMatchObject({ titles: 3, movies: 3, series: 0, rewatches: 1, together: 1 })
    expect(s.minutes).toBe(90 * 2 + 120 + 100)
    expect(s.genres[0]).toEqual({ name: 'Comédia', count: 2 })
    expect(s.byMonth[1]).toBe(2) // fevereiro
    expect(s.byMonth.reduce((a, b) => a + b)).toBe(4)
  })
  it('séries contam episódios vistos × duração', () => {
    const who = { kind: 'person', id: B } as const
    const s = summarize(input, watchEvents(input, who), who)
    expect(s.series).toBe(1)
    // T1 (8) + 3 da T2 = 11 episódios de 50 min
    expect(s.minutes).toBe(95 + 90 + 120 + 100 + 11 * 50)
  })
})

describe('notas', () => {
  it('média, TMDB, distribuição e top', () => {
    const r = ratingStats(input, A)
    expect(r.count).toBe(3)
    expect(r.average).toBe(4)
    expect(r.tmdbAverage).toBeCloseTo((3.5 + 4.5 + 3) / 3)
    expect(r.delta).toBeCloseTo(4 - 11 / 3)
    expect(r.favorites).toBe(1)
    expect(r.distribution[9]).toBe(1)
    expect(r.top.map((t) => t.title.id)).toEqual(['movie-2', 'movie-1', 'movie-3'])
  })
  it('compara o casal: concordaram e discordaram', () => {
    const c = comparePair(input, A, B)
    expect(c.pairs).toHaveLength(3)
    expect(c.agreed.map((p) => p.title.id)).toEqual(['movie-1']) // só diferenças de até 1 estrela
    expect(c.disagreed.map((p) => p.title.id)).toEqual(['movie-2', 'movie-3'])
    expect(c.sintonia).toBe(33)
  })
  it('quem é mais exigente', () => {
    const a = { id: A, stats: ratingStats(input, A) }
    const b = { id: B, stats: ratingStats(input, B) }
    expect(pickiest(a, b)).toEqual({ id: B, gap: 4 - 2.75 })
    expect(pickiest(a, b, 10)).toBeNull()
  })
})

describe('retrospectiva', () => {
  it('monta o ano da pessoa e do casal', () => {
    const w = buildWrapped(input, { kind: 'person', id: A }, 2026, [A, B])
    expect(w.summary.titles).toBe(3)
    expect(w.topMonth).toEqual({ month: 1, count: 2 })
    expect(w.firstTitle?.id).toBe('movie-1')
    expect(w.persona.emoji).toBe('😂')
    expect(w.pair?.pairs.length).toBe(3)
    const c = buildWrapped(input, { kind: 'couple' }, 2026, [A, B])
    expect(c.ratings).toBeNull()
    expect(c.summary.titles).toBe(2)
  })
  it('ano vazio não quebra', () => {
    const w = buildWrapped(input, { kind: 'couple' }, 2019, [A, null])
    expect(w.summary.titles).toBe(0)
    expect(w.topMonth).toBeNull()
    expect(w.pair).toBeNull()
  })
  it('anos ativos e utilidades', () => {
    expect(activeYears(input)).toEqual([2026, 2025])
    expect(formatHours(45)).toBe('45 min')
    expect(formatHours(90)).toBe('1,5 h')
    expect(formatHours(6000)).toBe('100 h')
    expect(persona('Inexistente').label).toMatch(/eclético/)
  })
})
