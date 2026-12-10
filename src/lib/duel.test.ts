import { describe, expect, it } from 'vitest'
import { choose, startDuel } from './duel'

describe('modo duelo', () => {
  it('a escolhida enfrenta a próxima até sobrar uma', () => {
    let s = startDuel(['a', 'b', 'c', 'd'])
    expect([s.champion, s.challenger, s.round, s.totalRounds]).toEqual(['a', 'b', 1, 3])
    s = choose(s, 'b')
    expect([s.champion, s.challenger, s.round]).toEqual(['b', 'c', 2])
    s = choose(s, 'b')
    expect([s.champion, s.challenger]).toEqual(['b', 'd'])
    s = choose(s, 'd')
    expect(s.winner).toBe('d')
    expect(s.eliminated).toEqual(['a', 'c', 'b'])
  })
  it('ignora escolhas inválidas e depois do fim', () => {
    const s = startDuel(['a', 'b'])
    expect(choose(s, 'z')).toBe(s)
    const end = choose(s, 'a')
    expect(end.winner).toBe('a')
    expect(choose(end, 'b')).toBe(end)
  })
  it('casos de borda: 0, 1 e repetidos', () => {
    expect(startDuel([]).winner).toBeNull()
    expect(startDuel(['x']).winner).toBe('x')
    expect(startDuel(['x', 'x', 'y']).totalRounds).toBe(1)
  })
})
