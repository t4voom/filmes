import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ListVideo, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { Chip } from '@/components/ui/chip'
import { Skeleton } from '@/components/ui/skeleton'
import { PeopleStack } from '@/components/title/PeopleStack'
import { Avatar } from '@/components/ui/avatar'
import { toast } from '@/components/ui/toast'
import { keys } from '@/data/keys'
import { useMeData } from '@/data/me'
import { emptyLibrary, entriesFor, useLibrary, useLibraryActions, type Progress } from '@/data/library'
import { useWatchActions } from '@/data/watch'
import { label, nextEpisode, previousEpisode, progressPercent, seasonList, totalEpisodes, watchedEpisodes } from '@/lib/series'
import { tmdb, type Title } from '@/lib/tmdb'
import { cn } from '@/lib/utils'

/** Barra de progresso nas cores de quem acompanha (casal = as duas cores). */
export function ProgressBar({ percent, colors, className }: { percent: number; colors: string[]; className?: string }) {
  const bg = colors.length > 1 ? `linear-gradient(90deg, ${colors.join(', ')})` : colors[0]
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-white/10', className)} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="h-full rounded-full" style={{ background: bg }} initial={false} animate={{ width: `${percent}%` }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} />
    </div>
  )
}

/** Progresso da série: compartilhado se a série está na lista do casal, senão individual. */
export function useSeriesProgress(title: Title) {
  const me = useMeData()
  const { data: lib = emptyLibrary } = useLibrary()
  const entries = entriesFor(lib, title.id)
  const scope = entries.some((e) => e.couple_id) ? ('couple' as const) : ('me' as const)
  const progress: Progress | undefined = lib.progress.find((p) => p.title_id === title.id && (scope === 'couple' ? !!p.couple_id : p.user_id === me.userId))
  const seasons = seasonList(title.seasons)
  const pos = { season: progress?.season ?? 1, episode: progress?.episode ?? 0 }
  return { me, entries, scope, progress, seasons, pos }
}

/** Ações de episódio reutilizadas no cartão e em "Continuar assistindo". */
export function useEpisodeActions(title: Title, onFinished?: () => void) {
  const { me, entries, scope, progress, seasons, pos } = useSeriesProgress(title)
  const { setProgress } = useWatchActions()
  const { update } = useLibraryActions()
  const percent = progressPercent(pos, seasons)
  const colors = scope === 'couple' ? [me.profile.color, me.partner?.color ?? me.profile.color] : [me.profile.color]

  const save = (season: number, episode: number) => {
    setProgress.mutate({ title, scope, season, episode, existing: progress }, { onError: toast.error })
    // começou a ver? vai para "Assistindo"
    for (const e of entries) if (e.status === 'quero_ver' && (e.couple_id || e.user_id === me.userId)) update.mutate({ id: e.id, status: 'assistindo' })
  }

  const plusOne = () => {
    const next = nextEpisode(pos, seasons)
    if (next.season === pos.season && next.episode === pos.episode) {
      toast.info('Vocês já chegaram ao último episódio 🎬')
      return
    }
    save(next.season, next.episode)
    if (next.finishedSeries) toast.success('Série concluída! 🏆', onFinished ? { label: 'Dar nota', onClick: onFinished } : undefined)
    else if (next.finishedSeason) toast.success(`Temporada ${next.finishedSeason} concluída 🎉`)
    else toast.success(`${label(next)} ✓`)
  }
  return { me, scope, seasons, pos, percent, colors, save, plusOne }
}

export function SeriesProgressCard({ title, onFinished }: { title: Title; onFinished?: () => void }) {
  const { me, scope, seasons, pos, percent, colors, save, plusOne } = useEpisodeActions(title, onFinished)
  const [picker, setPicker] = useState(false)

  const currentSeason = seasons.find((s) => s.season_number === pos.season)

  return (
    <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        {scope === 'couple' ? <PeopleStack people={[me.profile, me.partner]} size={26} /> : <Avatar src={me.profile.avatar_url} name={me.profile.display_name} color={me.profile.color} size={28} />}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-subtle">{scope === 'couple' ? 'Progresso do casal' : 'Seu progresso'}</p>
          <p className="text-lg font-bold tabular-nums">
            {label(pos)}
            {currentSeason && <span className="ml-2 text-sm font-medium text-subtle">de {currentSeason.episode_count}</span>}
          </p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-muted">{percent}%</span>
      </div>
      <ProgressBar percent={percent} colors={colors} className="mt-3" />
      {seasons.length > 0 && <p className="mt-2 text-xs text-subtle">{watchedEpisodes(pos, seasons)} de {totalEpisodes(seasons)} episódios</p>}
      <div className="mt-4 flex gap-2">
        <Button variant="secondary" size="icon" aria-label="Desfazer episódio" disabled={pos.season === 1 && pos.episode === 0} onClick={() => { const p = previousEpisode(pos, seasons); save(p.season, p.episode) }}>
          <Minus size={18} />
        </Button>
        <Button variant="accent" className="flex-1" onClick={plusOne}>
          <Plus size={18} /> 1 episódio
        </Button>
        <Button variant="secondary" size="icon" aria-label="Escolher episódio" onClick={() => setPicker(true)}>
          <ListVideo size={18} />
        </Button>
      </div>
      {picker && <EpisodePicker title={title} current={pos} onClose={() => setPicker(false)} onPick={(s, e) => { save(s, e); setPicker(false) }} />}
    </section>
  )
}

function EpisodePicker({ title, current, onClose, onPick }: { title: Title; current: { season: number; episode: number }; onClose: () => void; onPick: (s: number, e: number) => void }) {
  const seasons = seasonList(title.seasons)
  const [season, setSeason] = useState(current.season)
  const q = useQuery({ queryKey: keys.tmdb('season', title.tmdb_id, season), queryFn: () => tmdb.season(title.tmdb_id, season), staleTime: 1000 * 60 * 60 * 24 })
  const count = seasons.find((s) => s.season_number === season)?.episode_count ?? 0
  const episodes = q.data?.episodes ?? Array.from({ length: count }, (_, i) => ({ episode_number: i + 1, name: `Episódio ${i + 1}`, runtime: null }))
  return (
    <Sheet open onClose={onClose} title="Até onde vocês viram?">
      <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
        {seasons.map((s) => (
          <Chip key={s.season_number} active={season === s.season_number} onClick={() => setSeason(s.season_number)}>
            Temporada {s.season_number}
          </Chip>
        ))}
      </div>
      {q.isPending && !count ? (
        <div className="space-y-2">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : (
        <ul className="space-y-1.5">
          {episodes.map((e) => {
            const seen = season < current.season || (season === current.season && e.episode_number <= current.episode)
            return (
              <li key={e.episode_number}>
                <button onClick={() => onPick(season, e.episode_number)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/5', seen && 'text-muted')}>
                  <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold', seen ? 'bg-success/20 text-success' : 'bg-surface-3')}>{seen ? '✓' : e.episode_number}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{e.name}</span>
                  {e.runtime ? <span className="text-xs text-subtle">{e.runtime}min</span> : null}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Sheet>
  )
}
