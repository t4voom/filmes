import { forwardRef, useImperativeHandle } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { Heart, X } from 'lucide-react'
import { Poster } from '@/components/title/Poster'
import { formatRuntime } from '@/lib/filters'
import type { Title } from '@/lib/tmdb'

export interface SwipeHandle {
  swipe: (liked: boolean) => void
}

/** Carta arrastável: direita = quero, esquerda = não. */
export const SwipeCard = forwardRef<SwipeHandle, { t: Title; onVote: (liked: boolean) => void; active: boolean; depth: number }>(({ t, onVote, active, depth }, ref) => {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-300, 300], [-18, 18])
  const like = useTransform(x, [30, 140], [0, 1])
  const nope = useTransform(x, [-140, -30], [1, 0])

  const fly = (liked: boolean, velocity = 0) => {
    navigator.vibrate?.(liked ? 12 : 6)
    animate(x, (liked ? 1 : -1) * (window.innerWidth + 200), { type: 'spring', velocity, stiffness: 160, damping: 22 })
    setTimeout(() => onVote(liked), 160)
  }
  useImperativeHandle(ref, () => ({ swipe: (liked) => fly(liked) }))

  return (
    <motion.div
      className="absolute inset-0 touch-none select-none"
      style={{ x, rotate, zIndex: 10 - depth }}
      initial={{ scale: 0.92, y: 18, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: depth > 2 ? 0 : 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      drag={active ? 'x' : false}
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 110 || info.velocity.x > 600) fly(true, info.velocity.x)
        else if (info.offset.x < -110 || info.velocity.x < -600) fly(false, info.velocity.x)
      }}
      whileDrag={{ cursor: 'grabbing' }}
    >
      <div className="relative h-full overflow-hidden rounded-[28px] border border-line-strong bg-surface shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]">
        <Poster path={t.poster_path} alt={t.title} size="w780" eager className="h-full !aspect-auto" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-5 pt-24">
          <p className="text-[1.6rem] font-extrabold leading-tight tracking-tight">{t.title}</p>
          <p className="mt-1 text-sm text-white/70">
            {[t.release_year, t.media_type === 'tv' ? 'Série' : formatRuntime(t.runtime), t.genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}
          </p>
          {t.overview && <p className="mt-2 line-clamp-3 text-sm text-white/65">{t.overview}</p>}
        </div>
        <motion.div style={{ opacity: like }} className="absolute left-5 top-6 -rotate-12 rounded-xl border-4 border-success px-3 py-1 text-3xl font-black tracking-wider text-success">
          <span className="flex items-center gap-1"><Heart className="fill-success" size={26} /> QUERO</span>
        </motion.div>
        <motion.div style={{ opacity: nope }} className="absolute right-5 top-6 rotate-12 rounded-xl border-4 border-danger px-3 py-1 text-3xl font-black tracking-wider text-danger">
          <span className="flex items-center gap-1"><X size={26} strokeWidth={4} /> NÃO</span>
        </motion.div>
      </div>
    </motion.div>
  )
})
SwipeCard.displayName = 'SwipeCard'
