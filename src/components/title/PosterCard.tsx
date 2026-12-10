import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Poster } from './Poster'

export interface CardTitle {
  id: string
  title: string
  poster_path: string | null
  release_year?: number | null
  vote_average?: number | null
  media_type?: 'movie' | 'tv'
}

/** Pôster clicável. O layoutId faz o pôster "expandir" para a tela de detalhes. */
export function PosterCard({
  t,
  className,
  badge,
  footer,
  showMeta = false,
  layoutPrefix = 'poster',
  onClick,
}: {
  t: CardTitle
  className?: string
  badge?: React.ReactNode
  footer?: React.ReactNode
  showMeta?: boolean
  layoutPrefix?: string
  onClick?: () => void
}) {
  const content = (
    <>
      <motion.div layoutId={`${layoutPrefix}-${t.id}`} className="relative overflow-hidden rounded-[14px] border border-line shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)]">
        <Poster path={t.poster_path} alt={t.title} />
        {badge && <div className="absolute left-1.5 top-1.5">{badge}</div>}
        {footer && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2 pt-6">{footer}</div>}
      </motion.div>
      {showMeta && (
        <div className="mt-2 px-0.5">
          <p className="line-clamp-1 text-[13px] font-semibold">{t.title}</p>
          <p className="flex items-center gap-1 text-xs text-subtle">
            {t.release_year ?? '—'}
            {t.vote_average ? (
              <>
                <span>·</span>
                <Star size={11} className="fill-gold text-gold" />
                {t.vote_average.toFixed(1)}
              </>
            ) : null}
          </p>
        </div>
      )}
    </>
  )
  const cls = cn('group block shrink-0 transition-transform duration-200 active:scale-[0.97]', className)
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cn(cls, 'text-left')} aria-label={t.title}>
        {content}
      </button>
    )
  return (
    <Link to={`/titulo/${t.id}`} className={cls} aria-label={t.title}>
      {content}
    </Link>
  )
}
