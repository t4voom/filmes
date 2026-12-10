import { describe, expect, it } from 'vitest'
import { buildPool, defaultDrawFilters, filterPool, matchesDraw, pick, reel, type DrawEntry, type DrawTitle } from './draw'
import { seeded, shuffle } from './random'

const T = (id: string, o: Partial<DrawTitle> = {}): DrawTitle => ({ id, title: id, media_type: 'movie', genre_ids: [], providers: [], runtime: 100, ...o })

const comedy = T('comedia', { genre_ids: [35], runtime: 88, providers: [8] })
const horror = T('terror', { genre_ids: [27, 53], runtime: 95, providers: [337] })
const drama = T('drama', { genre_ids: [18, 10749], runtime: 140, providers: [8] })
const series = T('serie', { media_type: 'tv', genre_ids: [9648, 18], runtime: 50, providers: [8] })
const longComedy = T('comedia-longa', { genre_ids: [35, 18], runtime: 150 })
const kidsHorror = T('terror-familia', { genre_ids: [27, 10751, 35], runtime: 90 })

const entries: DrawEntry[] = [
  { title: comedy, owner: 'couple', status: 'quero_ver' },
  { title: horror, owner: 'me', status: 'quero_ver' },
  { title: drama, owner: 'partner', status: 'quero_ver' },
  { title: series, owner: 'couple', status: 'assistindo' },
  { title: comedy, owner: 'me', status: 'quero_ver' }, // repetido em duas listas
  { title: longComedy, owner: 'couple', status: 'ja_vi' },
]

describe('pote do sorteio', () => {
  it('por fonte: minha, do casal ou tudo; só "Quero ver"; sem repetidos', () => {
    expect(buildPool(entries, 'mine').map((t) => t.id)).toEqual(['terror', 'comedia'])
    expect(buildPool(entries, 'couple').map((t) => t.id)).toEqual(['comedia'])
    expect(buildPool(entries, 'all').map((t) => t.id)).toEqual(['comedia', 'terror', 'drama'])
  })
})

describe('filtros rápidos', () => {
  const pool = [comedy, horror, drama, series, longComedy, kidsHorror]
  const ids = (f: Partial<typeof defaultDrawFilters>) => filterPool(pool, { ...defaultDrawFilters, ...f }).map((t) => t.id)

  it('filme ou série', () => {
    expect(ids({ type: 'tv' })).toEqual(['serie'])
  })
  it('tempo disponível (série usa a duração do episódio)', () => {
    expect(ids({ time: 90 })).toEqual(['comedia', 'serie', 'terror-familia'])
    expect(ids({ time: 120 })).toEqual(['comedia', 'terror', 'serie', 'terror-familia'])
  })
  it('humor mapeado para gêneros, com exclusões', () => {
    expect(ids({ mood: 'rir' })).toEqual(['comedia', 'comedia-longa']) // terror-familia tem terror => fora
    expect(ids({ mood: 'tensao' })).toEqual(['terror', 'serie'])
    expect(ids({ mood: 'chorar' })).toEqual(['drama', 'serie', 'comedia-longa'])
    expect(ids({ mood: 'leve' })).toEqual(['comedia', 'drama', 'comedia-longa'])
  })
  it('gênero e plataforma', () => {
    expect(ids({ genre: 18 })).toEqual(['drama', 'serie', 'comedia-longa'])
    expect(ids({ provider: 8 })).toEqual(['comedia', 'drama', 'serie'])
  })
  it('duração desconhecida não é descartada pelo tempo', () => {
    expect(matchesDraw(T('x', { runtime: null }), { ...defaultDrawFilters, time: 90 })).toBe(true)
  })
})

describe('sorteio', () => {
  const pool = [comedy, horror, drama, series]
  it('é determinístico com semente e sempre devolve algo do pote', () => {
    expect(pick(pool, seeded(1))).toEqual(pick(pool, seeded(1)))
    for (let s = 0; s < 50; s++) expect(pool).toContain(pick(pool, seeded(s)))
  })
  it('é razoavelmente uniforme', () => {
    const rng = seeded(42)
    const count: Record<string, number> = {}
    for (let i = 0; i < 4000; i++) {
      const t = pick(pool, rng)!
      count[t.id] = (count[t.id] ?? 0) + 1
    }
    for (const t of pool) expect(count[t.id]).toBeGreaterThan(850)
  })
  it('evita repetir o último quando dá', () => {
    for (let s = 0; s < 30; s++) expect(pick([comedy, horror], seeded(s), ['comedia'])?.id).toBe('terror')
    expect(pick([comedy], seeded(1), ['comedia'])?.id).toBe('comedia')
  })
  it('pote vazio', () => {
    expect(pick([], seeded(1))).toBeNull()
  })
  it('roleta termina no vencedor e não repete vizinhos', () => {
    const seq = reel(pool, drama, 25, seeded(7))
    expect(seq).toHaveLength(25)
    expect(seq[24].id).toBe('drama')
    expect(seq[23].id).not.toBe('drama')
    for (let i = 1; i < seq.length; i++) expect(seq[i].id).not.toBe(seq[i - 1].id)
    expect(reel([drama], drama).every((t) => t.id === 'drama')).toBe(true)
  })
  it('shuffle mantém os elementos', () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded(3)).sort()).toEqual([1, 2, 3, 4, 5])
  })
})
