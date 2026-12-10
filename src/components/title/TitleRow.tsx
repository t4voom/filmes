import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { formatRuntime } from '@/lib/filters'
import type { Title } from '@/lib/tmdb'
import { Poster } from './Poster'

export function TitleRow({ t, right, sub }: { t: Title; right?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-2.5 pr-3">
      <Link to={`/titulo/${t.id}`} className="w-[54px] shrink-0 overflow-hidden rounded-[10px]">
        <Poster path={t.poster_path} alt={t.title} size="w185" />
      </Link>
      <Link to={`/titulo/${t.id}`} className="min-w-0 flex-1">
        <p className="line-clamp-1 font-semibold">{t.title}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-subtle">
          {t.media_type === 'tv' ? 'Série' : 'Filme'} · {t.release_year ?? '—'}
          {t.runtime ? ` · ${formatRuntime(t.runtime)}` : ''}
          {t.vote_average ? (
            <>
              {' · '}
              <Star size={11} className="fill-gold text-gold" /> {t.vote_average.toFixed(1)}
            </>
          ) : null}
        </p>
        {sub && <div className="mt-1">{sub}</div>}
      </Link>
      {right}
    </div>
  )
}
