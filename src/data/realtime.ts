import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { keys } from './keys'
import { toast } from '@/components/ui/toast'

/**
 * Uma assinatura Realtime para o app inteiro: qualquer mudança nas tabelas do casal
 * (feita pelo par em outro celular) invalida o cache e a tela atualiza sozinha.
 * O Supabase só entrega eventos de linhas que o RLS deixa a pessoa ver.
 */
export function useRealtimeSync(userId: string | undefined, coupleId: string | null | undefined) {
  const qc = useQueryClient()
  useEffect(() => {
    if (!userId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const pending = new Set<string>()
    const flush = () => {
      for (const k of pending) qc.invalidateQueries({ queryKey: [k] })
      pending.clear()
    }
    const bump = (key: readonly unknown[]) => {
      pending.add(key[0] as string)
      clearTimeout(timer)
      timer = setTimeout(flush, 250)
    }
    const channel = supabase.channel(`sync-${userId}`)
    const libraryTables = ['list_items', 'ratings', 'watch_sessions', 'series_progress', 'custom_lists', 'custom_list_items'] as const
    for (const table of libraryTables) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => bump(keys.library))
    }
    channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity' }, () => bump(keys.activity))
    channel.on('postgres_changes', { event: '*', schema: 'public', table: 'couple_members' }, () => {
      bump(keys.me)
      bump(keys.library)
    })
    channel.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, () => bump(keys.me))
    // o par começou um Match: avisa com atalho para entrar
    channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'swipe_sessions' }, (payload) => {
      const s = payload.new as { id: string; created_by: string | null }
      bump(['swipe-sessions'])
      if (s.created_by && s.created_by !== userId && !window.location.hash.includes(s.id)) {
        toast.success('Seu par começou um Match! 💘', { label: 'Entrar', onClick: () => (window.location.hash = `#/sortear/match/${s.id}`) })
      }
    })
    channel.subscribe()
    return () => {
      clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [userId, coupleId, qc])
}
