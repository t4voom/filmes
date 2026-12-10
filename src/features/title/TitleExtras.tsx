import type { Scope } from '@/data/library'
import type { Title } from '@/lib/tmdb'

// Notas, histórico e progresso de séries chegam na etapa 6.
export function useWatchedFlow(_title: Title | null) {
  return { open: (_scope: Scope) => {} }
}

export function TitleExtras(_props: { title: Title; watched: ReturnType<typeof useWatchedFlow> }) {
  return null
}
