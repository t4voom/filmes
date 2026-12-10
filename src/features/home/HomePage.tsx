import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BarChart3 } from 'lucide-react'
import { Page } from '@/components/layout/Page'
import { Carousel, CarouselItem } from '@/components/title/Carousel'
import { PosterCard } from '@/components/title/PosterCard'
import { PeopleStack } from '@/components/title/PeopleStack'
import { Button } from '@/components/ui/button'
import { Stars } from '@/components/ui/stars'
import { keys } from '@/data/keys'
import { useMeData } from '@/data/me'
import { emptyLibrary, ownerOf, useLibrary } from '@/data/library'
import { pickSeeds } from '@/lib/recommend'
import { tmdb, type Title, type TmdbItem } from '@/lib/tmdb'
import { ContinueCard } from './ContinueCard'
import { DrawHero } from './DrawHero'

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

function Recommendations({ seed, exclude }: { seed: Title; exclude: Set<string> }) {
  const q = useQuery({
    queryKey: keys.tmdb('recs', seed.id),
    queryFn: () => tmdb.recommendations(seed.media_type, seed.tmdb_id),
    staleTime: 1000 * 60 * 60 * 24,
  })
  const list = (q.data?.results ?? []).filter((r) => !exclude.has(r.id)).slice(0, 15)
  if (q.isError || (!q.isPending && !list.length)) return null
  return (
    <Carousel
      title={
        <>
          Porque vocês curtiram <span className="text-accent">{seed.title}</span>
        </>
      }
      loading={q.isPending}
    >
      {list.map((t) => (
        <CarouselItem key={t.id}>
          <PosterCard t={t} showMeta layoutPrefix={`rec-${seed.id}`} />
        </CarouselItem>
      ))}
    </Carousel>
  )
}

function TmdbRow({ title, queryKey, fn }: { title: string; queryKey: string[]; fn: () => Promise<{ results: TmdbItem[] }> }) {
  const q = useQuery({ queryKey: keys.tmdb(...queryKey), queryFn: fn, staleTime: 1000 * 60 * 60 * 3 })
  if (q.isError) return null
  return (
    <Carousel title={title} loading={q.isPending}>
      {(q.data?.results ?? []).map((t) => (
        <CarouselItem key={t.id}>
          <PosterCard t={t} showMeta layoutPrefix={queryKey.join('-')} />
        </CarouselItem>
      ))}
    </Carousel>
  )
}

export function HomePage() {
  const me = useMeData()
  const { data: lib = emptyLibrary, isPending } = useLibrary()

  const data = useMemo(() => {
    const mine = lib.items.filter((i) => ownerOf(i, me) !== 'partner')
    const continueIds = new Set<string>()
    // séries com progresso + tudo que está "Assistindo" (menos o que já foi visto)
    for (const p of lib.progress) if (p.couple_id || p.user_id === me.userId) continueIds.add(p.title_id)
    for (const i of mine) if (i.status === 'assistindo') continueIds.add(i.title_id)
    for (const i of mine) if (i.status === 'ja_vi') continueIds.delete(i.title_id)
    const continueList = [...continueIds].map((id) => lib.titles[id]).filter((t): t is Title => !!t)

    const couple = lib.items.filter((i) => i.couple_id && i.status === 'quero_ver').map((i) => i.title)
    const personal = lib.items.filter((i) => i.user_id === me.userId && i.status === 'quero_ver').map((i) => i.title)
    const seen = new Set<string>()
    const recent = lib.sessions
      .filter((s) => {
        if (seen.has(s.title_id)) return false
        seen.add(s.title_id)
        return true
      })
      .slice(0, 15)
      .map((s) => ({ t: lib.titles[s.title_id], s }))
      .filter((x) => x.t)
    const people = [me.userId, ...(me.partner ? [me.partner.id] : [])]
    const seeds = pickSeeds(lib.ratings, people)
      .map((id) => lib.titles[id])
      .filter(Boolean)
    const known = new Set(lib.items.map((i) => i.title_id))
    return { continueList, couple, personal, recent, seeds, known }
  }, [lib, me])

  const heroPosters = [...data.couple, ...data.personal, ...Object.values(lib.titles)]
    .filter((t, i, a) => t.poster_path && a.findIndex((x) => x.id === t.id) === i)
    .slice(0, 12)
  const myScore = (id: string) => lib.ratings.find((r) => r.user_id === me.userId && r.title_id === id)?.score

  return (
    <Page>
      <header className="flex items-center justify-between px-5 pb-5 pt-6">
        <div>
          <p className="text-sm text-muted">{greeting()},</p>
          <h1 className="text-title">
            {me.profile.display_name || 'cinéfilo'} {me.profile.emoji}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/estatisticas" aria-label="Estatísticas">
            <Button variant="secondary" size="icon">
              <BarChart3 size={18} />
            </Button>
          </Link>
          <Link to="/config" aria-label="Perfil e configurações" className="rounded-full p-1">
            <PeopleStack people={[me.profile, me.partner]} size={34} />
          </Link>
        </div>
      </header>

      {!me.couple && (
        <Link to="/config" className="mx-5 mb-5 block rounded-card border border-dashed border-line-strong p-4 text-sm text-muted">
          💌 Você ainda não está num casal. <span className="font-semibold text-fg">Convide seu par →</span>
        </Link>
      )}

      {data.continueList.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 px-5 text-heading">Continuar assistindo</h2>
          <div className="no-scrollbar snap-row flex gap-3 overflow-x-auto px-5 pb-2">
            {data.continueList.map((t) => (
              <ContinueCard key={t.id} t={t} />
            ))}
          </div>
        </section>
      )}

      <div className="mb-9">
        <DrawHero posters={heroPosters} />
      </div>

      {me.couple && (data.couple.length > 0 || isPending) && (
        <Carousel title="Lista do casal 💑" to="/listas" loading={isPending}>
          {data.couple.map((t) => (
            <CarouselItem key={t.id}>
              <PosterCard t={t} showMeta />
            </CarouselItem>
          ))}
        </Carousel>
      )}
      {data.personal.length > 0 && (
        <Carousel title="Minha lista" to="/listas">
          {data.personal.map((t) => (
            <CarouselItem key={t.id}>
              <PosterCard t={t} showMeta layoutPrefix="mine" />
            </CarouselItem>
          ))}
        </Carousel>
      )}
      {data.recent.length > 0 && (
        <Carousel title="Assistidos recentemente">
          {data.recent.map(({ t, s }) => (
            <CarouselItem key={t.id}>
              <PosterCard
                t={t}
                layoutPrefix="recent"
                footer={
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span>{new Date(s.watched_on + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                    {myScore(t.id) ? <Stars value={myScore(t.id)} size={9} color={me.profile.color} /> : null}
                  </div>
                }
              />
            </CarouselItem>
          ))}
        </Carousel>
      )}

      {data.seeds.map((seed) => (
        <Recommendations key={seed.id} seed={seed} exclude={data.known} />
      ))}

      <TmdbRow title="Em alta no Brasil 🔥" queryKey={['popular-br', 'movie']} fn={() => tmdb.popular('movie')} />
      <TmdbRow title="Séries em alta" queryKey={['trending', 'tv']} fn={() => tmdb.trending('tv', 'week')} />

      {!isPending && lib.items.length === 0 && (
        <div className="mx-5 rounded-card border border-line bg-surface p-6 text-center">
          <p className="text-3xl">🍿</p>
          <p className="mt-2 font-semibold">Comece adicionando uns filmes</p>
          <p className="mt-1 text-sm text-muted">Use a busca ou toque num pôster em alta para montar as listas de vocês.</p>
          <Link to="/buscar">
            <Button variant="accent" className="mt-4">
              Buscar títulos
            </Button>
          </Link>
        </div>
      )}
    </Page>
  )
}
