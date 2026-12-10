import { useState } from 'react'
import { motion } from 'framer-motion'
import { Heart, History, Pencil, Repeat, Star, Trash2 } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Stars } from '@/components/ui/stars'
import { toast } from '@/components/ui/toast'
import { useMeData, type Profile } from '@/data/me'
import { emptyLibrary, entriesFor, useLibrary, useLibraryActions, type Rating, type Scope } from '@/data/library'
import { useWatchActions } from '@/data/watch'
import { agreement, coupleAverage, formatScore, tmdbToStars } from '@/lib/ratings'
import type { Title } from '@/lib/tmdb'
import { cn } from '@/lib/utils'
import { RateSheet, type RateMode } from './RateSheet'
import { SeriesProgressCard } from './SeriesProgressCard'

export function useWatchedFlow(_title: Title | null) {
  const [mode, setMode] = useState<RateMode | null>(null)
  return { mode, setMode, open: (_scope: Scope) => setMode('watched') }
}

function PersonRating({ person, rating, isMe, onEdit }: { person: Profile; rating?: Rating; isMe: boolean; onEdit?: () => void }) {
  return (
    <div className="flex-1 rounded-card border p-4" style={{ borderColor: `${person.color}40`, background: `linear-gradient(160deg, ${person.color}1f, transparent 70%)` }}>
      <div className="flex items-center gap-2">
        <Avatar src={person.avatar_url} name={person.display_name} color={person.color} size={30} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{isMe ? 'Você' : person.display_name}</span>
        {rating?.favorite && <Heart size={16} className="fill-accent text-accent" aria-label="Favorito" />}
      </div>
      {rating?.score ? (
        <>
          <p className="mt-3 text-3xl font-extrabold tabular-nums tracking-tight" style={{ color: person.color }}>
            {formatScore(rating.score)}
          </p>
          <Stars value={rating.score} color={person.color} size={13} />
        </>
      ) : (
        <p className="mt-3 text-sm text-subtle">{isMe ? 'Você ainda não deu nota' : 'Ainda sem nota'}</p>
      )}
      {rating?.comment && <p className="mt-2 text-sm leading-snug text-white/75">“{rating.comment}”</p>}
      {isMe && (
        <button onClick={onEdit} className="mt-3 flex items-center gap-1 text-xs font-semibold text-muted hover:text-fg">
          {rating?.score ? <><Pencil size={12} /> Editar</> : <><Star size={12} /> Dar nota</>}
        </button>
      )}
    </div>
  )
}

export function TitleExtras({ title, watched }: { title: Title; watched: ReturnType<typeof useWatchedFlow> }) {
  const me = useMeData()
  const { data: lib = emptyLibrary } = useLibrary()
  const { deleteSession } = useWatchActions()
  const { update } = useLibraryActions()
  const [showHistory, setShowHistory] = useState(false)

  const entries = entriesFor(lib, title.id)
  const myRating = lib.ratings.find((r) => r.user_id === me.userId && r.title_id === title.id)
  const partnerRating = me.partner ? lib.ratings.find((r) => r.user_id === me.partner!.id && r.title_id === title.id) : undefined
  const sessions = lib.sessions.filter((s) => s.title_id === title.id)
  const seen = entries.some((e) => e.status === 'ja_vi') || !!myRating || !!partnerRating || sessions.length > 0
  const tracked = title.media_type === 'tv' && entries.some((e) => e.couple_id || e.user_id === me.userId)

  const avg = coupleAverage(myRating?.score, partnerRating?.score)
  const agree = agreement(myRating?.score, partnerRating?.score)
  const people = (id: string) => (id === me.userId ? me.profile : me.partner)

  return (
    <>
      {tracked && <SeriesProgressCard title={title} onFinished={() => watched.setMode('watched')} />}

      {seen ? (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-heading">Notas de vocês</h2>
            <div className="flex items-center gap-3 text-sm">
              {avg != null && me.partner && (
                <span className="font-semibold">
                  Casal <span className="text-gold">★ {formatScore(avg)}</span>
                </span>
              )}
              {title.vote_average ? <span className="text-subtle">TMDB ★ {formatScore(tmdbToStars(title.vote_average))}</span> : null}
            </div>
          </div>
          {agree?.level === 'discordaram' && (
            <motion.p initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm font-semibold text-warning">
              {agree.message}
            </motion.p>
          )}
          {agree && agree.level === 'sintonia' && <p className="mb-3 text-sm font-semibold text-success">{agree.message}</p>}
          <div className="flex gap-3">
            <PersonRating person={me.profile} rating={myRating} isMe onEdit={() => watched.setMode('rate')} />
            {me.partner && <PersonRating person={me.partner} rating={partnerRating} isMe={false} />}
          </div>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => watched.setMode('rewatch')}>
              <Repeat size={15} /> Vi de novo
            </Button>
            {sessions.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setShowHistory(!showHistory)}>
                <History size={15} /> {sessions.length} {sessions.length === 1 ? 'sessão' : 'sessões'}
              </Button>
            )}
          </div>
          {showHistory && (
            <ul className="mt-3 divide-y divide-line rounded-card border border-line bg-surface">
              {sessions.map((s) => {
                const p = people(s.user_id)
                return (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    {p && <Avatar src={p.avatar_url} name={p.display_name} color={p.color} size={24} ring={false} />}
                    <span className="flex-1">
                      {new Date(s.watched_on + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      {s.together && <span className="ml-2 text-subtle">juntos 💑</span>}
                    </span>
                    {s.user_id === me.userId && (
                      <button aria-label="Apagar sessão" className="text-subtle hover:text-danger" onClick={() => deleteSession.mutate(s.id, { onError: toast.error })}>
                        <Trash2 size={15} />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ) : (
        <div className="mt-4">
          <button onClick={() => watched.setMode('watched')} className={cn('text-sm font-semibold text-muted underline-offset-4 hover:text-fg hover:underline')}>
            Já assistiu? Registrar e dar nota
          </button>
        </div>
      )}

      {watched.mode && (
        <RateSheet
          title={title}
          mode={watched.mode}
          existing={myRating}
          open
          onClose={() => watched.setMode(null)}
          onSaved={() => {
            // registrar que assistiu move o título para "Já vi" nas listas que são suas/do casal
            for (const e of entries) if (e.status !== 'ja_vi' && (e.couple_id || e.user_id === me.userId)) update.mutate({ id: e.id, status: 'ja_vi' })
          }}
        />
      )}
    </>
  )
}
