import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { tmdb, type Title, type TmdbItem } from '@/lib/tmdb'
import type { Enums, Tables } from '@/types/database'
import { keys } from './keys'
import { useMe, type Me } from './me'

export type ListStatus = Enums<'list_status'>
export type Scope = 'me' | 'couple'
export type ListItem = Tables<'list_items'> & { title: Title }
export type Rating = Tables<'ratings'>
export type WatchSession = Tables<'watch_sessions'>
export type Progress = Tables<'series_progress'>
export type CustomList = Tables<'custom_lists'> & { items: Tables<'custom_list_items'>[] }

export interface Library {
  items: ListItem[]
  ratings: Rating[]
  sessions: WatchSession[]
  progress: Progress[]
  customLists: CustomList[]
  titles: Record<string, Title>
}

export const STATUS_LABEL: Record<ListStatus, string> = { quero_ver: 'Quero ver', assistindo: 'Assistindo', ja_vi: 'Já vi' }
export const STATUS_EMOJI: Record<ListStatus, string> = { quero_ver: '🍿', assistindo: '▶️', ja_vi: '✅' }

async function fetchLibrary(): Promise<Library> {
  const [items, ratings, sessions, progress, lists] = await Promise.all([
    supabase.from('list_items').select('*, title:titles(*)').order('created_at', { ascending: false }),
    supabase.from('ratings').select('*, title:titles(*)'),
    supabase.from('watch_sessions').select('*, title:titles(*)').order('watched_on', { ascending: false }),
    supabase.from('series_progress').select('*, title:titles(*)').order('updated_at', { ascending: false }),
    supabase.from('custom_lists').select('*, items:custom_list_items(*, title:titles(*))').order('created_at'),
  ])
  for (const r of [items, ratings, sessions, progress, lists]) if (r.error) throw r.error

  const titles: Record<string, Title> = {}
  const strip = <T extends { title?: Title | null }>(rows: T[]) =>
    rows.map((row) => {
      const { title, ...rest } = row
      if (title) titles[title.id] = title
      return rest
    })
  const listsRaw = (lists.data ?? []) as unknown as (Tables<'custom_lists'> & { items: (Tables<'custom_list_items'> & { title: Title })[] })[]
  return {
    items: ((items.data ?? []) as unknown as ListItem[]).filter((i) => {
      if (i.title) titles[i.title.id] = i.title
      return !!i.title
    }),
    ratings: strip((ratings.data ?? []) as unknown as (Rating & { title: Title })[]) as Rating[],
    sessions: strip((sessions.data ?? []) as unknown as (WatchSession & { title: Title })[]) as WatchSession[],
    progress: strip((progress.data ?? []) as unknown as (Progress & { title: Title })[]) as Progress[],
    customLists: listsRaw.map((l) => ({ ...l, items: strip(l.items) as Tables<'custom_list_items'>[] })),
    titles,
  }
}

export function useLibrary() {
  const { data: me } = useMe()
  return useQuery({ queryKey: keys.library, queryFn: fetchLibrary, enabled: !!me })
}

export const emptyLibrary: Library = { items: [], ratings: [], sessions: [], progress: [], customLists: [], titles: {} }

// ---------------------------------------------------------------------
// Seletores
// ---------------------------------------------------------------------

export function ownerOf(item: { user_id: string | null; couple_id: string | null }, me: Me): 'me' | 'couple' | 'partner' {
  if (item.couple_id) return 'couple'
  return item.user_id === me.userId ? 'me' : 'partner'
}

/** Entradas do título nas listas que vejo (minha, do casal, do par). */
export function entriesFor(lib: Library, titleId: string) {
  return lib.items.filter((i) => i.title_id === titleId)
}

export function ownerFields(scope: Scope, me: Me) {
  if (scope === 'couple') {
    if (!me.couple) throw new Error('Você ainda não está em um casal.')
    return { user_id: null, couple_id: me.couple.id }
  }
  return { user_id: me.userId, couple_id: null }
}

/** Garante que o título existe em public.titles (a Edge Function busca no TMDB). */
async function ensureTitle(qc: ReturnType<typeof useQueryClient>, item: TmdbItem | Title): Promise<Title> {
  const lib = qc.getQueryData<Library>(keys.library)
  const known = lib?.titles[item.id]
  if (known) return known
  if ('genres' in item && 'seasons' in item) return item as Title
  const [row] = await tmdb.ensure([item.id])
  if (!row) throw new Error('Não foi possível carregar esse título do TMDB.')
  return row
}

// ---------------------------------------------------------------------
// Mutações
// ---------------------------------------------------------------------

export function useLibraryActions() {
  const qc = useQueryClient()
  const me = qc.getQueryData<Me>(keys.me)

  const patch = (fn: (lib: Library) => Library) => {
    const prev = qc.getQueryData<Library>(keys.library)
    if (prev) qc.setQueryData(keys.library, fn(prev))
    return { prev }
  }
  const rollback = (_e: unknown, _v: unknown, ctx?: { prev?: Library }) => ctx?.prev && qc.setQueryData(keys.library, ctx.prev)
  const settle = () => qc.invalidateQueries({ queryKey: keys.library })

  const add = useMutation({
    mutationFn: async ({ item, scope, status = 'quero_ver' }: { item: TmdbItem | Title; scope: Scope; status?: ListStatus }) => {
      const title = await ensureTitle(qc, item)
      const owner = ownerFields(scope, me!)
      const { data, error } = await supabase.from('list_items').insert({ title_id: title.id, status, ...owner }).select('*, title:titles(*)').single()
      if (error) throw error
      return data as unknown as ListItem
    },
    onSuccess: (row) => patch((lib) => ({ ...lib, items: [row, ...lib.items.filter((i) => i.id !== row.id)], titles: { ...lib.titles, [row.title.id]: row.title } })),
    onSettled: settle,
  })

  const update = useMutation({
    mutationFn: async ({ id, status, scope }: { id: string; status?: ListStatus; scope?: Scope }) => {
      const changes: { status?: ListStatus; user_id?: string | null; couple_id?: string | null } = {}
      if (status) changes.status = status
      if (scope) Object.assign(changes, ownerFields(scope, me!))
      const { error } = await supabase.from('list_items').update(changes).eq('id', id)
      if (error) throw error
    },
    onMutate: ({ id, status, scope }) =>
      patch((lib) => ({
        ...lib,
        items: lib.items.map((i) => (i.id === id ? { ...i, ...(status ? { status } : {}), ...(scope ? ownerFields(scope, me!) : {}) } : i)),
      })),
    onError: rollback,
    onSettled: settle,
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('list_items').delete().eq('id', id)
      if (error) throw error
    },
    onMutate: (id) => patch((lib) => ({ ...lib, items: lib.items.filter((i) => i.id !== id) })),
    onError: rollback,
    onSettled: settle,
  })

  const createList = useMutation({
    mutationFn: async ({ name, emoji, color, scope }: { name: string; emoji: string; color: string; scope: Scope }) => {
      const { data, error } = await supabase.from('custom_lists').insert({ name, emoji, color, ...ownerFields(scope, me!) }).select().single()
      if (error) throw error
      return data
    },
    onSettled: settle,
  })

  const updateList = useMutation({
    mutationFn: async ({ id, ...changes }: { id: string; name?: string; emoji?: string; color?: string }) => {
      const { error } = await supabase.from('custom_lists').update(changes).eq('id', id)
      if (error) throw error
    },
    onSettled: settle,
  })

  const deleteList = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('custom_lists').delete().eq('id', id)
      if (error) throw error
    },
    onMutate: (id) => patch((lib) => ({ ...lib, customLists: lib.customLists.filter((l) => l.id !== id) })),
    onError: rollback,
    onSettled: settle,
  })

  const toggleInList = useMutation({
    mutationFn: async ({ listId, item, on }: { listId: string; item: TmdbItem | Title; on: boolean }) => {
      if (on) {
        const title = await ensureTitle(qc, item)
        const { error } = await supabase.from('custom_list_items').insert({ list_id: listId, title_id: title.id })
        if (error && error.code !== '23505') throw error
      } else {
        const { error } = await supabase.from('custom_list_items').delete().eq('list_id', listId).eq('title_id', item.id)
        if (error) throw error
      }
    },
    onMutate: ({ listId, item, on }) =>
      patch((lib) => ({
        ...lib,
        customLists: lib.customLists.map((l) =>
          l.id !== listId
            ? l
            : { ...l, items: on ? [...l.items, { list_id: listId, title_id: item.id, added_by: me?.userId ?? null, created_at: new Date().toISOString() }] : l.items.filter((i) => i.title_id !== item.id) },
        ),
      })),
    onError: rollback,
    onSettled: settle,
  })

  return { add, update, remove, createList, updateList, deleteList, toggleInList }
}
