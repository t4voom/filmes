import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight, Heart, Sparkles } from 'lucide-react'
import { Page, PageHeader } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Chip } from '@/components/ui/chip'
import { EmptyState } from '@/components/ui/empty-state'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Stars } from '@/components/ui/stars'
import { Poster } from '@/components/title/Poster'
import { emptyLibrary, useLibrary } from '@/data/library'
import { useMeData, type Profile } from '@/data/me'
import { formatScore } from '@/lib/ratings'
import { activeYears, comparePair, formatHours, inYear, pickiest, ratingStats, summarize, watchEvents, type Pair, type StatsInput, type Subject } from '@/lib/stats'
import { colors } from '@/styles/tokens'
import { Distribution, HBars, MonthlyChart } from './charts'

type Tab = 'me' | 'partner' | 'couple'

function Card({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-surface p-4 ${className ?? ''}`}>
      {title && <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-subtle">{title}</h2>}
      {children}
    </section>
  )
}

function Tile({ value, label, i }: { value: string | number; label: string; i: number }) {
  return (
    <motion.div className="rounded-card border border-line bg-surface p-4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
      <p className="text-[1.75rem] font-extrabold leading-none tracking-tight tabular-nums">{value}</p>
      <p className="mt-1.5 text-xs text-muted">{label}</p>
    </motion.div>
  )
}

function PairRow({ p, a, b }: { p: Pair; a: Profile; b: Profile }) {
  return (
    <Link to={`/titulo/${p.title.id}`} className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-white/[0.03]">
      <div className="w-9 shrink-0 overflow-hidden rounded-md"><Poster path={p.title.poster_path} alt={p.title.title} size="w185" /></div>
      <p className="min-w-0 flex-1 truncate text-sm font-medium">{p.title.title}</p>
      <span className="flex items-center gap-1 text-xs tabular-nums"><Avatar src={a.avatar_url} name={a.display_name} color={a.color} size={18} ring={false} /> {formatScore(p.a)}★</span>
      <span className="flex items-center gap-1 text-xs tabular-nums"><Avatar src={b.avatar_url} name={b.display_name} color={b.color} size={18} ring={false} /> {formatScore(p.b)}★</span>
    </Link>
  )
}

export default function StatsPage() {
  const me = useMeData()
  const { data: lib = emptyLibrary, isPending } = useLibrary()
  const [tab, setTab] = useState<Tab>('me')
  const years = useMemo(() => activeYears(lib as StatsInput), [lib])
  const thisYear = new Date().getFullYear()
  const [year, setYear] = useState<number | null>(null)

  const person = tab === 'partner' ? me.partner : tab === 'me' ? me.profile : null
  const personId = person?.id ?? null
  const color = person?.color ?? colors.accent
  const input = lib as StatsInput

  const view = useMemo(() => {
    const subject: Subject = personId ? { kind: 'person', id: personId } : { kind: 'couple' }
    const all = watchEvents(input, subject)
    const events = inYear(all, year)
    const summary = summarize(input, events, subject)
    const chartYear = year ?? thisYear
    const monthly = summarize(input, inYear(all, chartYear), subject).byMonth
    const ratings = personId ? ratingStats(input, personId, year) : null
    return { summary, monthly, chartYear, ratings }
  }, [input, personId, year, thisYear])

  const couple = useMemo(() => {
    if (!me.partner) return null
    const a = { id: me.userId, stats: ratingStats(input, me.userId, year) }
    const b = { id: me.partner.id, stats: ratingStats(input, me.partner.id, year) }
    return { a, b, picky: pickiest(a, b), pair: comparePair(input, me.userId, me.partner.id, year) }
  }, [input, me.userId, me.partner, year])

  const tabs = [
    { value: 'me' as Tab, label: 'Você' },
    ...(me.partner ? [{ value: 'partner' as Tab, label: me.partner.display_name ?? 'Par' }, { value: 'couple' as Tab, label: 'Casal' }] : []),
  ]
  const s = view.summary

  return (
    <Page>
      <PageHeader title="Estatísticas" back />
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-5">
        <Link to="/retrospectiva" className="group relative overflow-hidden rounded-card border border-line p-4" style={{ background: `linear-gradient(120deg, ${me.profile.color}33, ${(me.partner?.color ?? colors.gold)}33)` }}>
          <div className="flex items-center gap-3">
            <Sparkles className="text-gold" size={26} />
            <div className="flex-1">
              <p className="font-bold">Retrospectiva {years[0] ?? thisYear}</p>
              <p className="text-sm text-muted">O ano de vocês em stories, pronto pra compartilhar</p>
            </div>
            <ChevronRight className="text-muted transition-transform group-hover:translate-x-1" />
          </div>
        </Link>

        {tabs.length > 1 && <Segmented value={tab} onChange={setTab} options={tabs} />}
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          <Chip active={year === null} onClick={() => setYear(null)}>Desde sempre</Chip>
          {years.map((y) => (
            <Chip key={y} active={year === y} onClick={() => setYear(y)}>{y}</Chip>
          ))}
        </div>

        {isPending ? (
          <div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 rounded-card" />)}</div>
        ) : s.titles === 0 && !view.ratings?.count ? (
          <EmptyState emoji="📊" title="Ainda sem números" text={tab === 'couple' ? 'Marquem “assistimos juntos” ao registrar uma sessão, ou movam títulos do casal para “Já vi”.' : 'Marque títulos como “Já vi” e dê notas: as estatísticas aparecem aqui.'} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Tile i={0} value={s.titles} label={s.titles === 1 ? 'título visto' : 'títulos vistos'} />
              <Tile i={1} value={formatHours(s.minutes)} label="de tela" />
              <Tile i={2} value={`${s.movies} · ${s.series}`} label="filmes · séries" />
              {tab === 'couple' ? (
                <Tile i={3} value={s.together} label="sessões juntinhos" />
              ) : (
                <Tile i={3} value={view.ratings?.average != null ? `${formatScore(view.ratings.average)}★` : '—'} label={`nota média (${view.ratings?.count ?? 0})`} />
              )}
            </div>

            <Card title={`Por mês em ${view.chartYear}`}>
              <MonthlyChart byMonth={view.monthly} color={color} year={view.chartYear} />
            </Card>

            {s.genres.length > 0 && (
              <Card title="Gêneros favoritos">
                <HBars rows={s.genres.slice(0, 6).map((g) => ({ label: g.name, value: g.count }))} color={color} />
              </Card>
            )}

            {view.ratings && view.ratings.count > 0 && person && (
              <>
                <Card title="Notas">
                  <div className="mb-4 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-3xl font-extrabold tabular-nums">{formatScore(view.ratings.average)}<span className="text-lg text-gold">★</span></p>
                      <p className="text-xs text-muted">média de {tab === 'me' ? 'você' : person.display_name}</p>
                    </div>
                    {view.ratings.tmdbAverage != null && (
                      <div className="text-right">
                        <p className="text-3xl font-extrabold tabular-nums text-muted">{formatScore(Math.round(view.ratings.tmdbAverage * 2) / 2)}<span className="text-lg">★</span></p>
                        <p className="text-xs text-muted">média do TMDB nos mesmos</p>
                      </div>
                    )}
                  </div>
                  {view.ratings.delta != null && Math.abs(view.ratings.delta) >= 0.1 && (
                    <p className="mb-4 rounded-xl bg-white/[0.04] px-3 py-2 text-sm text-muted">
                      {view.ratings.delta < 0
                        ? `${tab === 'me' ? 'Você é' : `${person.display_name} é`} mais exigente que o público: ${formatScore(Math.abs(view.ratings.delta)).replace(/,0$/, '')} estrela a menos, em média.`
                        : `${tab === 'me' ? 'Você é' : `${person.display_name} é`} mais generoso(a) que o público: ${formatScore(view.ratings.delta)} estrela a mais, em média.`}
                    </p>
                  )}
                  <Distribution counts={view.ratings.distribution} color={colors.gold} />
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><Heart size={13} className="fill-accent text-accent" /> {view.ratings.favorites} favoritos</p>
                </Card>

                <Card title="Top 10">
                  <ol className="flex flex-col">
                    {view.ratings.top.map((t, i) => (
                      <li key={t.title.id}>
                        <Link to={`/titulo/${t.title.id}`} className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-white/[0.03]">
                          <span className="w-6 text-center text-lg font-extrabold tabular-nums text-subtle">{i + 1}</span>
                          <div className="w-9 shrink-0 overflow-hidden rounded-md"><Poster path={t.title.poster_path} alt={t.title.title} size="w185" /></div>
                          <p className="min-w-0 flex-1 truncate text-sm font-medium">{t.title.title}</p>
                          {t.favorite && <Heart size={13} className="fill-accent text-accent" aria-label="favorito" />}
                          <Stars value={t.score} size={12} />
                        </Link>
                      </li>
                    ))}
                  </ol>
                </Card>
              </>
            )}
          </>
        )}

        {tab === 'couple' && couple && me.partner && couple.pair.pairs.length > 0 && (
          <>
            <Card title="Quem é mais exigente?">
              <div className="flex flex-col gap-3">
                {[{ p: me.profile, st: couple.a.stats }, { p: me.partner, st: couple.b.stats }].map(({ p, st }) => (
                  <div key={p.id} className="flex items-center gap-3">
                    <Avatar src={p.avatar_url} name={p.display_name} color={p.color} size={32} />
                    <div className="flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold">{p.id === me.userId ? 'Você' : p.display_name}</span>
                        <span className="tabular-nums text-muted">{st.average != null ? `${formatScore(st.average)}★ · ${st.count} notas` : 'sem notas'}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <div className="h-full rounded-full" style={{ width: `${((st.average ?? 0) / 5) * 100}%`, background: p.color }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm text-muted">
                {couple.picky
                  ? <><span className="font-semibold text-fg">{couple.picky.id === me.userId ? 'Você' : me.partner.display_name}</span> é mais exigente: dá {formatScore(couple.picky.gap)} estrela a menos, em média. 🧐</>
                  : 'Empate técnico: vocês avaliam de um jeito bem parecido (ou ainda têm poucas notas).'}
              </p>
            </Card>

            {couple.pair.sintonia != null && (
              <Card>
                <div className="flex items-center gap-4">
                  <p className="text-4xl font-extrabold tabular-nums">{couple.pair.sintonia}%</p>
                  <p className="text-sm text-muted">de sintonia: nos {couple.pair.pairs.length} títulos que os dois avaliaram, as notas ficaram a meia estrela ou menos uma da outra.</p>
                </div>
              </Card>
            )}

            {couple.pair.agreed.length > 0 && (
              <Card title="Mais concordaram 🤝">
                {couple.pair.agreed.map((p) => <PairRow key={p.title.id} p={p} a={me.profile} b={me.partner!} />)}
              </Card>
            )}
            {couple.pair.disagreed.length > 0 && (
              <Card title="Mais discordaram 😅">
                {couple.pair.disagreed.map((p) => <PairRow key={p.title.id} p={p} a={me.profile} b={me.partner!} />)}
              </Card>
            )}
          </>
        )}
      </div>
    </Page>
  )
}
