import { describe, expect, it } from 'vitest'
import { dominantColor, hslToRgb, rgbToHsl } from './color'

const fill = (rgb: [number, number, number], n: number) => Array.from({ length: n }, () => [...rgb, 255]).flat()

describe('cor do pôster', () => {
  it('converte hsl ⇄ rgb', () => {
    const [h, s, l] = rgbToHsl([255, 0, 0])
    expect([Math.round(h), s, l]).toEqual([0, 1, 0.5])
    expect(hslToRgb(120, 1, 0.5)).toEqual([0, 255, 0])
  })

  it('prefere a cor saturada mesmo em minoria contra cinza', () => {
    const px = [...fill([128, 128, 128], 300), ...fill([20, 60, 220], 80)]
    const [r, g, b] = dominantColor(px)!
    expect(b).toBeGreaterThan(r)
    expect(b).toBeGreaterThan(g)
  })

  it('ignora preto/branco e retorna null se não houver cor', () => {
    expect(dominantColor([...fill([0, 0, 0], 50), ...fill([255, 255, 255], 50)])).toBeNull()
  })
})
