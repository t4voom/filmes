export const keys = {
  me: ['me'] as const,
  library: ['library'] as const, // listas + notas + histórico + séries + listas personalizadas
  activity: ['activity'] as const,
  tmdb: (...parts: unknown[]) => ['tmdb', ...parts] as const,
  title: (id: string) => ['title', id] as const,
  swipe: (id: string) => ['swipe', id] as const,
}
