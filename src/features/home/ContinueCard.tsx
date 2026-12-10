import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Backdrop } from '@/components/title/Poster'
import { ProgressBar, useEpisodeActions } from '@/features/title/SeriesProgressCard'
import { label } from '@/lib/series'
import type { Title } from '@/lib/tmdb'

function SeriesContinue({ t }: { t: Title }) {
  const { pos, percent, colors, plusOne, scope } = useEpisodeActions(t)
  return (
    <div className="relative w-[268px] shrink-0 snap-start overflow-hidden rounded-card border border-line bg-surface sm:w-[320px]">
      <Link to={`/titulo/${t.id}`} className="block">
        <Backdrop path={t.backdrop_path ?? t.poster_path} alt={t.title} className="aspect-video w-full" />
        <div className="absolute inset-x-0 top-0 aspect-video bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 top-0 flex aspect-video flex-col justify-end p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
            {scope === 'couple' ? 'Do casal' : 'Seu'} · {label(pos)}
          </p>
          <p className="line-clamp-1 font-bold">{t.title}</p>
        </div>
      </Link>
      <div className="flex items-center gap-3 p-3">
        <ProgressBar percent={percent} colors={colors} className="flex-1" />
        <button
          onClick={plusOne}
          className="flex h-8 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-bold transition-transform hover:bg-white/15 active:scale-95"
          aria-label={`Mais um episódio de ${t.title}`}
        >
          <Plus size={14} /> 1 ep
        </button>
      </div>
    </div>
  )
}

function MovieContinue({ t }: { t: Title }) {
  return (
    <Link to={`/titulo/${t.id}`} className="relative block w-[268px] shrink-0 snap-start overflow-hidden rounded-card border border-line bg-surface sm:w-[320px]">
      <Backdrop path={t.backdrop_path ?? t.poster_path} alt={t.title} className="aspect-video w-full" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Filme · em andamento</p>
        <p className="line-clamp-1 font-bold">{t.title}</p>
      </div>
    </Link>
  )
}

export function ContinueCard({ t }: { t: Title }) {
  return t.media_type === 'tv' ? <SeriesContinue t={t} /> : <MovieContinue t={t} />
}
