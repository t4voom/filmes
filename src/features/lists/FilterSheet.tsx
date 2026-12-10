import { Sheet } from '@/components/ui/sheet'
import { Chip } from '@/components/ui/chip'
import { Segmented } from '@/components/ui/segmented'
import { Button } from '@/components/ui/button'
import { emptyFilters, SORT_LABEL, type Filters, type SortKey } from '@/lib/filters'
import { GENRES, COMMON_PROVIDERS } from '@/lib/tmdb'
import { Check } from 'lucide-react'

const toggle = (arr: number[], v: number) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

export function FilterSheet({
  open,
  onClose,
  filters,
  onChange,
  sort,
  onSort,
  genreIds,
  providerIds,
  providerNames,
}: {
  open: boolean
  onClose: () => void
  filters: Filters
  onChange: (f: Filters) => void
  sort: SortKey
  onSort: (s: SortKey) => void
  genreIds: number[]
  providerIds: number[]
  providerNames: Record<number, string>
}) {
  const label = (title: string) => <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wider text-subtle first:mt-0">{title}</p>
  const decades = [2020, 2010, 2000, 1990, 1980]
  return (
    <Sheet open={open} onClose={onClose} title="Filtrar e ordenar">
      {label('Ordenar por')}
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
          <button key={k} onClick={() => onSort(k)} className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm ${sort === k ? 'border-fg bg-white/5 font-semibold' : 'border-line text-muted'}`}>
            {SORT_LABEL[k]} {sort === k && <Check size={15} />}
          </button>
        ))}
      </div>

      {label('Tipo')}
      <Segmented value={filters.type} onChange={(type) => onChange({ ...filters, type })} options={[{ value: 'all', label: 'Tudo' }, { value: 'movie', label: 'Filmes' }, { value: 'tv', label: 'Séries' }]} />

      {genreIds.length > 0 && (
        <>
          {label('Gênero')}
          <div className="flex flex-wrap gap-2">
            {genreIds.map((g) => (
              <Chip key={g} active={filters.genres.includes(g)} onClick={() => onChange({ ...filters, genres: toggle(filters.genres, g) })}>
                {GENRES[g] ?? g}
              </Chip>
            ))}
          </div>
        </>
      )}

      {providerIds.length > 0 && (
        <>
          {label('Plataforma')}
          <div className="flex flex-wrap gap-2">
            {providerIds.map((p) => (
              <Chip key={p} active={filters.providers.includes(p)} onClick={() => onChange({ ...filters, providers: toggle(filters.providers, p) })}>
                {providerNames[p] ?? COMMON_PROVIDERS.find((c) => c.provider_id === p)?.provider_name ?? `#${p}`}
              </Chip>
            ))}
          </div>
        </>
      )}

      {label('Ano')}
      <div className="flex flex-wrap gap-2">
        <Chip active={!filters.yearMin && !filters.yearMax} onClick={() => onChange({ ...filters, yearMin: null, yearMax: null })}>
          Qualquer
        </Chip>
        {decades.map((d) => (
          <Chip key={d} active={filters.yearMin === d && filters.yearMax === d + 9} onClick={() => onChange({ ...filters, yearMin: d, yearMax: d + 9 })}>
            Anos {String(d).slice(2)}
          </Chip>
        ))}
        <Chip active={filters.yearMax === 1979} onClick={() => onChange({ ...filters, yearMin: null, yearMax: 1979 })}>
          Clássicos
        </Chip>
      </div>

      {label('Duração')}
      <div className="flex flex-wrap gap-2">
        {[
          [null, 'Tanto faz'],
          [90, 'Até 1h30'],
          [120, 'Até 2h'],
          [150, 'Até 2h30'],
        ].map(([v, l]) => (
          <Chip key={String(v)} active={filters.maxRuntime === v} onClick={() => onChange({ ...filters, maxRuntime: v as number | null })}>
            {l}
          </Chip>
        ))}
      </div>

      {label('Nota do TMDB')}
      <div className="flex flex-wrap gap-2">
        {[null, 6, 7, 8].map((v) => (
          <Chip key={String(v)} active={filters.minVote === v} onClick={() => onChange({ ...filters, minVote: v })}>
            {v ? `${v}+ ⭐` : 'Qualquer'}
          </Chip>
        ))}
      </div>

      <div className="mt-8 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => onChange({ ...emptyFilters, query: filters.query })}>
          Limpar
        </Button>
        <Button className="flex-1" onClick={onClose}>
          Ver resultados
        </Button>
      </div>
    </Sheet>
  )
}
