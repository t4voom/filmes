import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Plus, Search, X } from 'lucide-react'
import { Page } from '@/components/layout/Page'
import { PosterCard } from '@/components/title/PosterCard'
import { Chip } from '@/components/ui/chip'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { keys } from '@/data/keys'
import { emptyLibrary, useLibrary } from '@/data/library'
import { useDebounce } from '@/hooks/useDebounce'
import { errorMessage } from '@/lib/errors'
import { tmdb, type TmdbItem } from '@/lib/tmdb'
import { AddToListSheet } from '@/features/lists/AddToListSheet'

const QUICK_GENRES: { label: string; type: 'movie' | 'tv'; genres: number[] }[] = [
  { label: '😂 Comédia', type: 'movie', genres: [35] },
  { label: '💘 Romance', type: 'movie', genres: [10749] },
  { label: '😱 Terror', type: 'movie', genres: [27] },
  { label: '🔪 Suspense', type: 'movie', genres: [53] },
  { label: '🚀 Ficção', type: 'movie', genres: [878] },
  { label: '🎨 Animação', type: 'movie', genres: [16] },
  { label: '📺 Séries de drama', type: 'tv', genres: [18] },
  { label: '🕵️ Séries de mistério', type: 'tv', genres: [9648] },
]

export default function SearchPage() {
  const [q, setQ] = useState('')
  const [genre, setGenre] = useState<(typeof QUICK_GENRES)[number] | null>(null)
  const [adding, setAdding] = useState<TmdbItem | null>(null)
  const query = useDebounce(q.trim(), 350)
  const { data: lib = emptyLibrary } = useLibrary()
  const inLists = new Set(lib.items.map((i) => i.title_id))

  const search = useQuery({ queryKey: keys.tmdb('search', query), queryFn: () => tmdb.search(query), enabled: query.length >= 2, staleTime: 1000 * 60 * 30 })
  const browse = useQuery({
    queryKey: keys.tmdb('browse', genre?.label ?? 'trending'),
    queryFn: () => (genre ? tmdb.discover({ type: genre.type, genres: genre.genres }) : tmdb.trending('all', 'week')),
    enabled: query.length < 2,
    staleTime: 1000 * 60 * 60,
  })
  const active = query.length >= 2 ? search : browse
  const results = active.data?.results ?? []

  return (
    <Page>
      <div className="sticky top-0 z-30 bg-bg/85 px-5 pb-3 pt-safe backdrop-blur-xl">
        <h1 className="pb-3 pt-5 text-title">Buscar</h1>
        <label className="flex h-12 items-center gap-3 rounded-full border border-line bg-surface-2 px-4 focus-within:border-line-strong">
          <Search size={19} className="text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filmes e séries…"
            enterKeyHint="search"
            className="w-full bg-transparent text-base outline-none placeholder:text-subtle"
            aria-label="Buscar filmes e séries"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="Limpar busca" className="text-muted">
              <X size={18} />
            </button>
          )}
        </label>
        {query.length < 2 && (
          <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
            <Chip active={!genre} onClick={() => setGenre(null)}>🔥 Em alta</Chip>
            {QUICK_GENRES.map((g) => (
              <Chip key={g.label} active={genre?.label === g.label} onClick={() => setGenre(g)}>
                {g.label}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2 px-5">
        {active.isError ? (
          <EmptyState emoji="📡" title="Não deu para buscar" text={errorMessage(active.error)} action={<Button onClick={() => active.refetch()}>Tentar de novo</Button>} />
        ) : active.isFetching && !results.length ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="aspect-[2/3] rounded-[14px]" />)}
          </div>
        ) : query.length >= 2 && !results.length ? (
          <EmptyState emoji="🤷" title={`Nada encontrado para “${query}”`} text="Tente o nome original ou outra grafia." />
        ) : (
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6">
            {results.map((t) => (
              <div key={t.id} className="relative">
                <PosterCard t={t} showMeta layoutPrefix="poster" />
                <button
                  onClick={() => setAdding(t)}
                  aria-label={inLists.has(t.id) ? `${t.title} já está numa lista` : `Adicionar ${t.title}`}
                  className={`absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 shadow-lg backdrop-blur-md transition-transform active:scale-90 ${inLists.has(t.id) ? 'bg-success text-black' : 'bg-black/55 text-white'}`}
                >
                  {inLists.has(t.id) ? <Check size={16} strokeWidth={3} /> : <Plus size={18} strokeWidth={2.5} />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <AddToListSheet item={adding} open={!!adding} onClose={() => setAdding(null)} />
    </Page>
  )
}
