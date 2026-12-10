import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { AppError, isOffline } from './errors'
import type { Tables } from '@/types/database'

export type MediaType = 'movie' | 'tv'
export type Title = Tables<'titles'>

/** Item leve de listas do TMDB (busca, em alta, recomendações). */
export interface TmdbItem {
  id: string
  tmdb_id: number
  media_type: MediaType
  title: string
  overview: string | null
  poster_path: string | null
  backdrop_path: string | null
  genre_ids: number[]
  vote_average: number | null
  release_year: number | null
}

export interface Paged<T> {
  page: number
  total_pages: number
  results: T[]
}

export interface ProviderInfo {
  provider_id: number
  provider_name: string
  logo_path: string | null
  kind?: 'flatrate' | 'rent' | 'buy' | 'free' | 'ads'
}

export interface SeasonInfo {
  season_number: number
  episode_count: number
  name: string
  air_date?: string | null
  poster_path?: string | null
}

export interface TitleDetails {
  title: Title
  tagline: string | null
  status: string | null
  certification: string | null
  providers_link: string | null
  cast: { id: number; name: string; character: string | null; profile_path: string | null }[]
  directors: string[]
  creators: string[]
  recommendations: TmdbItem[]
}

export interface SeasonDetails {
  season_number: number
  name: string
  overview: string | null
  episodes: { episode_number: number; name: string; overview: string | null; runtime: number | null; still_path: string | null; air_date: string | null; vote_average: number | null }[]
}

type Body = Record<string, unknown> & { action: string }

async function call<T>(body: Body): Promise<T> {
  if (isOffline()) throw new AppError('Sem internet: buscas e detalhes novos do TMDB não estão disponíveis.', 'offline')
  const { data, error } = await supabase.functions.invoke<T>('tmdb', { body })
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const res = error.context as Response
      let msg = 'O TMDB está fora do ar agora. Tenta daqui a pouco.'
      try {
        msg = ((await res.json()) as { error?: string }).error ?? msg
      } catch {
        /* resposta sem JSON */
      }
      throw new AppError(msg, res.status === 401 ? 'auth' : 'tmdb')
    }
    if (error instanceof FunctionsFetchError) {
      throw new AppError('Não foi possível falar com o TMDB. Verifique a internet ou se a função "tmdb" foi publicada.', 'tmdb')
    }
    throw new AppError(error.message, 'tmdb')
  }
  return data as T
}

export const tmdb = {
  search: (query: string, page = 1) => call<Paged<TmdbItem>>({ action: 'search', query, page }),
  details: (type: MediaType, id: number) => call<TitleDetails>({ action: 'details', type, id }),
  season: (id: number, season: number) => call<SeasonDetails>({ action: 'season', id, season }),
  trending: (type: 'all' | MediaType = 'all', window: 'day' | 'week' = 'week') => call<Paged<TmdbItem>>({ action: 'trending', type, window }),
  popular: (type: MediaType) => call<Paged<TmdbItem>>({ action: 'popular', type }),
  discover: (opts: { type: MediaType; genres?: number[]; providers?: number[]; page?: number; maxRuntime?: number }) =>
    call<Paged<TmdbItem>>({ action: 'discover', ...opts }),
  recommendations: (type: MediaType, id: number) => call<Paged<TmdbItem>>({ action: 'recommendations', type, id }),
  providers: (type: MediaType) => call<ProviderInfo[]>({ action: 'providers', type }),
  genres: (type: MediaType) => call<{ id: number; name: string }[]>({ action: 'genres', type }),
  ensure: (ids: string[]) => call<Title[]>({ action: 'ensure', ids }),
}

export function parseTitleId(id: string): { type: MediaType; tmdbId: number } | null {
  const m = /^(movie|tv)-(\d+)$/.exec(id)
  return m ? { type: m[1] as MediaType, tmdbId: Number(m[2]) } : null
}

type ImgSize = 'w92' | 'w154' | 'w185' | 'w300' | 'w342' | 'w500' | 'w780' | 'w1280' | 'original'
export function img(path: string | null | undefined, size: ImgSize = 'w342') {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
}

export function youtubeEmbed(key: string) {
  return `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
}

/** Gêneros do TMDB (pt-BR). Filmes e séries usam alguns ids diferentes. */
export const GENRES: Record<number, string> = {
  28: 'Ação',
  12: 'Aventura',
  16: 'Animação',
  35: 'Comédia',
  80: 'Crime',
  99: 'Documentário',
  18: 'Drama',
  10751: 'Família',
  14: 'Fantasia',
  36: 'História',
  27: 'Terror',
  10402: 'Música',
  9648: 'Mistério',
  10749: 'Romance',
  878: 'Ficção científica',
  10770: 'Filme de TV',
  53: 'Suspense',
  10752: 'Guerra',
  37: 'Faroeste',
  10759: 'Ação e Aventura',
  10762: 'Infantil',
  10763: 'Notícias',
  10764: 'Reality',
  10765: 'Ficção e Fantasia',
  10766: 'Novela',
  10767: 'Talk show',
  10768: 'Guerra e Política',
}

/** Plataformas mais comuns no Brasil (ids do TMDB) — para as Configurações. */
export const COMMON_PROVIDERS: ProviderInfo[] = [
  { provider_id: 8, provider_name: 'Netflix', logo_path: null },
  { provider_id: 119, provider_name: 'Prime Video', logo_path: null },
  { provider_id: 337, provider_name: 'Disney+', logo_path: null },
  { provider_id: 1899, provider_name: 'Max', logo_path: null },
  { provider_id: 350, provider_name: 'Apple TV+', logo_path: null },
  { provider_id: 307, provider_name: 'Globoplay', logo_path: null },
  { provider_id: 531, provider_name: 'Paramount+', logo_path: null },
  { provider_id: 283, provider_name: 'Crunchyroll', logo_path: null },
  { provider_id: 167, provider_name: 'Claro tv+', logo_path: null },
  { provider_id: 1771, provider_name: 'Telecine', logo_path: null },
  { provider_id: 2, provider_name: 'Apple TV (aluguel)', logo_path: null },
  { provider_id: 3, provider_name: 'Google Play', logo_path: null },
]
