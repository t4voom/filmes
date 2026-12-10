import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Json, Tables } from '@/types/database'
import { keys } from './keys'
import type { Me } from './me'

export type SwipeSession = Tables<'swipe_sessions'>
export type SwipeVote = Tables<'swipe_votes'>
export interface SessionData {
  session: SwipeSession
  votes: SwipeVote[]
  matches: string[]
}

export function useActiveSwipeSessions(enabled = true) {
  return useQuery({
    queryKey: ['swipe-sessions'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from('swipe_sessions').select('*').eq('status', 'ativa').order('created_at', { ascending: false }).limit(5)
      if (error) throw error
      return data
    },
    refetchInterval: 15_000,
  })
}

export function useCreateSwipeSession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ titleIds, filters, source }: { titleIds: string[]; filters: Json; source: string }) => {
      const me = qc.getQueryData<Me>(keys.me)!
      const { data, error } = await supabase
        .from('swipe_sessions')
        .insert({ couple_id: me.couple!.id, created_by: me.userId, title_ids: titleIds, filters, source })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['swipe-sessions'] }),
  })
}

/** Sessão + votos + matches, com Realtime (e uma checagem periódica de segurança). */
export function useSwipeSession(id: string | undefined) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: keys.swipe(id ?? ''),
    enabled: !!id,
    refetchInterval: 5000,
    queryFn: async (): Promise<SessionData> => {
      const [s, v, m] = await Promise.all([
        supabase.from('swipe_sessions').select('*').eq('id', id!).single(),
        supabase.from('swipe_votes').select('*').eq('session_id', id!),
        supabase.from('swipe_matches').select('*').eq('session_id', id!).order('created_at'),
      ])
      if (s.error) throw s.error
      if (v.error) throw v.error
      if (m.error) throw m.error
      return { session: s.data, votes: v.data, matches: m.data.map((x) => x.title_id) }
    },
  })

  useEffect(() => {
    if (!id) return
    const key = keys.swipe(id)
    const channel = supabase
      .channel(`swipe-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'swipe_votes', filter: `session_id=eq.${id}` }, (payload) => {
        const vote = payload.new as SwipeVote
        qc.setQueryData<SessionData>(key, (d) =>
          d && !d.votes.some((x) => x.user_id === vote.user_id && x.title_id === vote.title_id) ? { ...d, votes: [...d.votes, vote] } : d,
        )
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'swipe_matches', filter: `session_id=eq.${id}` }, (payload) => {
        const t = (payload.new as { title_id: string }).title_id
        qc.setQueryData<SessionData>(key, (d) => (d && !d.matches.includes(t) ? { ...d, matches: [...d.matches, t] } : d))
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'swipe_sessions', filter: `id=eq.${id}` }, (payload) => {
        qc.setQueryData<SessionData>(key, (d) => (d ? { ...d, session: payload.new as SwipeSession } : d))
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, qc])

  return query
}

export function useSwipeActions(id: string) {
  const qc = useQueryClient()
  const key = keys.swipe(id)
  const vote = useMutation({
    mutationFn: async ({ titleId, liked }: { titleId: string; liked: boolean }) => {
      const me = qc.getQueryData<Me>(keys.me)!
      const { error } = await supabase.from('swipe_votes').insert({ session_id: id, user_id: me.userId, title_id: titleId, liked })
      if (error && error.code !== '23505') throw error
    },
    onMutate: ({ titleId, liked }) => {
      const me = qc.getQueryData<Me>(keys.me)!
      qc.setQueryData<SessionData>(key, (d) =>
        d ? { ...d, votes: [...d.votes, { session_id: id, user_id: me.userId, title_id: titleId, liked, created_at: new Date().toISOString() }] } : d,
      )
    },
  })
  const end = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('swipe_sessions').update({ status: 'encerrada', ended_at: new Date().toISOString() }).eq('id', id)
      if (error) throw error
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key })
      qc.invalidateQueries({ queryKey: ['swipe-sessions'] })
    },
  })
  return { vote, end }
}
