import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, Share2, X } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { toast } from '@/components/ui/toast'
import { Poster } from '@/components/title/Poster'
import { emptyLibrary, useLibrary } from '@/data/library'
import { useMeData, type Profile } from '@/data/me'
import { formatScore } from '@/lib/ratings'
import { activeYears, buildWrapped, formatHours, MONTHS, MONTHS_LONG, type StatsInput, type Wrapped } from '@/lib/stats'
import type { Title } from '@/lib/tmdb'
import { colors } from '@/styles/tokens'
import { saveSlide } from './export'

const DURATION = 6.5 // segundos por story

type Who = 'me' | 'partner' | 'couple'

interface Slide {
  key: string
  bg: string
  body: ReactNode
}

function Big({ children }: { children: ReactNode }) {
  return <p className="text-[5.5rem] font-black leading-[0.85] tracking-[-0.06em]">{children}</p>
}
function Kicker({ children }: { children: ReactNode }) {
  return <p className="mb-4 text-sm font-bold uppercase tracking-[0.25em] text-white/70">{children}</p>
}
function Line({ children, delay = 0.25 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.p className="mt-5 text-xl font-semibold leading-snug text-white/90" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      {children}
    </motion.p>
  )
}

function PosterStack({ titles }: { titles: Title[] }) {
  return (
    <div className="relative mt-8 h-56">
      {titles.slice(0, 5).map((t, i, arr) => (
        <motion.div
          key={t.id}
          className="absolute top-0 w-32 overflow-hidden rounded-2xl border-2 border-white/80 shadow-2xl"
          style={{ left: `calc(50% - 4rem + ${(i - (arr.length - 1) / 2) * 3.2}rem)`, zIndex: i === Math.floor(arr.length / 2) ? 10 : 5 - Math.abs(i - 2) }}
          initial={{ y: 60, opacity: 0, rotate: 0 }}
          animate={{ y: Math.abs(i - (arr.length - 1) / 2) * 10, opacity: 1, rotate: (i - (arr.length - 1) / 2) * 7 }}
          transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 160, damping: 16 }}
        >
          <Poster path={t.poster_path} alt={t.title} size="w342" eager />
        </motion.div>
      ))}
    </div>
  )
}

function countPhrase(movies: number, series: number, rewatches: number) {
  const parts = [movies && `${movies} ${movies === 1 ? 'filme' : 'filmes'}`, series && `${series} ${series === 1 ? 'série' : 'séries'}`].filter(Boolean)
  const base = parts.join(' e ')
  return `${base.charAt(0).toUpperCase()}${base.slice(1)}${rewatches ? `, com ${rewatches} ${rewatches === 1 ? 'reprise' : 'reprises'}` : ''}.`
}

function hoursFact(minutes: number) {
  const days = minutes / 60 / 24
  if (days >= 1) return `Isso dá ${days.toFixed(1).replace('.', ',')} dias inteiros sem levantar do sofá. 🛋️`
  const sessions = Math.max(1, Math.round(minutes / 120))
  return `O equivalente a ${sessions} ${sessions === 1 ? 'sessão' : 'sessões'} de cinema com pipoca grande. 🍿`
}

function buildSlides(w: Wrapped, who: Who, people: { me: Profile; partner: Profile | null; subject: Profile | null }): Slide[] {
  const { me, partner, subject } = people
  const c1 = subject?.color ?? me.color
  const c2 = who === 'couple' ? partner?.color ?? colors.gold : '#1a1033'
  const grad = (a: string, b: string, angle = 160) => `linear-gradient(${angle}deg, ${a}, ${b})`
  const you = who === 'me' ? 'você' : who === 'partner' ? partner?.display_name ?? 'seu par' : 'vocês'
  const plural = who === 'couple'
  const s = w.summary
  const slides: Slide[] = []

  slides.push({
    key: 'intro',
    bg: grad(c1, '#0b0b12'),
    body: (
      <>
        <div className="mb-8 flex -space-x-3">
          {who !== 'partner' && <Avatar src={me.avatar_url} name={me.display_name} color={me.color} size={64} />}
          {who !== 'me' && partner && <Avatar src={partner.avatar_url} name={partner.display_name} color={partner.color} size={64} />}
        </div>
        <Kicker>Pipoca · Retrospectiva</Kicker>
        <Big>{w.year}</Big>
        <Line>{who === 'couple' ? `O ano de ${me.display_name} & ${partner?.display_name} no sofá.` : `O ano de ${subject?.display_name ?? you} em filmes e séries.`}</Line>
      </>
    ),
  })

  if (s.titles === 0) {
    slides.push({
      key: 'empty',
      bg: grad('#222', '#0b0b12'),
      body: (
        <>
          <Big>0</Big>
          <Line>Pouca coisa registrada em {w.year}. Marque o que {plural ? 'vocês viram' : 'viu'} como “Já vi” e volte aqui! 🎬</Line>
        </>
      ),
    })
    return slides
  }

  slides.push({
    key: 'total',
    bg: grad(c2, c1, 200),
    body: (
      <>
        <Kicker>Em {w.year} {you} {plural ? 'viram' : 'viu'}</Kicker>
        <Big>{s.titles}</Big>
        <p className="mt-2 text-3xl font-extrabold">{s.titles === 1 ? 'título' : 'títulos'}</p>
        <Line>{countPhrase(s.movies, s.series, s.rewatches)}</Line>
        {w.lastTitle && <PosterStack titles={[w.firstTitle, w.lastTitle].filter((t, i, a): t is Title => !!t && a.findIndex((x) => x?.id === t.id) === i)} />}
      </>
    ),
  })

  slides.push({
    key: 'hours',
    bg: grad('#0b0b12', c1, 20),
    body: (
      <>
        <Kicker>Tempo de tela</Kicker>
        <Big>{formatHours(s.minutes).replace(' h', '')}</Big>
        <p className="mt-2 text-3xl font-extrabold">{s.minutes < 60 ? '' : 'horas'}</p>
        <Line>{hoursFact(s.minutes)}</Line>
      </>
    ),
  })

  if (s.genres.length) {
    slides.push({
      key: 'genre',
      bg: grad(c1, c2, 120),
      body: (
        <>
          <Kicker>Gênero do ano</Kicker>
          <motion.p className="text-8xl" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 10 }}>{w.persona.emoji}</motion.p>
          <p className="mt-6 text-5xl font-black leading-none tracking-tight">{s.genres[0].name}</p>
          <Line>{plural ? 'Perfil do casal' : 'Seu perfil'}: <span className="font-black">{w.persona.label}</span></Line>
          <ol className="mt-6 space-y-1 text-lg text-white/80">
            {s.genres.slice(1, 4).map((g, i) => <li key={g.name}>{i + 2}. {g.name}</li>)}
          </ol>
        </>
      ),
    })
  }

  if (w.topMonth) {
    const max = Math.max(...s.byMonth)
    slides.push({
      key: 'month',
      bg: grad('#0b0b12', c2, 340),
      body: (
        <>
          <Kicker>O mês da maratona</Kicker>
          <p className="text-6xl font-black capitalize leading-none tracking-tight">{MONTHS_LONG[w.topMonth.month]}</p>
          <Line>{w.topMonth.count} {w.topMonth.count === 1 ? 'título' : 'títulos'}: {plural ? 'vocês não saíram' : `${you} não saiu`} do sofá.</Line>
          <div className="mt-10 flex h-40 items-end gap-[3px]" aria-hidden>
            {s.byMonth.map((n, m) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-1">
                <motion.div className="w-full rounded-t-[4px]" style={{ background: m === w.topMonth!.month ? '#fff' : 'rgba(255,255,255,0.35)' }} initial={{ height: 0 }} animate={{ height: `${max ? Math.max(3, (n / max) * 128) : 3}px` }} transition={{ delay: 0.3 + m * 0.04 }} />
                <span className="text-[9px] text-white/60">{MONTHS[m][0].toUpperCase()}</span>
              </div>
            ))}
          </div>
        </>
      ),
    })
  }

  const top = who === 'couple'
    ? [...(w.pair?.pairs ?? [])].sort((a, b) => b.a + b.b - (a.a + a.b)).slice(0, 5).map((p) => ({ title: p.title, score: (p.a + p.b) / 2 }))
    : (w.ratings?.top ?? []).slice(0, 5).map((t) => ({ title: t.title, score: t.score }))
  if (top.length) {
    slides.push({
      key: 'top',
      bg: grad(c1, '#0b0b12', 200),
      body: (
        <>
          <Kicker>{plural ? 'Top 5 do casal' : 'Top 5 do ano'}</Kicker>
          <ol className="flex flex-col gap-3">
            {top.map((t, i) => (
              <motion.li key={t.title.id} className="flex items-center gap-4" initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.1 }}>
                <span className="w-8 text-4xl font-black tabular-nums">{i + 1}</span>
                <div className="w-14 shrink-0 overflow-hidden rounded-lg border border-white/40"><Poster path={t.title.poster_path} alt={t.title.title} size="w185" eager /></div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-lg font-bold leading-tight">{t.title.title}</p>
                  <p className="text-sm text-white/70">{formatScore(t.score)}★{plural ? ' na média' : ''}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </>
      ),
    })
  }

  if (who === 'couple' && w.pair && w.pair.pairs.length) {
    const fight = w.pair.disagreed[0]
    slides.push({
      key: 'sync',
      bg: grad(me.color, partner?.color ?? c2, 135),
      body: (
        <>
          <Kicker>Sintonia</Kicker>
          <Big>{w.pair.sintonia}%</Big>
          <Line>das notas de vocês ficaram a meia estrela ou menos de distância.</Line>
          {fight && (
            <div className="mt-8 flex items-center gap-4 rounded-2xl bg-black/30 p-4 backdrop-blur">
              <div className="w-14 shrink-0 overflow-hidden rounded-lg"><Poster path={fight.title.poster_path} alt={fight.title.title} size="w185" eager /></div>
              <div>
                <p className="text-sm text-white/70">A maior treta do ano 😅</p>
                <p className="font-bold leading-tight">{fight.title.title}</p>
                <p className="text-sm text-white/80">{me.display_name} {formatScore(fight.a)}★ × {partner?.display_name} {formatScore(fight.b)}★</p>
              </div>
            </div>
          )}
        </>
      ),
    })
  } else if (w.ratings && w.ratings.count) {
    const d = w.ratings.delta
    slides.push({
      key: 'critic',
      bg: grad('#0b0b12', colors.gold, 200),
      body: (
        <>
          <Kicker>Crítico(a) de cinema</Kicker>
          <Big>{formatScore(w.ratings.average)}★</Big>
          <Line>
            Média de {w.ratings.count} {w.ratings.count === 1 ? 'nota' : 'notas'}.
            {d != null && Math.abs(d) >= 0.1 ? (d < 0 ? ` Mais exigente que o público do TMDB (${formatScore(Math.abs(d))}★ abaixo). 🧐` : ` Mais generoso(a) que o público do TMDB (${formatScore(d)}★ acima). 🥰`) : ' Bem alinhado(a) com o público do TMDB.'}
          </Line>
          {w.ratings.favorites > 0 && <Line delay={0.4}>❤️ {w.ratings.favorites} {w.ratings.favorites === 1 ? 'favorito' : 'favoritos'} no ano.</Line>}
        </>
      ),
    })
  }

  slides.push({
    key: 'outro',
    bg: grad(c1, c2, 160),
    body: (
      <>
        <Kicker>Retrospectiva {w.year}</Kicker>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          <div><p className="text-5xl font-black">{s.titles}</p><p className="text-white/70">títulos</p></div>
          <div><p className="text-5xl font-black">{formatHours(s.minutes).replace(' h', 'h')}</p><p className="text-white/70">de tela</p></div>
          <div><p className="text-2xl font-black leading-tight">{s.genres[0]?.name ?? '—'}</p><p className="text-white/70">gênero do ano</p></div>
          <div><p className="text-2xl font-black capitalize leading-tight">{w.topMonth ? MONTHS_LONG[w.topMonth.month] : '—'}</p><p className="text-white/70">mês da maratona</p></div>
        </div>
        {top.length > 0 && <PosterStack titles={top.map((t) => t.title)} />}
        <p className="mt-6 text-center text-sm font-semibold text-white/60">🍿 feito com Pipoca</p>
      </>
    ),
  })
  return slides
}

export default function WrappedPage() {
  const navigate = useNavigate()
  const me = useMeData()
  const { data: lib = emptyLibrary } = useLibrary()
  const input = lib as StatsInput
  const years = useMemo(() => activeYears(input), [input])
  const [yearPick, setYear] = useState<number | null>(null)
  const year = yearPick ?? years[0] ?? new Date().getFullYear()
  const [who, setWho] = useState<Who>(me.partner ? 'couple' : 'me')
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [busy, setBusy] = useState(false)
  const slideRef = useRef<HTMLDivElement>(null)

  const subject = who === 'me' ? me.profile : who === 'partner' ? me.partner : null
  const slides = useMemo(() => {
    const w = buildWrapped(input, subject ? { kind: 'person', id: subject.id } : { kind: 'couple' }, year, [me.userId, me.partner?.id ?? null])
    return buildSlides(w, who, { me: me.profile, partner: me.partner, subject })
  }, [input, subject, year, who, me.userId, me.profile, me.partner])
  const current = Math.min(index, slides.length - 1)

  const next = useCallback(() => setIndex((i) => (i + 1 < slides.length ? i + 1 : i)), [slides.length])
  const prev = () => setIndex((i) => Math.max(0, i - 1))
  const restart = (fn: () => void) => {
    fn()
    setIndex(0)
  }

  const exportSlide = async (share: boolean) => {
    if (!slideRef.current) return
    setBusy(true)
    setPaused(true)
    try {
      const result = await saveSlide(slideRef.current, `pipoca-retrospectiva-${year}-${slides[current].key}.png`, share)
      if (result === 'downloaded') toast.success('Imagem salva! 📸')
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(false)
      setPaused(false)
    }
  }

  const slide = slides[current]
  const isLast = current === slides.length - 1

  return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-black">
      <div className="relative flex h-full w-full max-w-[460px] flex-col overflow-hidden sm:h-[min(92dvh,860px)] sm:rounded-[28px] sm:border sm:border-line">
        {/* o slide (é isso que vira imagem) */}
        <div ref={slideRef} className="absolute inset-0 overflow-hidden" style={{ background: slide.bg }}>
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.15] mix-blend-overlay" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)', backgroundSize: '4px 4px' }} />
          <AnimatePresence mode="wait">
            <motion.div
              key={`${who}-${year}-${slide.key}`}
              className="relative flex h-full flex-col justify-center px-8"
              style={{ paddingTop: 'calc(var(--safe-top) + 72px)', paddingBottom: 'calc(var(--safe-bottom) + 96px)' }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.35 }}
            >
              {slide.body}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* barras de progresso + topo */}
        <div className="relative z-10 px-3" style={{ paddingTop: 'calc(var(--safe-top) + 10px)' }}>
          <div className="flex gap-1" aria-hidden>
            {slides.map((s, i) => (
              <div key={s.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                {i < current && <div className="h-full w-full bg-white" />}
                {i === current && (
                  <div
                    key={`${who}-${year}-${current}`}
                    className="story-progress h-full bg-white"
                    style={{ animationDuration: `${DURATION}s`, animationPlayState: paused || isLast ? 'paused' : 'running', width: isLast ? '100%' : undefined }}
                    onAnimationEnd={next}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
              {me.partner && (
                <>
                  <Chip active={who === 'couple'} onClick={() => restart(() => setWho('couple'))}>Casal</Chip>
                  <Chip active={who === 'me'} onClick={() => restart(() => setWho('me'))}>Você</Chip>
                  <Chip active={who === 'partner'} onClick={() => restart(() => setWho('partner'))}>{me.partner.display_name}</Chip>
                </>
              )}
              {years.length > 1 && years.map((y) => <Chip key={y} active={y === year} onClick={() => restart(() => setYear(y))}>{y}</Chip>)}
            </div>
            <Button variant="glass" size="icon" aria-label="Fechar" onClick={() => navigate(-1)}>
              <X size={20} />
            </Button>
          </div>
        </div>

        {/* áreas de toque: esquerda volta, direita avança, segurar pausa */}
        <div
          className="relative z-0 flex flex-1"
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          <button className="h-full w-1/3" aria-label="Story anterior" onClick={prev} />
          <button className="h-full w-2/3" aria-label="Próximo story" onClick={next} />
        </div>

        {/* ações */}
        <div className="relative z-10 flex items-center justify-center gap-2 px-5" style={{ paddingBottom: 'calc(var(--safe-bottom) + 18px)' }}>
          <Button variant="glass" onClick={() => exportSlide(false)} disabled={busy}>
            <Download size={17} /> Salvar imagem
          </Button>
          <Button variant="primary" onClick={() => exportSlide(true)} disabled={busy}>
            <Share2 size={17} /> Compartilhar
          </Button>
        </div>
        <p className="sr-only" aria-live="polite">Story {current + 1} de {slides.length}</p>
      </div>
    </main>
  )
}
