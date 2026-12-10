import { describe, expect, it } from 'vitest'
import { buildTmdbCall, cacheKey, normalizeList, parseRequest, pickProviders, pickTrailer, ProxyError, tmdbFetchArgs, toTitleRow, ttlFor } from './core'

describe('parseRequest', () => {
  it('aceita pedidos válidos', () => {
    expect(parseRequest({ action: 'search', query: '  duna ' })).toEqual({ action: 'search', query: 'duna', page: 1 })
    expect(parseRequest({ action: 'details', type: 'tv', id: 1396 })).toEqual({ action: 'details', type: 'tv', id: 1396 })
    expect(parseRequest({ action: 'ensure', ids: ['movie-1', 'movie-1', 'x', 'tv-2'] })).toEqual({ action: 'ensure', ids: ['movie-1', 'tv-2'] })
  })

  it('recusa pedidos inválidos', () => {
    expect(() => parseRequest(null)).toThrow(ProxyError)
    expect(() => parseRequest({ action: 'search', query: '' })).toThrow(/vazia/)
    expect(() => parseRequest({ action: 'details', type: 'person', id: 1 })).toThrow(/inválido/)
    expect(() => parseRequest({ action: 'details', type: 'movie', id: -3 })).toThrow()
    expect(() => parseRequest({ action: 'hack' })).toThrow(/desconhecida/)
  })
})

describe('chamada ao TMDB', () => {
  it('sempre em pt-BR, região BR', () => {
    const { path, params } = buildTmdbCall({ action: 'search', query: 'duna', page: 2 })
    expect(path).toBe('/search/multi')
    expect(params).toMatchObject({ language: 'pt-BR', region: 'BR', query: 'duna', page: '2' })
    const d = buildTmdbCall({ action: 'discover', type: 'movie', genres: [35, 18], providers: [8], maxRuntime: 90 })
    expect(d.params).toMatchObject({ watch_region: 'BR', with_genres: '35|18', with_watch_providers: '8', 'with_runtime.lte': '90' })
  })

  it('usa api_key (v3) ou Bearer (v4)', () => {
    const v3 = tmdbFetchArgs('/movie/1', { language: 'pt-BR' }, 'abc123')
    expect(v3.url).toContain('api_key=abc123')
    expect(v3.headers.authorization).toBeUndefined()
    const v4 = tmdbFetchArgs('/movie/1', {}, 'eyJhbGciOi.x.y')
    expect(v4.url).not.toContain('api_key')
    expect(v4.headers.authorization).toBe('Bearer eyJhbGciOi.x.y')
  })

  it('chave de cache independe da ordem dos parâmetros', () => {
    expect(cacheKey('/a', { b: '1', a: '2' })).toBe(cacheKey('/a', { a: '2', b: '1' }))
  })

  it('cache: em alta dura menos que detalhes', () => {
    expect(ttlFor({ action: 'trending' })).toBeLessThan(ttlFor({ action: 'details', type: 'movie', id: 1 }))
  })
})

describe('normalização', () => {
  it('lista: ignora pessoas e normaliza filmes/séries', () => {
    const out = normalizeList({
      page: 1,
      total_pages: 3,
      results: [
        { id: 1, media_type: 'movie', title: 'Duna', release_date: '2021-10-21', vote_average: 7.84, genre_ids: [878] },
        { id: 2, media_type: 'tv', name: 'Dark', first_air_date: '2017-12-01' },
        { id: 3, media_type: 'person', name: 'Fulano' },
      ],
    })
    expect(out.results.map((r) => r.id)).toEqual(['movie-1', 'tv-2'])
    expect(out.results[0]).toMatchObject({ title: 'Duna', release_year: 2021, vote_average: 7.8 })
  })

  it('trailer: prefere trailer oficial em português', () => {
    expect(
      pickTrailer([
        { site: 'YouTube', type: 'Teaser', key: 'teaser', iso_639_1: 'pt' },
        { site: 'YouTube', type: 'Trailer', key: 'en', iso_639_1: 'en', official: true },
        { site: 'YouTube', type: 'Trailer', key: 'pt', iso_639_1: 'pt', official: true },
        { site: 'Vimeo', type: 'Trailer', key: 'vimeo' },
      ]),
    ).toBe('pt')
    expect(pickTrailer([])).toBeNull()
  })

  it('onde assistir: usa só o Brasil', () => {
    const p = pickProviders({ results: { US: { flatrate: [{ provider_id: 1 }] }, BR: { link: 'x', flatrate: [{ provider_id: 8, provider_name: 'Netflix' }], rent: [{ provider_id: 2, provider_name: 'Apple TV' }] } } })
    expect(p.list.map((x) => [x.provider_id, x.kind])).toEqual([[8, 'flatrate'], [2, 'rent']])
  })

  it('série: temporadas sem "especiais" e duração média do episódio', () => {
    const row = toTitleRow(
      {
        id: 10,
        name: 'Série',
        genres: [{ id: 18, name: 'Drama' }],
        episode_run_time: [40, 50],
        first_air_date: '2020-01-01',
        number_of_seasons: 2,
        seasons: [
          { season_number: 0, episode_count: 3, name: 'Especiais' },
          { season_number: 1, episode_count: 8, name: 'Temporada 1' },
          { season_number: 2, episode_count: 10, name: 'Temporada 2' },
        ],
        'watch/providers': { results: { BR: { flatrate: [{ provider_id: 337, provider_name: 'Disney Plus' }] } } },
      },
      'tv',
    )
    expect(row).toMatchObject({ id: 'tv-10', runtime: 45, release_year: 2020, genres: ['Drama'], providers: [337] })
    expect(row.seasons).toHaveLength(2)
  })
})
