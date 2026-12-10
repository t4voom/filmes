import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, Heart, Loader2, Shuffle, X } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { Poster } from '@/components/title/Poster'
import { useMeData, type Profile } from '@/data/me'
import { useActiveSwipeSessions, useCreateSwipeSession, useSwipeActions, useSwipeSession, type SessionData } from '@/data/match'
import { pick, reel } from '@/lib/draw'
import { isComplete, isNewMatch, nextForUser, progressOf } from '@/lib/match'
import { shuffle } from '@/lib/random'
import { supabase } from '@/lib/supabase'
import { tmdb, type Title } from '@/lib/tmdb'
import { relativeTime } from '@/lib/time'
import type { Json } from '@/types/database'
import { RevealView } from '@/features/draw/RevealView'
import { Roulette } from '@/features/draw/Roulette'
import { useDrawPool, useStartWatching } from '@/features/draw/useDraw'
import { MatchOverlay } from './MatchOverlay'
import { SwipeCard, type SwipeHandle } from './SwipeCard'

const QUEUE_SIZE = 20
const MIN_QUEUE = 8

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center justify-between px-4 pb-2 pt-safe">
      <Button variant="ghost" size="icon" className="mt-3" aria-label="Voltar" onClick={onBack}>
        <ChevronLeft size={22} />
      </Button>
      <p className="mt-3 text-sm font-bold uppercase tracking-[0.2em] text-muted">{title}</p>
      <span className="w-10" />
    </div>
  )
}

export default function MatchPage() {
  const { sessionId } = useParams()
  return sessionId ? <MatchSession key={sessionId} id={sessionId} /> : <MatchLobby />
}

/* ───────────────────────── Lobby ───────────────────────── */

function MatchLobby() {
  const navigate = useNavigate()
  const me = useMeData()
  const { pool, filters } = useDrawPool()
  const sessions = useActiveSwipeSessions(!!me.couple)
  const create = useCreateSwipeSession()
  const [building, setBuilding] = useState(false)

  if (!me.couple || !me.partner) {
    return (
      <main className="mx-auto min-h-dvh max-w-md">
        <Header title="Modo Match" onBack={() => navigate('/sortear')} />
        <EmptyState emoji="💘" title="O Match precisa de um par" text="Convide seu amor nas Configurações para deslizarem juntos." action={<Button onClick={() => navigate('/config')}>Ir para Configurações</Button>} />
      </main>
    )
  }

  const start = async () => {
    setBuilding(true)
    try {
      let ids = shuffle(pool).slice(0, QUEUE_SIZE).map((t) => t.id)
      if (ids.length < MIN_QUEUE) {
        // completa com sugestões do TMDB para a rodada não ficar curta
        const type = filters.type === 'tv' ? 'tv' : 'movie'
        const res = await tmdb.discover({ type, genres: filters.genre ? [filters.genre] : undefined, providers: filters.provider ? [filters.provider] : undefined })
        const extra = res.results.map((r) => `${r.media_type ?? type}-${r.id}`).filter((id) => !ids.includes(id))
        const add = extra.slice(0, QUEUE_SIZE - ids.length)
        if (add.length) await tmdb.ensure(add)
        ids = [...ids, ...add]
      }
      if (ids.length < 2) throw new Error('Poucos títulos para um Match. Adicione mais em “Quero ver”.')
      const s = await create.mutateAsync({ titleIds: ids, filters: filters as unknown as Json, source: filters.source })
      navigate(`/sortear/match/${s.id}`, { replace: true })
    } catch (e) {
      toast.error(e)
      setBuilding(false)
    }
  }

  const active = sessions.data ?? []

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col">
      <Header title="Modo Match" onBack={() => navigate('/sortear')} />
      <div className="flex flex-1 flex-col px-6">
        <div className="relative mx-auto mt-6 h-44 w-56">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute inset-x-8 top-0 h-full rounded-2xl border border-line-strong bg-surface-2 shadow-xl"
              style={{ zIndex: 3 - i }}
              initial={{ rotate: 0 }}
              animate={{ rotate: (i - 1) * 9, x: (i - 1) * 26 }}
              transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.1 * i }}
            >
              <div className="flex h-full items-center justify-center text-5xl">{['🍿', '💘', '🎬'][i]}</div>
            </motion.div>
          ))}
        </div>
        <h1 className="mt-8 text-center text-title">Deslizem juntos</h1>
        <p className="mt-2 text-center text-muted">
          Cada um no seu celular: direita pra <span className="font-semibold text-success">quero</span>, esquerda pra <span className="font-semibold text-danger">não</span>. Quando os dois curtirem o mesmo, é <span className="font-semibold text-fg">MATCH!</span>
        </p>
        <div className="mt-6 flex items-center justify-center gap-3 text-sm text-muted">
          <Avatar src={me.profile.avatar_url} name={me.profile.display_name} color={me.profile.color} size={32} />
          <Heart size={16} className="fill-accent text-accent" />
          <Avatar src={me.partner.avatar_url} name={me.partner.display_name} color={me.partner.color} size={32} />
        </div>

        {active.length > 0 && (
          <section className="mt-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Sessões abertas</p>
            <div className="flex flex-col gap-2">
              {active.map((s) => {
                const who = s.created_by ? me.people[s.created_by] : undefined
                return (
                  <Link key={s.id} to={`/sortear/match/${s.id}`} className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 transition-colors hover:bg-surface-2">
                    <Avatar src={who?.avatar_url} name={who?.display_name} color={who?.color} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{s.created_by === me.userId ? 'Você' : who?.display_name ?? 'Seu par'} começou um Match</p>
                      <p className="text-xs text-subtle">{s.title_ids.length} títulos · {relativeTime(s.created_at)}</p>
                    </div>
                    <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold">Entrar</span>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        <div className="mt-auto pt-8" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
          <p className="mb-3 text-center text-xs text-subtle">
            {pool.length >= MIN_QUEUE ? `Usa até ${QUEUE_SIZE} títulos do pote do sorteio (${pool.length} com os filtros atuais).` : 'Vamos completar a rodada com sugestões do TMDB.'}
          </p>
          <Button variant="accent" size="lg" className="w-full" onClick={start} disabled={building}>
            {building ? <Loader2 className="animate-spin" size={18} /> : <Heart size={18} />} {active.length ? 'Nova sessão de Match' : 'Começar Match'}
          </Button>
        </div>
      </div>
    </main>
  )
}

/* ───────────────────────── Sessão ───────────────────────── */

function useSessionTitles(ids: string[] | undefined) {
  return useQuery({
    queryKey: ['titles-by-id', ids?.join(',')],
    enabled: !!ids?.length,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('titles').select('*').in('id', ids!)
      if (error) throw error
      return Object.fromEntries(data.map((t) => [t.id, t])) as Record<string, Title>
    },
  })
}

function MatchSession({ id }: { id: string }) {
  const navigate = useNavigate()
  const me = useMeData()
  const { data, isPending, error } = useSwipeSession(id)
  const titles = useSessionTitles(data?.session.title_ids)

  if (error) {
    return (
      <main className="mx-auto min-h-dvh max-w-md">
        <Header title="Modo Match" onBack={() => navigate('/sortear/match')} />
        <EmptyState emoji="🫥" title="Sessão não encontrada" text="Ela pode ter sido encerrada ou não é do seu casal." action={<Button onClick={() => navigate('/sortear/match')}>Voltar</Button>} />
      </main>
    )
  }
  if (isPending || !data || titles.isPending || !titles.data || !me.partner) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col">
        <Header title="Modo Match" onBack={() => navigate('/sortear/match')} />
        <div className="flex-1 px-6 py-4">
          <Skeleton className="h-full min-h-[60dvh] w-full rounded-[28px]" />
        </div>
      </main>
    )
  }
  return <SessionView id={id} data={data} titles={titles.data} me={me.profile} partner={me.partner} />
}

function ProgressRow({ person, done, total, label }: { person: Profile; done: number; total: number; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar src={person.avatar_url} name={person.display_name} color={person.color} size={26} />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between text-[11px] text-muted">
          <span className="truncate">{label}</span>
          <span className="tabular-nums">{done}/{total}</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full rounded-full" style={{ background: person.color }} animate={{ width: `${total ? (done / total) * 100 : 0}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </div>
      </div>
    </div>
  )
}

function SessionView({ id, data, titles, me, partner }: { id: string; data: SessionData; titles: Record<string, Title>; me: Profile; partner: Profile }) {
  const navigate = useNavigate()
  const startWatching = useStartWatching()
  const { vote, end } = useSwipeActions(id)
  const cardRef = useRef<SwipeHandle>(null)
  const queue = useMemo(() => data.session.title_ids.filter((t) => titles[t]), [data.session.title_ids, titles])

  // matches que já existiam ao abrir não disparam a comemoração de novo
  const [dismissed, setDismissed] = useState(() => new Set(data.matches))
  const [localMatches, setLocalMatches] = useState<string[]>([])
  const celebrating = [...localMatches, ...data.matches].find((t) => !dismissed.has(t) && titles[t])
  const dismiss = (t: string) => setDismissed((s) => new Set(s).add(t))

  const mine = progressOf(queue, data.votes, me.id)
  const theirs = progressOf(queue, data.votes, partner.id)
  const next = nextForUser(queue, data.votes, me.id)
  const upcoming = useMemo(() => {
    const voted = new Set(data.votes.filter((v) => v.user_id === me.id).map((v) => v.title_id))
    return queue.filter((t) => !voted.has(t)).slice(0, 3)
  }, [queue, data.votes, me.id])
  const complete = isComplete(queue, data.votes, [me.id, partner.id]) || data.session.status === 'encerrada'
  const matches = queue.filter((t) => data.matches.includes(t) || localMatches.includes(t))

  const onVote = useCallback(
    (titleId: string, liked: boolean) => {
      const v = { user_id: me.id, title_id: titleId, liked }
      if (isNewMatch(v, data.votes)) setLocalMatches((m) => (m.includes(titleId) ? m : [...m, titleId]))
      vote.mutate({ titleId, liked }, { onError: toast.error })
    },
    [me.id, data.votes, vote],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (celebrating) return
      if (e.key === 'ArrowRight') cardRef.current?.swipe(true)
      if (e.key === 'ArrowLeft') cardRef.current?.swipe(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [celebrating])

  const finish = () => end.mutate(undefined, { onSuccess: () => navigate('/sortear', { replace: true }), onError: toast.error })

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden">
      <Header title="Modo Match" onBack={() => navigate('/sortear/match')} />
      <div className="flex flex-col gap-2 px-6">
        <ProgressRow person={me} done={mine.done} total={mine.total} label="Você" />
        <ProgressRow person={partner} done={theirs.done} total={theirs.total} label={partner.display_name ?? 'Seu par'} />
      </div>

      {complete ? (
        <Results matches={matches.map((t) => titles[t])} onEnd={finish} ending={end.isPending} active={data.session.status === 'ativa'} />
      ) : next ? (
        <>
          <div className="relative mx-6 mt-5 flex-1" style={{ minHeight: 'min(62dvh, 560px)' }}>
            <AnimatePresence>
              {upcoming
                .map((t, depth) => (
                  <SwipeCard key={t} ref={depth === 0 ? cardRef : undefined} t={titles[t]} depth={depth} active={depth === 0 && !celebrating} onVote={(liked) => onVote(t, liked)} />
                ))
                .reverse()}
            </AnimatePresence>
          </div>
          <div className="flex items-center justify-center gap-6 py-5" style={{ paddingBottom: 'calc(var(--safe-bottom) + 20px)' }}>
            <motion.button whileTap={{ scale: 0.85 }} onClick={() => cardRef.current?.swipe(false)} aria-label="Não quero" className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-danger/60 bg-surface text-danger shadow-lg">
              <X size={30} strokeWidth={3} />
            </motion.button>
            <span className="w-16 text-center text-[11px] leading-tight text-subtle">ou arraste<br />← →</span>
            <motion.button whileTap={{ scale: 0.85 }} onClick={() => cardRef.current?.swipe(true)} aria-label="Quero ver" className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-success/60 bg-surface text-success shadow-lg">
              <Heart size={28} className="fill-success" />
            </motion.button>
          </div>
        </>
      ) : (
        <Waiting partner={partner} left={theirs.total - theirs.done} matches={matches.map((t) => titles[t])} />
      )}

      <AnimatePresence>
        {celebrating && (
          <MatchOverlay
            key={celebrating}
            title={titles[celebrating]}
            me={me}
            partner={partner}
            onWatch={() => {
              dismiss(celebrating)
              startWatching(titles[celebrating])
            }}
            onContinue={() => dismiss(celebrating)}
          />
        )}
      </AnimatePresence>
    </main>
  )
}

function MatchGrid({ matches }: { matches: Title[] }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {matches.map((t, i) => (
        <motion.div key={t.id} initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: i * 0.05 }}>
          <Link to={`/titulo/${t.id}`} className="block overflow-hidden rounded-xl border border-line">
            <Poster path={t.poster_path} alt={t.title} size="w185" />
          </Link>
          <p className="mt-1 line-clamp-1 text-xs font-medium">{t.title}</p>
        </motion.div>
      ))}
    </div>
  )
}

function Waiting({ partner, left, matches }: { partner: Profile; left: number; matches: Title[] }) {
  return (
    <div className="flex flex-1 flex-col px-6 pt-10">
      <div className="text-center">
        <motion.div className="inline-block" animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}>
          <Avatar src={partner.avatar_url} name={partner.display_name} color={partner.color} size={72} />
        </motion.div>
        <h2 className="mt-5 text-heading">Esperando {partner.display_name ?? 'seu par'}…</h2>
        <p className="mt-1 text-sm text-muted">Ainda {left === 1 ? 'falta 1 título' : `faltam ${left} títulos`} na fila. Os matches aparecem aqui na hora.</p>
      </div>
      {matches.length > 0 && (
        <section className="mt-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-subtle">Matches até agora · {matches.length}</p>
          <MatchGrid matches={matches} />
        </section>
      )}
    </div>
  )
}

function Results({ matches, onEnd, ending, active }: { matches: Title[]; onEnd: () => void; ending: boolean; active: boolean }) {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'reveal'>('idle')
  const [winner, setWinner] = useState<Title | null>(null)
  const [sequence, setSequence] = useState<Title[]>([])
  const spin = () => {
    const w = pick(matches, Math.random, winner ? [winner.id] : [])
    if (!w) return
    setWinner(w)
    setSequence(reel(matches, w, 28))
    setPhase('spinning')
  }
  const done = useCallback(() => setPhase('reveal'), [])

  return (
    <div className="flex flex-1 flex-col px-6 pt-8" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
      {matches.length ? (
        <>
          <h2 className="text-title">{matches.length === 1 ? '1 match! 💘' : `${matches.length} matches! 💘`}</h2>
          <p className="mt-1 text-sm text-muted">Tudo o que vocês dois querem ver.</p>
          <div className="mt-5">
            <MatchGrid matches={matches} />
          </div>
        </>
      ) : (
        <EmptyState emoji="😅" title="Nenhum match dessa vez" text="Gostos opostos hoje! Tentem uma nova rodada com outros filtros." />
      )}
      <div className="mt-auto flex flex-col gap-2 pt-8">
        {matches.length > 1 && (
          <Button variant="accent" size="lg" onClick={spin}>
            <Shuffle size={18} /> Sortear entre os matches
          </Button>
        )}
        {matches.length === 1 && (
          <Button variant="accent" size="lg" onClick={() => { setWinner(matches[0]); setPhase('reveal') }}>
            Ver o escolhido
          </Button>
        )}
        <Button variant="secondary" onClick={() => navigate('/sortear/match')}>Nova rodada</Button>
        {active && <Button variant="ghost" onClick={onEnd} disabled={ending}>Encerrar sessão</Button>}
      </div>
      <AnimatePresence>
        {phase === 'spinning' && <Roulette key="r" sequence={sequence} onDone={done} />}
        {phase === 'reveal' && winner && <RevealView key="v" title={winner} kicker="Entre os matches, deu…" onAgain={matches.length > 1 ? spin : undefined} onClose={() => setPhase('idle')} />}
      </AnimatePresence>
    </div>
  )
}
