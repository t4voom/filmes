import { useEffect, useRef } from 'react'
import { animate, motion, useMotionValue } from 'framer-motion'
import { Poster } from '@/components/title/Poster'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import type { Title } from '@/lib/tmdb'

const W = 132
const GAP = 14

/** Roleta de pôsteres estilo caça-níquel: desacelera até parar no vencedor. */
export function Roulette({ sequence, onDone }: { sequence: Title[]; onDone: () => void }) {
  const x = useMotionValue(0)
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const vw = ref.current?.clientWidth ?? window.innerWidth
    const target = vw / 2 - W / 2 - (sequence.length - 1) * (W + GAP)
    x.set(vw / 2 - W / 2)
    let lastIndex = 0
    const unsub = x.on('change', (v) => {
      const idx = Math.round((vw / 2 - W / 2 - v) / (W + GAP))
      if (idx !== lastIndex) {
        lastIndex = idx
        navigator.vibrate?.(4)
      }
    })
    const controls = animate(x, target, { duration: reduced ? 0.6 : 4.6, ease: [0.08, 0.82, 0.12, 1] })
    controls.then(() => {
      navigator.vibrate?.([30, 40, 60])
      setTimeout(onDone, reduced ? 200 : 650)
    })
    return () => {
      controls.stop()
      unsub()
    }
  }, [sequence, x, onDone, reduced])

  return (
    <motion.div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} ref={ref}>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_50%,rgba(255,59,59,0.35),transparent_70%)]" />
      <motion.p className="relative mb-10 text-sm font-bold uppercase tracking-[0.3em] text-white/70" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.2 }}>
        Sorteando…
      </motion.p>
      <div className="relative w-full" style={{ height: W * 1.5 }}>
        <motion.div className="absolute left-0 top-0 flex" style={{ x, gap: GAP }}>
          {sequence.map((t, i) => (
            <div key={i} className="shrink-0 overflow-hidden rounded-2xl border border-white/10 shadow-2xl" style={{ width: W }}>
              <Poster path={t.poster_path} alt={t.title} size="w185" eager={i > sequence.length - 6} />
            </div>
          ))}
        </motion.div>
        {/* moldura central (holofote) */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[20px] border-2 border-white shadow-[0_0_60px_rgba(255,59,59,0.7)]" style={{ width: W + 12, height: W * 1.5 + 12 }} />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-black to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-black to-transparent" />
      </div>
      <p className="relative mt-10 text-xs text-white/40">🍿 segura a pipoca</p>
    </motion.div>
  )
}
