import { useEffect, useState } from 'react'
import { dominantColor, rgbString } from '@/lib/color'
import { img } from '@/lib/tmdb'

const cache = new Map<string, string | null>()

/** Cor de destaque extraída do pôster (string "r g b" para usar em rgb(...)). */
export function usePosterColor(path: string | null | undefined) {
  const [state, setState] = useState<{ path: string | null; color: string | null }>({ path: null, color: null })
  useEffect(() => {
    if (!path || cache.has(path)) return
    let alive = true
    const im = new Image()
    im.crossOrigin = 'anonymous'
    im.onload = () => {
      let value: string | null
      try {
        const c = document.createElement('canvas')
        c.width = 24
        c.height = 36
        const ctx = c.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(im, 0, 0, 24, 36)
        const rgb = dominantColor(ctx.getImageData(0, 0, 24, 36).data)
        value = rgb ? rgbString(rgb) : null
      } catch {
        value = null
      }
      cache.set(path, value)
      if (alive) setState({ path, color: value })
    }
    im.src = img(path, 'w92')!
    return () => {
      alive = false
    }
  }, [path])
  if (!path) return null
  if (cache.has(path)) return cache.get(path) ?? null
  return state.path === path ? state.color : null
}
