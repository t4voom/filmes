import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Crown, Star } from 'lucide-react'
import { Poster } from '@/components/title/Poster'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { EmptyState } from '@/components/ui/empty-state'
import { choose, startDuel, type DuelState } from '@/lib/duel'
import { formatRuntime } from '@/lib/filters'
import { shuffle } from '@/lib/random'
import type { Title } from '@/lib/tmdb'
import { RevealView } from './RevealView'
import { useDrawPool } from './useDraw'

const SIZES = [4, 8, 16]

function Contender({ t, side, isChampion, onPick }: { t: Title; side: 'left' | 'right'; isChampion: boolean; onPick: () => void }) {
  return (
    <motion.button
      layout
      key={t.id}
      onClick={onPick}
      className="group relative flex-1 text-left"
      initial={{ x: side === 'left' ? -60 : 60, opacity: 0, rotate: side === 'left' ? -4 : 4 }}
      animate={{ x: 0, opacity: 1, rotate: 0 }}
      exit={{ y: 80, opacity: 0, scale: 0.8, rotate: side === 'left' ? -12 : 12, transition: { duration: 0.35 } }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      aria-label={`Escolher ${t.title}`}
    >
      <div className="relative overflow-hidden rounded-2xl border border-line-strong shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] transition-shadow group-hover:shadow-[0_0_0_3px_rgba(255,255,255,0.6)]">
        <Poster path={t.poster_path} alt={t.title} size="w500" eager />
        {isChampion && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-black">
            <Crown size={12} /> Invicto
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-bold leading-tight">{t.title}</p>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-subtle">
        {t.release_year} · {formatRuntime(t.runtime) ?? '—'}
        {t.vote_average ? <> · <Star size={10} className="fill-gold text-gold" /> {t.vote_average.toFixed(1)}</> : null}
      </p>
    </motion.button>
  )
}

export default function DuelPage() {
  const navigate = useNavigate()
  const { pool } = useDrawPool()
  const [chosenSize, setSize] = useState<number | null>(null)
  const size = chosenSize ?? Math.min(8, pool.length)
  const [duel, setDuel] = useState<DuelState | null>(null)
  const [revealed, setRevealed] = useState(false)
  const byId = useMemo(() => Object.fromEntries(pool.map((t) => [t.id, t])), [pool])

  const begin = () => {
    setDuel(startDuel(shuffle(pool).slice(0, Math.max(2, size)).map((t) => t.id)))
    setRevealed(false)
  }

  const header = (
    <div className="flex items-center justify-between px-4 pb-2 pt-safe">
      <Button variant="ghost" size="icon" className="mt-3" aria-label="Voltar" onClick={() => navigate('/sortear')}>
        <ChevronLeft size={22} />
      </Button>
      <p className="mt-3 text-sm font-bold uppercase tracking-[0.2em] text-muted">Modo Duelo</p>
      <span className="w-10" />
    </div>
  )

  if (pool.length < 2) {
    return (
      <main className="min-h-dvh">
        {header}
        <EmptyState emoji="⚔️" title="Precisa de pelo menos 2 títulos" text="Ajuste os filtros do sorteio ou adicione mais títulos em “Quero ver”." />
      </main>
    )
  }

  if (!duel) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col">
        {header}
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <motion.div className="text-7xl" animate={{ rotate: [0, -10, 10, 0] }} transition={{ repeat: Infinity, duration: 2.4 }}>⚔️</motion.div>
          <h1 className="mt-6 text-title">Duelo de pôsteres</h1>
          <p className="mt-2 text-muted">Dois de cada vez. Toquem no que preferem: ele enfrenta o próximo até sobrar um campeão.</p>
          <p className="mb-2 mt-8 text-xs font-semibold uppercase tracking-wider text-subtle">Quantos competidores</p>
          <div className="flex gap-2">
            {SIZES.filter((s) => s <= pool.length).concat(pool.length < 16 && !SIZES.includes(pool.length) ? [pool.length] : []).map((s) => (
              <Chip key={s} active={size === s} onClick={() => setSize(s)}>{s === pool.length ? `Todos (${s})` : s}</Chip>
            ))}
          </div>
          <Button variant="accent" size="lg" className="mt-10 w-full" onClick={begin}>Começar duelo</Button>
        </div>
      </main>
    )
  }

  const champion = duel.champion ? byId[duel.champion] : null
  const challenger = duel.challenger ? byId[duel.challenger] : null

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      {header}
      <div className="px-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Rodada {Math.min(duel.round, duel.totalRounds)} de {duel.totalRounds}</span>
          <span className="text-muted">{duel.queue.length} na fila</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full rounded-full bg-gold" animate={{ width: `${((duel.round - (duel.winner ? 0 : 1)) / duel.totalRounds) * 100}%` }} />
        </div>
      </div>
      <div className="relative flex flex-1 items-center gap-4 px-5 py-6">
        <AnimatePresence mode="popLayout">
          {champion && !duel.winner && <Contender key={champion.id} t={champion} side="left" isChampion={duel.round > 1} onPick={() => setDuel(choose(duel, champion.id))} />}
          {challenger && !duel.winner && <Contender key={challenger.id} t={challenger} side="right" isChampion={false} onPick={() => setDuel(choose(duel, challenger.id))} />}
        </AnimatePresence>
        {!duel.winner && (
          <div className="pointer-events-none absolute left-1/2 top-[42%] z-10 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border border-line-strong bg-bg text-sm font-extrabold italic shadow-xl">
            VS
          </div>
        )}
        {duel.winner && !revealed && (
          <motion.div className="mx-auto w-48 text-center" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
            <Crown className="mx-auto mb-3 text-gold" size={40} />
            <div className="overflow-hidden rounded-2xl border-2 border-gold shadow-[0_0_80px_rgba(255,201,64,0.45)]">
              <Poster path={byId[duel.winner].poster_path} alt={byId[duel.winner].title} size="w500" eager />
            </div>
            <p className="mt-4 text-heading">{byId[duel.winner].title}</p>
            <Button variant="accent" className="mt-6 w-full" onClick={() => setRevealed(true)}>Ver o campeão</Button>
            <Button variant="ghost" className="mt-2 w-full" onClick={begin}>Novo duelo</Button>
          </motion.div>
        )}
      </div>
      {!duel.winner && <p className="pb-8 text-center text-xs text-subtle" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>Toque no que vocês preferem</p>}
      <AnimatePresence>{revealed && duel.winner && <RevealView title={byId[duel.winner]} kicker="O campeão do duelo é…" onAgain={begin} onClose={() => setRevealed(false)} />}</AnimatePresence>
    </main>
  )
}
