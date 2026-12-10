/**
 * Extrai uma cor de destaque "cinematográfica" dos pixels de um pôster.
 * Agrupa por matiz, prefere cores saturadas e nem muito claras nem muito escuras,
 * e devolve uma versão escurecida (boa para degradês sobre fundo preto).
 */
export type RGB = [number, number, number]

export function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60
  return [h, s, l]
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)]
}

export function dominantColor(pixels: ArrayLike<number>): RGB | null {
  const buckets = new Map<number, { w: number; r: number; g: number; b: number }>()
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const rgb: RGB = [pixels[i], pixels[i + 1], pixels[i + 2]]
    if (pixels[i + 3] < 128) continue
    const [h, s, l] = rgbToHsl(rgb)
    if (l < 0.12 || l > 0.9) continue
    const weight = s * s * (1 - Math.abs(l - 0.5) * 1.4) + 0.02
    const key = Math.round(h / 20)
    const bucket = buckets.get(key) ?? { w: 0, r: 0, g: 0, b: 0 }
    bucket.w += weight
    bucket.r += rgb[0] * weight
    bucket.g += rgb[1] * weight
    bucket.b += rgb[2] * weight
    buckets.set(key, bucket)
  }
  let best: { w: number; r: number; g: number; b: number } | null = null
  for (const b of buckets.values()) if (!best || b.w > best.w) best = b
  if (!best || best.w === 0) return null
  const avg: RGB = [best.r / best.w, best.g / best.w, best.b / best.w]
  const [h, s, l] = rgbToHsl(avg)
  // cor de destaque: saturada, luminosidade média-baixa
  return hslToRgb(h, Math.min(1, Math.max(0.45, s)), Math.min(0.42, Math.max(0.28, l)))
}

export const rgbString = ([r, g, b]: RGB) => `${r} ${g} ${b}`
