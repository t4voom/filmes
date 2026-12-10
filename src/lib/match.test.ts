import { describe, expect, it } from 'vitest'
import { computeMatches, isComplete, isNewMatch, nextForUser, progressOf, type Vote } from './match'

const q = ['a', 'b', 'c', 'd']
const v = (user_id: string, title_id: string, liked: boolean): Vote => ({ user_id, title_id, liked })

describe('modo match', () => {
  const votes = [v('eu', 'a', true), v('eu', 'b', true), v('eu', 'c', false), v('par', 'a', true), v('par', 'b', false), v('par', 'c', true)]

  it('match só quando os dois curtem', () => {
    expect(computeMatches(q, votes, ['eu', 'par'])).toEqual(['a'])
    expect(computeMatches(q, [...votes, v('eu', 'd', true), v('par', 'd', true)], ['eu', 'par'])).toEqual(['a', 'd'])
  })

  it('cada um avança no seu ritmo', () => {
    expect(nextForUser(q, votes, 'eu')).toBe('d')
    expect(nextForUser(q, votes, 'novo')).toBe('a')
    expect(nextForUser(q, [...votes, v('eu', 'd', false)], 'eu')).toBeNull()
    expect(progressOf(q, votes, 'par')).toEqual({ done: 3, total: 4 })
  })

  it('sessão completa quando os dois votaram em tudo', () => {
    expect(isComplete(q, votes, ['eu', 'par'])).toBe(false)
    expect(isComplete(q, [...votes, v('eu', 'd', true), v('par', 'd', false)], ['eu', 'par'])).toBe(true)
  })

  it('detecta match no momento do voto', () => {
    expect(isNewMatch(v('eu', 'c', true), votes)).toBe(true)
    expect(isNewMatch(v('eu', 'b', true), votes.filter((x) => x.title_id !== 'b' || x.user_id === 'eu'))).toBe(false)
    expect(isNewMatch(v('eu', 'a', false), votes)).toBe(false)
  })
})
