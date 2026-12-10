import { describe, expect, it } from 'vitest'
import { dayLabel, relativeTime } from './time'

const now = new Date(2026, 11, 10, 20, 0, 0)
const ago = (ms: number) => new Date(now.getTime() - ms)
const MIN = 60_000
const H = 60 * MIN
const D = 24 * H

describe('relativeTime', () => {
  it('formata intervalos curtos', () => {
    expect(relativeTime(ago(10_000), now)).toBe('agora')
    expect(relativeTime(ago(5 * MIN), now)).toBe('há 5 min')
    expect(relativeTime(ago(2 * H), now)).toBe('há 2h')
  })
  it('ontem, dias e semanas', () => {
    expect(relativeTime(ago(22 * H), now)).toBe('há 22h')
    expect(relativeTime(ago(D + H), now)).toBe('ontem')
    expect(relativeTime(ago(3 * D), now)).toBe('há 3 dias')
    expect(relativeTime(ago(8 * D), now)).toBe('há 1 semana')
    expect(relativeTime(ago(20 * D), now)).toBe('há 2 semanas')
  })
  it('datas antigas viram data curta', () => {
    expect(relativeTime(new Date(2026, 2, 12), now)).toMatch(/12/)
    expect(relativeTime(new Date(2024, 2, 12), now)).toMatch(/2024/)
  })
})

describe('dayLabel', () => {
  it('hoje, ontem e dia da semana', () => {
    expect(dayLabel(ago(H), now)).toBe('Hoje')
    expect(dayLabel(ago(D), now)).toBe('Ontem')
    expect(dayLabel(ago(3 * D), now)).toMatch(/feira|sábado|domingo/)
  })
})
