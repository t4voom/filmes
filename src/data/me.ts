import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/features/auth/AuthProvider'
import type { Tables, TablesUpdate } from '@/types/database'
import { keys } from './keys'

export type Profile = Tables<'profiles'>
export type Couple = Tables<'couples'>

export interface Me {
  userId: string
  profile: Profile
  couple: Couple | null
  partner: Profile | null
  /** perfis visíveis (eu + par), por id */
  people: Record<string, Profile>
}

async function fetchMe(userId: string): Promise<Me> {
  const [{ data: profiles, error: pErr }, { data: members, error: mErr }, { data: couples, error: cErr }] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('couple_members').select('*'),
    supabase.from('couples').select('*'),
  ])
  if (pErr) throw pErr
  if (mErr) throw mErr
  if (cErr) throw cErr
  const people = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]))
  let profile = people[userId]
  if (!profile) {
    // perfil ainda não criado pelo gatilho (raro): cria agora
    const { data, error } = await supabase.from('profiles').insert({ id: userId }).select().single()
    if (error) throw error
    profile = data
    people[userId] = data
  }
  const couple = couples?.[0] ?? null
  const partnerId = members?.find((m) => m.user_id !== userId)?.user_id
  return { userId, profile, couple, partner: partnerId ? people[partnerId] ?? null : null, people }
}

export function useMe() {
  const { session } = useAuth()
  const userId = session?.user.id
  return useQuery({
    queryKey: keys.me,
    queryFn: () => fetchMe(userId!),
    enabled: !!userId,
    staleTime: 5 * 60_000,
  })
}

/** Atalho: dados do usuário (assume que já carregaram — use dentro do app logado). */
export function useMeData(): Me {
  const { data } = useMe()
  if (!data) throw new Error('useMeData antes de carregar')
  return data
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: TablesUpdate<'profiles'>) => {
      const me = qc.getQueryData<Me>(keys.me)
      const { error } = await supabase.from('profiles').update(patch).eq('id', me!.userId)
      if (error) throw error
    },
    onMutate: async (patch) => {
      const prev = qc.getQueryData<Me>(keys.me)
      if (prev) {
        const profile = { ...prev.profile, ...patch } as Profile
        qc.setQueryData<Me>(keys.me, { ...prev, profile, people: { ...prev.people, [prev.userId]: profile } })
      }
      return { prev }
    },
    onError: (_e, _p, ctx) => ctx?.prev && qc.setQueryData(keys.me, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.me }),
  })
}

export function useCoupleActions() {
  const qc = useQueryClient()
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: keys.me }), qc.invalidateQueries({ queryKey: keys.library }), qc.invalidateQueries({ queryKey: keys.activity })])
  const create = useMutation({
    mutationFn: async (name?: string) => {
      const { data, error } = await supabase.rpc('create_couple', { couple_name: name ?? null })
      if (error) throw error
      return data
    },
    onSuccess: refresh,
  })
  const join = useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('join_couple', { code: code.trim().toUpperCase() })
      if (error) throw error
      return data
    },
    onSuccess: refresh,
  })
  const leave = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('leave_couple')
      if (error) throw error
    },
    onSuccess: refresh,
  })
  const regenerate = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('regenerate_invite_code')
      if (error) throw error
      return data
    },
    onSuccess: refresh,
  })
  return { create, join, leave, regenerate }
}

export function inviteLink(code: string) {
  return `${window.location.origin}${import.meta.env.BASE_URL}#/convite/${code}`
}
