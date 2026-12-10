import { useMemo, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMeData } from '@/data/me'
import { emptyLibrary, ownerOf, useLibrary, useLibraryActions } from '@/data/library'
import { buildPool, defaultDrawFilters, filterPool, type DrawFilters } from '@/lib/draw'
import type { ProviderInfo, Title } from '@/lib/tmdb'
import { toast } from '@/components/ui/toast'

// Filtros do sorteio compartilhados entre Sorteio, Duelo e Match (guardados na sessão)
const KEY = 'pipoca-draw-filters'
let state: DrawFilters = (() => {
  try {
    return { ...defaultDrawFilters, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }
  } catch {
    return defaultDrawFilters
  }
})()
const listeners = new Set<() => void>()

export function setDrawFilters(next: DrawFilters) {
  state = next
  sessionStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

export function useDrawFilters() {
  const filters = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
  return [filters, setDrawFilters] as const
}

/** Pote do sorteio já filtrado + opções disponíveis para os filtros. */
export function useDrawPool() {
  const me = useMeData()
  const { data: lib = emptyLibrary, isPending } = useLibrary()
  const [filters] = useDrawFilters()
  return useMemo(() => {
    const entries = lib.items.map((i) => ({ title: i.title, status: i.status, owner: ownerOf(i, me) }))
    const base = buildPool(entries, me.couple ? filters.source : filters.source === 'couple' ? 'mine' : filters.source)
    const pool = filterPool(base, filters)
    const genres = new Map<number, string>()
    const providers = new Map<number, string>()
    for (const t of base) {
      t.genre_ids.forEach((g, i) => genres.set(g, t.genres[i] ?? String(g)))
      for (const p of (t.providers_data as unknown as ProviderInfo[]) ?? []) if (t.providers.includes(p.provider_id)) providers.set(p.provider_id, p.provider_name)
    }
    return { base, pool, filters, genres: [...genres.entries()], providers: [...providers.entries()], isPending }
  }, [lib.items, me, filters, isPending])
}

/** "Bora assistir": coloca o título em Assistindo nas listas que posso editar (ou adiciona). */
export function useStartWatching() {
  const me = useMeData()
  const { data: lib = emptyLibrary } = useLibrary()
  const { add, update } = useLibraryActions()
  const navigate = useNavigate()
  return (t: Title) => {
    const editable = lib.items.filter((i) => i.title_id === t.id && (i.couple_id || i.user_id === me.userId))
    if (editable.length) editable.forEach((e) => update.mutate({ id: e.id, status: 'assistindo' }, { onError: toast.error }))
    else add.mutate({ item: t, scope: me.couple ? 'couple' : 'me', status: 'assistindo' }, { onError: toast.error })
    toast.success('Bom filme! 🍿 Movido para “Assistindo”')
    navigate(`/titulo/${t.id}`)
  }
}
