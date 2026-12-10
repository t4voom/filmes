import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Clapperboard, Play, RotateCcw, X } from 'lucide-react'
import { Backdrop, Poster } from '@/components/title/Poster'
import { Button } from '@/components/ui/button'
import { usePosterColor } from '@/hooks/usePosterColor'
import { formatRuntime } from '@/lib/filters'
import type { Title } from '@/lib/tmdb'
import { TrailerSheet } from '@/features/title/TrailerSheet'
import { useStartWatching } from './useDraw'

/** Revelação do vencedor: backdrop, pôster, sinopse, duração e trailer. */
export function RevealView({ title, onAgain, onClose, kicker = 'Hoje é dia de…' }: { title: Title; onAgain?: () => void; onClose: () => void; kicker?: string }) {
  const tint = usePosterColor(title.poster_path)
  const start = useStartWatching()
  const [trailer, setTrailer] = useState(false)
  return (
    <motion.div className="fixed inset-0 z-50 overflow-y-auto bg-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="relative min-h-dvh pb-safe">
        <motion.div initial={{ scale: 1.15, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}>
          <Backdrop path={title.backdrop_path ?? title.poster_path} alt="" className="h-[48vh] w-full" />
        </motion.div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[60vh]" style={{ background: `linear-gradient(to bottom, transparent 20%, ${tint ? `rgb(${tint} / 0.45)` : 'transparent'} 60%, #08080a 100%)` }} />
        <Button variant="glass" size="icon" className="absolute right-4 mt-3" style={{ top: 'var(--safe-top)' }} aria-label="Fechar" onClick={onClose}>
          <X size={20} />
        </Button>
        <div className="relative mx-auto -mt-44 max-w-xl px-6 text-center">
          <motion.div
            className="mx-auto w-40 overflow-hidden rounded-2xl border border-line-strong shadow-[0_30px_80px_-10px_rgba(0,0,0,0.9)]"
            initial={{ rotateY: 90, y: 40, opacity: 0 }}
            animate={{ rotateY: 0, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.25 }}
            style={{ transformPerspective: 800 }}
          >
            <Poster path={title.poster_path} alt={title.title} size="w500" eager />
          </motion.div>
          <motion.p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-accent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            {kicker}
          </motion.p>
          <motion.h1 className="mt-2 text-[2.2rem] font-extrabold leading-none tracking-[-0.035em] text-balance" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}>
            {title.title}
          </motion.h1>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }}>
            <p className="mt-3 text-sm text-muted">
              {[title.release_year, title.media_type === 'tv' ? `Série · ep. de ${formatRuntime(title.runtime) ?? '?'}` : formatRuntime(title.runtime), title.genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}
            </p>
            <p className="mt-4 line-clamp-5 text-[15px] leading-relaxed text-white/75">{title.overview ?? 'Sem sinopse.'}</p>
            <div className="mt-8 flex flex-col gap-2">
              <Button variant="accent" size="lg" onClick={() => start(title)}>
                <Play size={18} className="fill-white" /> Bora assistir
              </Button>
              <div className="flex gap-2">
                {onAgain && (
                  <Button variant="secondary" className="flex-1" onClick={onAgain}>
                    <RotateCcw size={16} /> Sortear de novo
                  </Button>
                )}
                {title.trailer_key && (
                  <Button variant="secondary" className="flex-1" onClick={() => setTrailer(true)}>
                    <Clapperboard size={16} /> Trailer
                  </Button>
                )}
              </div>
              <Link to={`/titulo/${title.id}`} className="mt-2 text-sm font-semibold text-muted hover:text-fg" onClick={onClose}>
                Ver detalhes
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
      <TrailerSheet videoKey={title.trailer_key} title={title.title} open={trailer} onClose={() => setTrailer(false)} />
    </motion.div>
  )
}
