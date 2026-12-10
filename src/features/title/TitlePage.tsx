import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ChevronLeft, Clapperboard, Plus, Share2, Star } from 'lucide-react'
import { Page } from '@/components/layout/Page'
import { Backdrop, Poster } from '@/components/title/Poster'
import { Carousel, CarouselItem } from '@/components/title/Carousel'
import { PosterCard } from '@/components/title/PosterCard'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { toast } from '@/components/ui/toast'
import { keys } from '@/data/keys'
import { useMeData } from '@/data/me'
import { emptyLibrary, entriesFor, ownerOf, STATUS_LABEL, useLibrary } from '@/data/library'
import { usePosterColor } from '@/hooks/usePosterColor'
import { formatRuntime } from '@/lib/filters'
import { errorMessage } from '@/lib/errors'
import { img, parseTitleId, tmdb, type ProviderInfo } from '@/lib/tmdb'
import { AddToListSheet } from '@/features/lists/AddToListSheet'
import { TrailerSheet } from './TrailerSheet'
import { WhereToWatch } from './WhereToWatch'
import { TitleExtras, useWatchedFlow } from './TitleExtras'

export default function TitlePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const me = useMeData()
  const parsed = parseTitleId(id)
  const { data: lib = emptyLibrary } = useLibrary()
  const details = useQuery({
    queryKey: keys.title(id),
    queryFn: () => tmdb.details(parsed!.type, parsed!.tmdbId),
    enabled: !!parsed,
    staleTime: 1000 * 60 * 60 * 12,
  })
  const title = details.data?.title ?? lib.titles[id]
  const tint = usePosterColor(title?.poster_path)
  const [sheet, setSheet] = useState(false)
  const [trailer, setTrailer] = useState(false)
  const watched = useWatchedFlow(title ?? null)

  if (!parsed) return <EmptyState emoji="🤔" title="Título inválido" />
  if (!title) {
    return (
      <Page bare>
        {details.isError ? (
          <div className="pt-safe">
            <EmptyState emoji="🎞️" title="Não deu para carregar" text={errorMessage(details.error)} action={<Button onClick={() => details.refetch()}>Tentar de novo</Button>} />
          </div>
        ) : (
          <>
            <Skeleton className="h-[52vh] w-full rounded-none" />
            <div className="space-y-3 px-5 pt-6">
              <Skeleton className="h-9 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </div>
          </>
        )}
      </Page>
    )
  }

  const entries = entriesFor(lib, id)
  const providers = (title.providers_data as unknown as ProviderInfo[]) ?? []
  const ours = [...new Set([...(me.profile.providers ?? []), ...(me.partner?.providers ?? [])])]
  const meta = [
    title.release_year,
    title.media_type === 'tv' ? (title.number_of_seasons ? `${title.number_of_seasons} temporada${title.number_of_seasons > 1 ? 's' : ''}` : 'Série') : formatRuntime(title.runtime),
    details.data?.certification ? <span className="rounded-md border border-white/30 px-1.5 text-xs font-semibold leading-5">{details.data.certification}</span> : null,
  ].filter(Boolean)
  const credit = details.data?.directors.length ? `Direção: ${details.data.directors.join(', ')}` : details.data?.creators.length ? `Criação: ${details.data.creators.join(', ')}` : null

  return (
    <Page bare className="relative">
      {/* brilho da cor do pôster atrás de tudo */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[120vh] transition-colors duration-700" style={{ background: tint ? `radial-gradient(120% 70% at 50% 0%, rgb(${tint} / 0.55), transparent 70%)` : undefined }} />

      <div className="relative">
        <Backdrop path={title.backdrop_path ?? title.poster_path} alt="" className="h-[56vh] max-h-[560px] min-h-[320px] w-full" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, rgb(8 8 10 / 0.35) 0%, transparent 25%, ${tint ? `rgb(${tint} / 0.25)` : 'transparent'} 60%, #08080a 100%)` }} />
        <div className="absolute inset-x-0 top-0 flex justify-between px-4 pt-safe">
          <Button variant="glass" size="icon" className="mt-3" aria-label="Voltar" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}>
            <ChevronLeft size={22} />
          </Button>
          <Button
            variant="glass"
            size="icon"
            className="mt-3"
            aria-label="Compartilhar"
            onClick={async () => {
              const url = `https://www.themoviedb.org/${title.media_type}/${title.tmdb_id}`
              try {
                if (navigator.share) await navigator.share({ title: title.title, url })
                else {
                  await navigator.clipboard.writeText(url)
                  toast.success('Link copiado')
                }
              } catch {
                /* cancelado */
              }
            }}
          >
            <Share2 size={18} />
          </Button>
        </div>
      </div>

      <div className="relative mx-auto -mt-40 max-w-4xl px-5">
        <div className="flex items-end gap-4">
          <motion.div layoutId={`poster-${id}`} className="w-[112px] shrink-0 overflow-hidden rounded-2xl border border-line-strong shadow-[0_24px_60px_-12px_rgba(0,0,0,0.9)] sm:w-[160px]">
            <Poster path={title.poster_path} alt={title.title} size="w500" eager />
          </motion.div>
          <div className="min-w-0 pb-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">{title.media_type === 'tv' ? 'Série' : 'Filme'}</p>
            <h1 className="mt-1 text-[1.85rem] font-extrabold leading-[1.02] tracking-[-0.03em] text-balance sm:text-display">{title.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-white/70">
              {meta.map((m, i) => (
                <span key={i} className="flex items-center gap-2">
                  {i > 0 && <span className="text-white/30">•</span>}
                  {m}
                </span>
              ))}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {title.vote_average ? (
            <span className="flex h-8 items-center gap-1.5 rounded-full bg-gold/15 px-3 text-sm font-bold text-gold">
              <Star size={14} className="fill-gold" /> {title.vote_average.toFixed(1)} <span className="font-medium text-gold/60">TMDB</span>
            </span>
          ) : null}
          {title.genres.map((g) => (
            <span key={g} className="flex h-8 items-center rounded-full border border-line bg-white/[0.04] px-3 text-sm text-muted">
              {g}
            </span>
          ))}
        </div>

        <div className="mt-5 flex gap-2">
          <Button variant={entries.length ? 'secondary' : 'accent'} size="lg" className="flex-1" onClick={() => setSheet(true)}>
            {entries.length ? (
              <span className="truncate">
                {entries
                  .filter((e) => ownerOf(e, me) !== 'partner')
                  .map((e) => `${ownerOf(e, me) === 'couple' ? 'Casal' : 'Minha'} · ${STATUS_LABEL[e.status]}`)
                  .join('  |  ') || 'Adicionar'}
              </span>
            ) : (
              <>
                <Plus size={20} /> Adicionar
              </>
            )}
          </Button>
          {title.trailer_key && (
            <Button variant="glass" size="lg" onClick={() => setTrailer(true)} aria-label="Ver trailer">
              <Clapperboard size={20} /> Trailer
            </Button>
          )}
        </div>

        <TitleExtras title={title} watched={watched} />

        <section className="mt-8">
          {details.data?.tagline && <p className="mb-2 text-lg font-semibold italic text-white/80">“{details.data.tagline}”</p>}
          <p className="leading-relaxed text-white/75">{title.overview ?? 'Sem sinopse em português ainda.'}</p>
          {credit && <p className="mt-3 text-sm text-subtle">{credit}</p>}
        </section>

        <section className="mt-8">
          <h2 className="mb-3 text-heading">Onde assistir</h2>
          <WhereToWatch providers={providers} ours={ours} link={details.data?.providers_link} />
        </section>
      </div>

      {details.data?.cast.length ? (
        <div className="mx-auto mt-10 max-w-4xl">
          <Carousel title="Elenco" itemWidth="w-[84px]">
            {details.data.cast.map((c) => (
              <CarouselItem key={c.id} width="w-[84px]">
                <div className="text-center">
                  <div className="mx-auto h-[72px] w-[72px] overflow-hidden rounded-full bg-surface-2">
                    {c.profile_path ? <img src={img(c.profile_path, 'w185')!} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xl font-bold text-subtle">{c.name[0]}</div>}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs font-semibold">{c.name}</p>
                  {c.character && <p className="line-clamp-1 text-[11px] text-subtle">{c.character}</p>}
                </div>
              </CarouselItem>
            ))}
          </Carousel>
        </div>
      ) : null}

      {details.data?.recommendations.length ? (
        <div className="mx-auto max-w-4xl">
          <Carousel title="Se vocês curtiram, vejam também">
            {details.data.recommendations.map((r) => (
              <CarouselItem key={r.id}>
                <PosterCard t={r} showMeta layoutPrefix="rec" />
              </CarouselItem>
            ))}
          </Carousel>
        </div>
      ) : null}

      <AddToListSheet item={title} open={sheet} onClose={() => setSheet(false)} onWatched={(scope) => { setSheet(false); watched.open(scope) }} />
      <TrailerSheet videoKey={title.trailer_key} title={title.title} open={trailer} onClose={() => setTrailer(false)} />
    </Page>
  )
}
