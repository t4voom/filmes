import { describe, expect, it } from 'vitest'
import { describeActivity, groupBy, hasUnread } from './activity'

const act = (type: string, data: Record<string, unknown> = {}) => ({ type, actor_id: 'u', data })

describe('describeActivity', () => {
  it('textos básicos', () => {
    expect(describeActivity(act('added', { scope: 'casal' }))).toMatchObject({ verb: 'adicionou', suffix: 'na lista do casal' })
    expect(describeActivity(act('moved', { scope: 'pessoal' })).suffix).toBe('para a lista pessoal')
    expect(describeActivity(act('started')).verb).toBe('começou a ver')
    expect(describeActivity(act('series_finished')).emoji).toBe('🏆')
  })
  it('nota e comentário', () => {
    const d = describeActivity(act('rated', { score: 4.5, comment: '  lindo ' }))
    expect(d.score).toBe(4.5)
    expect(d.comment).toBe('lindo')
    expect(describeActivity(act('rated', { score: 3, comment: '' })).comment).toBeUndefined()
  })
  it('assistiu junto e reprise', () => {
    expect(describeActivity(act('watched', { together: true })).suffix).toMatch(/juntinhos/)
    expect(describeActivity(act('watched', { rewatch: true })).verb).toBe('viu de novo')
  })
  it('temporada', () => {
    expect(describeActivity(act('season_finished', { season: 2 })).verb).toBe('terminou a temporada 2 de')
  })
  it('tipo desconhecido não quebra', () => {
    expect(describeActivity({ type: 'xyz', actor_id: null, data: null }).verb).toBeTruthy()
  })
})

describe('groupBy', () => {
  it('agrupa mantendo a ordem', () => {
    const g = groupBy([1, 2, 12, 13, 3], (n) => (n > 10 ? 'b' : 'a'))
    expect(g.map((x) => x.label)).toEqual(['a', 'b', 'a'])
    expect(g[0].items).toEqual([1, 2])
  })
})

describe('hasUnread', () => {
  it('compara datas', () => {
    expect(hasUnread(null, null)).toBe(false)
    expect(hasUnread('2026-12-10T10:00:00Z', null)).toBe(true)
    expect(hasUnread('2026-12-10T10:00:00Z', '2026-12-10T11:00:00Z')).toBe(false)
    expect(hasUnread('2026-12-10T12:00:00Z', '2026-12-10T11:00:00Z')).toBe(true)
  })
})
