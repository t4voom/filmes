/** Filtros e ordenação das listas (lógica pura, testada). */

export interface FilterableTitle {
  id: string
  title: string
  media_type: 'movie' | 'tv'
  genre_ids: number[]
  providers: number[]
  release_year: number | null
  runtime: number | null
  vote_average: number | null
}

export interface Filters {
  query: string
  type: 'all' | 'movie' | 'tv'
  genres: number[] // qualquer um dos gêneros
  providers: number[] // disponível em qualquer uma das plataformas
  yearMin: number | null
  yearMax: number | null
  maxRuntime: number | null // minutos (série: duração do episódio)
  minVote: number | null // nota do TMDB (0-10)
}

export type SortKey = 'added' | 'title' | 'year' | 'vote' | 'runtime' | 'my_rating'

export const SORT_LABEL: Record<SortKey, string> = {
  added: 'Adicionados recentemente',
  title: 'Título (A–Z)',
  year: 'Ano de lançamento',
  vote: 'Nota do TMDB',
  runtime: 'Mais curtos primeiro',
  my_rating: 'Minha nota',
}

export const emptyFilters: Filters = { query: '', type: 'all', genres: [], providers: [], yearMin: null, yearMax: null, maxRuntime: null, minVote: null }

export function activeFilterCount(f: Filters) {
  return (
    (f.type !== 'all' ? 1 : 0) +
    (f.genres.length ? 1 : 0) +
    (f.providers.length ? 1 : 0) +
    (f.yearMin || f.yearMax ? 1 : 0) +
    (f.maxRuntime ? 1 : 0) +
    (f.minVote ? 1 : 0)
  )
}

/** Remove acentos e caixa para comparar textos ("Ação" == "acao"). */
export function normalize(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export function matchesFilters(t: FilterableTitle, f: Filters): boolean {
  if (f.query && !normalize(t.title).includes(normalize(f.query))) return false
  if (f.type !== 'all' && t.media_type !== f.type) return false
  if (f.genres.length && !f.genres.some((g) => t.genre_ids.includes(g))) return false
  if (f.providers.length && !f.providers.some((p) => t.providers.includes(p))) return false
  if (f.yearMin && (t.release_year ?? 0) < f.yearMin) return false
  if (f.yearMax && (t.release_year ?? 9999) > f.yearMax) return false
  if (f.maxRuntime && (t.runtime == null || t.runtime > f.maxRuntime)) return false
  if (f.minVote && (t.vote_average ?? 0) < f.minVote) return false
  return true
}

export interface SortContext {
  addedAt?: (id: string) => string | undefined
  myRating?: (id: string) => number | null | undefined
}

export function sortTitles<T extends FilterableTitle>(list: T[], key: SortKey, ctx: SortContext = {}): T[] {
  const arr = [...list]
  const byTitle = (a: T, b: T) => a.title.localeCompare(b.title, 'pt-BR')
  const desc = (x: number | null | undefined, y: number | null | undefined) => (y ?? -Infinity) - (x ?? -Infinity)
  switch (key) {
    case 'title':
      return arr.sort(byTitle)
    case 'year':
      return arr.sort((a, b) => desc(a.release_year, b.release_year) || byTitle(a, b))
    case 'vote':
      return arr.sort((a, b) => desc(a.vote_average, b.vote_average) || byTitle(a, b))
    case 'runtime':
      return arr.sort((a, b) => (a.runtime ?? Infinity) - (b.runtime ?? Infinity) || byTitle(a, b))
    case 'my_rating':
      return arr.sort((a, b) => desc(ctx.myRating?.(a.id), ctx.myRating?.(b.id)) || byTitle(a, b))
    case 'added':
    default:
      return arr.sort((a, b) => (ctx.addedAt?.(b.id) ?? '').localeCompare(ctx.addedAt?.(a.id) ?? ''))
  }
}

export function applyFilters<T extends FilterableTitle>(list: T[], f: Filters, sort: SortKey, ctx?: SortContext): T[] {
  return sortTitles(list.filter((t) => matchesFilters(t, f)), sort, ctx)
}

export function formatRuntime(min: number | null | undefined) {
  if (!min) return null
  const h = Math.floor(min / 60)
  const m = min % 60
  return h ? `${h}h${m ? ` ${String(m).padStart(2, '0')}min` : ''}` : `${m}min`
}
