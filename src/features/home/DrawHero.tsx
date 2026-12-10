import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Shuffle, Sparkles } from 'lucide-react'
import { img, type Title } from '@/lib/tmdb'

/** Botão de destaque com colagem animada de pôsteres da lista. */
export function DrawHero({ posters }: { posters: Title[] }) {
  const pool = posters.length ? [...posters, ...posters, ...posters].slice(0, 15) : []
  const cols = Array.from({ length: 5 }, (_, i) => pool.filter((_, j) => j % 5 === i))
  return (
    <Link to="/sortear" className="group relative mx-5 block overflow-hidden rounded-[26px] border border-line-strong" aria-label="O que a gente assiste hoje? Abrir sorteio">
      <div aria-hidden className="absolute inset-0 flex rotate-[-8deg] scale-125 gap-2 opacity-80">
        {cols.map((col, i) => (
          <motion.div
            key={i}
            className="flex flex-1 flex-col gap-2"
            animate={{ y: i % 2 ? ['-20%', '0%'] : ['0%', '-20%'] }}
            transition={{ duration: 18, repeat: Infinity, repeatType: 'mirror', ease: 'linear' }}
          >
            {[...col, ...col].map((t, j) => (
              <div key={`${t.id}-${j}`} className="aspect-[2/3] shrink-0 overflow-hidden rounded-xl bg-surface-3">
                {t.poster_path && <img src={img(t.poster_path, 'w185')!} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </div>
            ))}
          </motion.div>
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-br from-accent/75 via-[#7a0f1a]/60 to-black/80" />
      <div className="relative flex min-h-[190px] flex-col justify-end p-6">
        <span className="mb-auto flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
          <Sparkles size={13} /> Sorteio, Duelo e Match
        </span>
        <h2 className="mt-6 max-w-[15ch] text-[1.9rem] font-extrabold leading-[1.02] tracking-[-0.03em]">O que a gente assiste hoje?</h2>
        <span className="mt-4 flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-black transition-transform group-active:scale-95">
          <Shuffle size={16} /> Sortear agora
        </span>
      </div>
    </Link>
  )
}
