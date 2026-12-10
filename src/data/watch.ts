import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Title } from '@/lib/tmdb'
import { keys } from './keys'
import type { Me } from './me'
import { ownerFields, type Library, type Progress, type Rating, type Scope } from './library'

/** Notas, histórico ("vi de novo") e progresso de séries. */
export function useWatchActions() {
  const qc = useQueryClient()
  const me = () => qc.getQueryData<Me>(keys.me)!
  const patch = (fn: (lib: Library) => Library) => {
    const prev = qc.getQueryData<Library>(keys.library)
    if (prev) qc.setQueryData(keys.library, fn(prev))
    return { prev }
  }
  const rollback = (_e: unknown, _v: unknown, ctx?: { prev?: Library }) => ctx?.prev && qc.setQueryData(keys.library, ctx.prev)
  const settle = () => qc.invalidateQueries({ queryKey: keys.library })

  const rate = useMutation({
    mutationFn: async (r: { title_id: string; score: number | null; comment: string | null; favorite: boolean }) => {
      const { error } = await supabase.from('ratings').upsert({ ...r, user_id: me().userId }, { onConflict: 'user_id,title_id' })
      if (error) throw error
    },
    onMutate: (r) =>
      patch((lib) => {
        const now = new Date().toISOString()
        const existing = lib.ratings.find((x) => x.user_id === me().userId && x.title_id === r.title_id)
        const row: Rating = { user_id: me().userId, created_at: existing?.created_at ?? now, updated_at: now, ...r }
        return { ...lib, ratings: [row, ...lib.ratings.filter((x) => x !== existing)] }
      }),
    onError: rollback,
    onSettled: settle,
  })

  const logWatch = useMutation({
    mutationFn: async (s: { title_id: string; together: boolean; watched_on?: string }) => {
      const { error } = await supabase.from('watch_sessions').insert({ ...s, user_id: me().userId })
      if (error) throw error
    },
    onMutate: (s) =>
      patch((lib) => ({
        ...lib,
        sessions: [{ id: `tmp-${Date.now()}`, user_id: me().userId, created_at: new Date().toISOString(), watched_on: s.watched_on ?? new Date().toISOString().slice(0, 10), ...s }, ...lib.sessions],
      })),
    onError: rollback,
    onSettled: settle,
  })

  const deleteSession = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('watch_sessions').delete().eq('id', id)
      if (error) throw error
    },
    onMutate: (id) => patch((lib) => ({ ...lib, sessions: lib.sessions.filter((s) => s.id !== id) })),
    onError: rollback,
    onSettled: settle,
  })

  const setProgress = useMutation({
    mutationFn: async ({ title, scope, season, episode, existing }: { title: Title; scope: Scope; season: number; episode: number; existing?: Progress }) => {
      if (existing && !existing.id.startsWith('tmp-')) {
        const { error } = await supabase.from('series_progress').update({ season, episode }).eq('id', existing.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('series_progress').insert({ title_id: title.id, season, episode, ...ownerFields(scope, me()) })
        if (error) throw error
      }
    },
    onMutate: ({ title, scope, season, episode, existing }) =>
      patch((lib) => {
        const row: Progress = existing
          ? { ...existing, season, episode, updated_at: new Date().toISOString() }
          : { id: `tmp-${Date.now()}`, title_id: title.id, season, episode, updated_by: me().userId, updated_at: new Date().toISOString(), ...ownerFields(scope, me()) }
        return { ...lib, progress: [row, ...lib.progress.filter((p) => p.id !== row.id)], titles: { ...lib.titles, [title.id]: title } }
      }),
    onError: rollback,
    onSettled: settle,
  })

  return { rate, logWatch, deleteSession, setProgress }
}
