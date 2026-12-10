import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutGrid, List as ListIcon, Plus, Search, SlidersHorizontal, Star } from 'lucide-react'
import { Page, PageHeader } from '@/components/layout/Page'
import { Segmented } from '@/components/ui/segmented'
import { Chip } from '@/components/ui/chip'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { useMeData } from '@/data/me'
import { emptyLibrary, ownerOf, STATUS_LABEL, useLibrary, type ListStatus } from '@/data/library'
import { activeFilterCount } from '@/lib/filters'
import { cn } from '@/lib/utils'
import { FilterSheet } from './FilterSheet'
import { CreateListSheet } from './CreateListSheet'
import { TitleCollection } from './TitleCollection'
import { useListFilters } from './useListFilters'

type Owner = 'couple' | 'me' | 'partner'
const statuses: ListStatus[] = ['quero_ver', 'assistindo', 'ja_vi']

export default function ListsPage() {
  const me = useMeData()
  const { data: lib = emptyLibrary, isPending } = useLibrary()
  const [owner, setOwner] = useState<Owner>(me.couple ? 'couple' : 'me')
  const [status, setStatus] = useState<ListStatus>('quero_ver')
  const [filterOpen, setFilterOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)

  const ownerItems = useMemo(() => lib.items.filter((i) => ownerOf(i, me) === owner), [lib.items, owner, me])
  const counts = useMemo(() => Object.fromEntries(statuses.map((s) => [s, ownerItems.filter((i) => i.status === s).length])) as Record<ListStatus, number>, [ownerItems])
  const titles = useMemo(() => ownerItems.filter((i) => i.status === status).map((i) => i.title), [ownerItems, status])
  const ctx = useMemo(() => {
    const added = new Map(ownerItems.map((i) => [i.title_id, i.created_at]))
    const mine = new Map(lib.ratings.filter((r) => r.user_id === me.userId).map((r) => [r.title_id, r.score]))
    return { addedAt: (id: string) => added.get(id), myRating: (id: string) => mine.get(id) }
  }, [ownerItems, lib.ratings, me.userId])
  const f = useListFilters(titles, ctx)
  const nFilters = activeFilterCount(f.filters)

  const ratingOf = (userId: string | undefined, titleId: string) => lib.ratings.find((r) => r.user_id === userId && r.title_id === titleId)?.score
  const ownerOptions = [
    ...(me.couple ? [{ value: 'couple' as Owner, label: 'Do casal' }] : []),
    { value: 'me' as Owner, label: 'Minhas' },
    ...(me.partner ? [{ value: 'partner' as Owner, label: `${me.partner.display_name}` }] : []),
  ]
  const customLists = lib.customLists

  return (
    <Page>
      <PageHeader
        title="Listas"
        right={
          <Link to="/buscar" aria-label="Buscar títulos">
            <Button variant="secondary" size="icon">
              <Plus size={20} />
            </Button>
          </Link>
        }
      />

      <div className="space-y-4 px-5">
        {ownerOptions.length > 1 && <Segmented value={owner} onChange={setOwner} options={ownerOptions} />}
        {owner === 'partner' && <p className="text-xs text-muted">Lista pessoal de {me.partner?.display_name} — você pode ver, só {me.partner?.display_name} edita.</p>}
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {statuses.map((s) => (
            <Chip key={s} active={status === s} onClick={() => setStatus(s)}>
              {STATUS_LABEL[s]} <span className={cn('tabular-nums', status === s ? 'text-bg/60' : 'text-subtle')}>{counts[s]}</span>
            </Chip>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="flex h-11 flex-1 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-muted focus-within:border-line-strong">
            <Search size={17} />
            <input value={f.filters.query} onChange={(e) => f.setFilters({ ...f.filters, query: e.target.value })} placeholder="Filtrar nesta lista" className="w-full bg-transparent text-[15px] text-fg outline-none placeholder:text-subtle" />
          </label>
          <Button variant="secondary" size="icon" className="relative h-11 w-11" aria-label="Filtros" onClick={() => setFilterOpen(true)}>
            <SlidersHorizontal size={18} />
            {nFilters > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white">{nFilters}</span>}
          </Button>
          <Button variant="secondary" size="icon" className="h-11 w-11" aria-label={f.view === 'grid' ? 'Ver em lista' : 'Ver em grade'} onClick={() => f.setView(f.view === 'grid' ? 'list' : 'grid')}>
            {f.view === 'grid' ? <ListIcon size={18} /> : <LayoutGrid size={18} />}
          </Button>
        </div>
      </div>

      <div className="mt-5">
        {isPending ? (
          <div className="grid grid-cols-3 gap-3 px-5">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-[14px]" />
            ))}
          </div>
        ) : f.result.length ? (
          <TitleCollection
            titles={f.result}
            view={f.view}
            renderSub={
              status === 'ja_vi'
                ? (t) => {
                    const a = ratingOf(me.userId, t.id)
                    const b = ratingOf(me.partner?.id, t.id)
                    if (!a && !b) return null
                    return (
                      <span className="flex items-center gap-2 font-semibold">
                        {a ? (
                          <span className="flex items-center gap-0.5" style={{ color: me.profile.color }}>
                            <Star size={11} className="fill-current" />
                            {a}
                          </span>
                        ) : null}
                        {b ? (
                          <span className="flex items-center gap-0.5" style={{ color: me.partner?.color }}>
                            <Star size={11} className="fill-current" />
                            {b}
                          </span>
                        ) : null}
                      </span>
                    )
                  }
                : undefined
            }
          />
        ) : titles.length ? (
          <EmptyState emoji="🔍" title="Nada com esses filtros" action={<Button variant="secondary" onClick={() => f.setFilters({ ...f.filters, query: '', type: 'all', genres: [], providers: [], yearMin: null, yearMax: null, maxRuntime: null, minVote: null })}>Limpar filtros</Button>} />
        ) : (
          <EmptyState
            emoji={status === 'ja_vi' ? '🎬' : status === 'assistindo' ? '📺' : '🍿'}
            title={status === 'quero_ver' ? 'Lista vazia por enquanto' : status === 'assistindo' ? 'Nada em andamento' : 'Nada assistido ainda'}
            text={owner === 'partner' ? undefined : 'Busque um filme ou série e adicione aqui com um toque.'}
            action={owner !== 'partner' ? <Link to="/buscar"><Button variant="accent">Buscar títulos</Button></Link> : undefined}
          />
        )}
      </div>

      <section className="mt-10 px-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-heading">Listas personalizadas</h2>
          <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Nova
          </Button>
        </div>
        {customLists.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {customLists.map((l) => {
              const posters = l.items.slice(0, 3).map((i) => lib.titles[i.title_id]).filter(Boolean)
              const whose = l.couple_id ? 'Casal' : l.user_id === me.userId ? 'Minha' : me.partner?.display_name
              return (
                <Link key={l.id} to={`/listas/${l.id}`} className="group relative overflow-hidden rounded-card border border-line p-4 transition-transform active:scale-[0.98]" style={{ background: `linear-gradient(145deg, ${l.color}33, #111114 70%)` }}>
                  <div className="text-3xl">{l.emoji}</div>
                  <p className="mt-3 line-clamp-1 font-semibold">{l.name}</p>
                  <p className="text-xs text-muted">
                    {whose} · {l.items.length} {l.items.length === 1 ? 'título' : 'títulos'}
                  </p>
                  <div className="absolute -right-3 top-3 flex -space-x-6 opacity-70 transition-opacity group-hover:opacity-100">
                    {posters.map((t, i) => (
                      <img key={t.id} src={`https://image.tmdb.org/t/p/w92${t.poster_path}`} alt="" className="h-14 w-10 rounded-md border border-line object-cover shadow-lg" style={{ transform: `rotate(${(i - 1) * 8}deg)` }} loading="lazy" />
                    ))}
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <button onClick={() => setCreateOpen(true)} className="w-full rounded-card border border-dashed border-line-strong p-6 text-center text-sm text-muted">
            Crie listas como “Noite de terror 👻” ou “Pra ver no Natal 🎄”
          </button>
        )}
      </section>

      <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} filters={f.filters} onChange={f.setFilters} sort={f.sort} onSort={f.setSort} {...f.options} />
      {createOpen && <CreateListSheet open={createOpen} onClose={() => setCreateOpen(false)} />}
    </Page>
  )
}
