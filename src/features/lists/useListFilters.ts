import { useMemo, useState } from 'react'
import { applyFilters, emptyFilters, type Filters, type SortKey } from '@/lib/filters'
import type { ProviderInfo, Title } from '@/lib/tmdb'

/** Estado de filtros/ordenação + opções disponíveis a partir dos títulos da lista. */
export function useListFilters(titles: Title[], ctx: { addedAt?: (id: string) => string | undefined; myRating?: (id: string) => number | null | undefined }) {
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [sort, setSort] = useState<SortKey>('added')
  const [view, setViewState] = useState<'grid' | 'list'>(() => (localStorage.getItem('pipoca-view') as 'grid' | 'list') || 'grid')
  const setView = (v: 'grid' | 'list') => {
    localStorage.setItem('pipoca-view', v)
    setViewState(v)
  }

  const options = useMemo(() => {
    const genres = new Map<number, number>()
    const providerNames: Record<number, string> = {}
    for (const t of titles) {
      for (const g of t.genre_ids) genres.set(g, (genres.get(g) ?? 0) + 1)
      for (const p of (t.providers_data as unknown as ProviderInfo[]) ?? []) if (t.providers.includes(p.provider_id)) providerNames[p.provider_id] = p.provider_name
    }
    return {
      genreIds: [...genres.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g),
      providerIds: Object.keys(providerNames).map(Number),
      providerNames,
    }
  }, [titles])

  const result = useMemo(() => applyFilters(titles, filters, sort, ctx), [titles, filters, sort, ctx])
  return { filters, setFilters, sort, setSort, view, setView, result, options }
}
