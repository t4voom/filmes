import { describe, expect, it } from 'vitest'
import { activeFilterCount, applyFilters, emptyFilters, formatRuntime, matchesFilters, normalize, sortTitles, type FilterableTitle } from './filters'

const T = (id: string, title: string, o: Partial<FilterableTitle> = {}): FilterableTitle => ({
  id, title, media_type: 'movie', genre_ids: [], providers: [], release_year: 2020, runtime: 120, vote_average: 7, ...o,
})

const list = [
  T('a', 'Ação Total', { genre_ids: [28], providers: [8], release_year: 2010, runtime: 95, vote_average: 6.1 }),
  T('b', 'Comédia Leve', { genre_ids: [35], providers: [337], release_year: 2022, runtime: 88, vote_average: 7.4 }),
  T('c', 'Série Sombria', { media_type: 'tv', genre_ids: [18, 9648], providers: [8], release_year: 2017, runtime: 55, vote_average: 8.6 }),
  T('d', 'Épico Longo', { genre_ids: [12, 18], providers: [], release_year: 1999, runtime: 190, vote_average: 8.1 }),
  T('e', 'Sem Dados', { genre_ids: [], release_year: null, runtime: null, vote_average: null }),
]

describe('filtros', () => {
  it('sem filtros passa tudo', () => {
    expect(list.filter((t) => matchesFilters(t, emptyFilters))).toHaveLength(5)
  })

  it('busca ignora acentos e maiúsculas', () => {
    expect(normalize('ÉPICO')).toBe('epico')
    expect(applyFilters(list, { ...emptyFilters, query: 'acao' }, 'title').map((t) => t.id)).toEqual(['a'])
  })

  it('filtra por tipo, gênero (qualquer) e plataforma (qualquer)', () => {
    expect(applyFilters(list, { ...emptyFilters, type: 'tv' }, 'title').map((t) => t.id)).toEqual(['c'])
    expect(applyFilters(list, { ...emptyFilters, genres: [18, 35] }, 'title').map((t) => t.id).sort()).toEqual(['b', 'c', 'd'])
    expect(applyFilters(list, { ...emptyFilters, providers: [8] }, 'title').map((t) => t.id).sort()).toEqual(['a', 'c'])
  })

  it('filtra por ano, duração e nota', () => {
    expect(applyFilters(list, { ...emptyFilters, yearMin: 2015 }, 'title').map((t) => t.id).sort()).toEqual(['b', 'c'])
    expect(applyFilters(list, { ...emptyFilters, yearMax: 2000 }, 'title').map((t) => t.id)).toEqual(['d'])
    // duração desconhecida não entra quando há limite de tempo
    expect(applyFilters(list, { ...emptyFilters, maxRuntime: 90 }, 'title').map((t) => t.id).sort()).toEqual(['b', 'c'])
    expect(applyFilters(list, { ...emptyFilters, minVote: 8 }, 'title').map((t) => t.id).sort()).toEqual(['c', 'd'])
  })

  it('combina filtros', () => {
    const f = { ...emptyFilters, providers: [8], minVote: 7 }
    expect(applyFilters(list, f, 'title').map((t) => t.id)).toEqual(['c'])
    expect(activeFilterCount(f)).toBe(2)
    expect(activeFilterCount({ ...emptyFilters, yearMin: 1, yearMax: 2 })).toBe(1)
  })
})

describe('ordenação', () => {
  it('por título em pt-BR', () => {
    expect(sortTitles(list, 'title').map((t) => t.id)).toEqual(['a', 'b', 'd', 'e', 'c'])
  })
  it('por nota e ano (desconhecidos no fim)', () => {
    expect(sortTitles(list, 'vote').map((t) => t.id)).toEqual(['c', 'd', 'b', 'a', 'e'])
    expect(sortTitles(list, 'year')[4].id).toBe('e')
  })
  it('mais curtos primeiro', () => {
    expect(sortTitles(list, 'runtime').map((t) => t.id)).toEqual(['c', 'b', 'a', 'd', 'e'])
  })
  it('por data adicionada e minha nota', () => {
    const added: Record<string, string> = { a: '2024-01-01', b: '2024-03-01', c: '2023-01-01', d: '2024-02-01', e: '2020-01-01' }
    expect(sortTitles(list, 'added', { addedAt: (id) => added[id] }).map((t) => t.id)).toEqual(['b', 'd', 'a', 'c', 'e'])
    const mine: Record<string, number> = { a: 3, c: 5 }
    expect(sortTitles(list, 'my_rating', { myRating: (id) => mine[id] }).slice(0, 2).map((t) => t.id)).toEqual(['c', 'a'])
  })
})

it('formata duração', () => {
  expect(formatRuntime(166)).toBe('2h 46min')
  expect(formatRuntime(120)).toBe('2h')
  expect(formatRuntime(45)).toBe('45min')
  expect(formatRuntime(null)).toBeNull()
})
