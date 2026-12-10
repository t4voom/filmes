import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Shuffle, Swords } from 'lucide-react'
import { Page, PageHeader } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { img, type Title } from '@/lib/tmdb'
import { pick, reel } from '@/lib/draw'
import { useMeData } from '@/data/me'
import { DrawFiltersPanel } from './DrawFiltersPanel'
import { Roulette } from './Roulette'
import { RevealView } from './RevealView'
import { useDrawPool } from './useDraw'

export default function DrawPage() {
  const me = useMeData()
  const { pool, base, isPending } = useDrawPool()
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'reveal'>('idle')
  const [sequence, setSequence] = useState<Title[]>([])
  const [winner, setWinner] = useState<Title | null>(null)
  const recent = useRef<string[]>([])

  const spin = () => {
    const w = pick(pool, Math.random, recent.current)
    if (!w) return
    recent.current = [w.id, ...recent.current].slice(0, Math.max(1, Math.floor(pool.length / 2)))
    setWinner(w)
    setSequence(reel(pool, w, 32))
    setPhase('spinning')
  }
  const done = useCallback(() => setPhase('reveal'), [])

  return (
    <Page>
      <PageHeader title="O que a gente assiste hoje?" subtitle="Escolham de onde sortear e deixem o destino decidir." />

      <DrawFiltersPanel />

      <div className="mx-5 mt-8">
        {!isPending && base.length === 0 ? (
          <EmptyState emoji="🫙" title="O pote está vazio" text="Adicionem títulos em “Quero ver” para poder sortear." action={<Link to="/buscar"><Button variant="accent">Buscar títulos</Button></Link>} />
        ) : (
          <>
            <div className="relative overflow-hidden rounded-[28px] border border-line-strong bg-surface p-6 text-center">
              <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 opacity-25 blur-[2px]">
                {pool.slice(0, 5).map((t, i) => (
                  <motion.img
                    key={t.id}
                    src={img(t.poster_path, 'w185') ?? undefined}
                    alt=""
                    className="h-36 w-24 rounded-xl object-cover"
                    animate={{ y: [0, i % 2 ? 10 : -10, 0], rotate: (i - 2) * 6 }}
                    transition={{ repeat: Infinity, duration: 3 + i * 0.4 }}
                  />
                ))}
              </div>
              <div className="relative">
                <p className="text-5xl font-extrabold tabular-nums tracking-tight">{pool.length}</p>
                <p className="text-sm text-muted">{pool.length === 1 ? 'título no sorteio' : 'títulos no sorteio'}</p>
                <Button variant="accent" size="lg" className="mt-6 w-full text-lg" disabled={!pool.length} onClick={spin}>
                  <Shuffle size={20} /> Sortear!
                </Button>
                {!pool.length && <p className="mt-3 text-sm text-warning">Nenhum título com esses filtros. Afrouxa um pouco 😉</p>}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link to="/sortear/duelo" className={`rounded-card border border-line bg-surface p-4 transition-transform active:scale-[0.98] ${pool.length < 2 ? 'pointer-events-none opacity-40' : ''}`}>
                <Swords className="text-gold" size={22} />
                <p className="mt-3 font-bold">Modo Duelo</p>
                <p className="text-xs text-muted">Dois pôsteres, um vence. Até sobrar um.</p>
              </Link>
              <Link to="/sortear/match" className={`rounded-card border border-line bg-surface p-4 transition-transform active:scale-[0.98] ${!me.partner ? 'pointer-events-none opacity-40' : ''}`}>
                <Heart className="text-accent" size={22} />
                <p className="mt-3 font-bold">Modo Match</p>
                <p className="text-xs text-muted">{me.partner ? `Você e ${me.partner.display_name} deslizam. Deu match? É esse!` : 'Precisa do seu par no app.'}</p>
              </Link>
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {phase === 'spinning' && <Roulette key="r" sequence={sequence} onDone={done} />}
        {phase === 'reveal' && winner && <RevealView key="v" title={winner} onAgain={spin} onClose={() => setPhase('idle')} />}
      </AnimatePresence>
    </Page>
  )
}
