import { describe, expect, it } from 'vitest'
import { agreement, clampScore, coupleAverage, formatScore, tmdbToStars } from './ratings'

describe('notas do casal', () => {
  it('média do casal', () => {
    expect(coupleAverage(4.5, 3)).toBe(3.75)
    expect(coupleAverage(4, null)).toBe(4)
    expect(coupleAverage(null, undefined)).toBeNull()
  })
  it('detecta discordância forte (2 estrelas ou mais)', () => {
    expect(agreement(5, 2)?.level).toBe('discordaram')
    expect(agreement(5, 2)?.message).toMatch(/discordaram feio/)
    expect(agreement(4, 2.5)?.level).toBe('diferente')
    expect(agreement(4, 3)?.level).toBe('parecido')
    expect(agreement(4, 4)?.level).toBe('sintonia')
    expect(agreement(4, null)).toBeNull()
  })
  it('converte e arredonda notas', () => {
    expect(tmdbToStars(8.2)).toBe(4.1)
    expect(clampScore(4.3)).toBe(4.5)
    expect(clampScore(0)).toBe(0.5)
    expect(clampScore(9)).toBe(5)
    expect(formatScore(4.5)).toBe('4,5')
    expect(formatScore(4)).toBe('4')
  })
})
