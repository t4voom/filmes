import { useSyncExternalStore } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Title } from '@/lib/tmdb'
import type { Tables } from '@/types/database'
import { keys } from './keys'

export type ActivityRow = Tables<'activity'> & { title: Title | null }

const PAGE = 30

export function useActivity() {
  return useInfiniteQuery({
    queryKey: keys.activity,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      let q = supabase.from('activity').select('*, title:titles(*)').order('created_at', { ascending: false }).limit(PAGE)
      if (pageParam) q = q.lt('created_at', pageParam)
      const { data, error } = await q
      if (error) throw error
      return data as unknown as ActivityRow[]
    },
    getNextPageParam: (last) => (last.length < PAGE ? null : last[last.length - 1].created_at),
  })
}

/** Data da atividade mais recente do par (para o pontinho de novidade na navegação). */
export function useLatestPartnerActivity(partnerId: string | null | undefined) {
  return useQuery({
    queryKey: [...keys.activity, 'latest', partnerId],
    enabled: !!partnerId,
    queryFn: async () => {
      const { data, error } = await supabase.from('activity').select('created_at').eq('actor_id', partnerId!).order('created_at', { ascending: false }).limit(1)
      if (error) throw error
      return data[0]?.created_at ?? null
    },
  })
}

/* "visto por último" no localStorage, reativo entre componentes */
const listeners = new Set<() => void>()
const seenKey = (uid: string) => `pipoca-feed-seen-${uid}`
export function markFeedSeen(uid: string) {
  localStorage.setItem(seenKey(uid), new Date().toISOString())
  listeners.forEach((l) => l())
}
export function useFeedSeen(uid: string) {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => localStorage.getItem(seenKey(uid)),
  )
}
