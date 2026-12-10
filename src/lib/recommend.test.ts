import { expect, it } from 'vitest'
import { pickSeeds } from './recommend'

const r = (user_id: string, title_id: string, score: number | null, favorite = false, updated_at = '2026-01-01') => ({ user_id, title_id, score, favorite, updated_at })

it('prefere favoritos e notas altas dos dois; ignora notas baixas e outras pessoas', () => {
  const ratings = [
    r('a', 'x', 5, true), r('b', 'x', 4.5, true),
    r('a', 'y', 4.5), r('b', 'y', 4),
    r('a', 'z', 2), r('b', 'z', 2.5),
    r('a', 'w', null, true),
    r('c', 'k', 5, true),
  ]
  expect(pickSeeds(ratings, ['a', 'b'], 3)).toEqual(['x', 'y', 'w'])
  expect(pickSeeds(ratings, ['a', 'b'])).toHaveLength(2)
  expect(pickSeeds([], ['a'])).toEqual([])
})
