/**
 * Lógica pura do proxy do TMDB (sem APIs do Deno, testada com Vitest).
 * Usada por index.ts (Edge Function).
 */

export const TMDB_API = 'https://api.themoviedb.org/3'
export const LANG = 'pt-BR'
export const REGION = 'BR'

export type MediaType = 'movie' | 'tv'

export type ProxyRequest =
  | { action: 'search'; query: string; page?: number }
  | { action: 'details'; type: MediaType; id: number }
  | { action: 'season'; id: number; season: number }
  | { action: 'trending'; type?: 'all' | MediaType; window?: 'day' | 'week'; page?: number }
  | { action: 'popular'; type: MediaType; page?: number }
  | { action: 'discover'; type: MediaType; genres?: number[]; providers?: number[]; page?: number; maxRuntime?: number }
  | { action: 'recommendations'; type: MediaType; id: number; page?: number }
  | { action: 'providers'; type: MediaType }
  | { action: 'genres'; type: MediaType }
  | { action: 'ensure'; ids: string[] }

export class ProxyError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const isType = (t: unknown): t is MediaType => t === 'movie' || t === 'tv'
const int = (v: unknown, min = 1, max = 10_000_000) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= min && n <= max ? n : null
}

/** Valida o corpo recebido do app. Lança ProxyError(400) se inválido. */
export function parseRequest(body: unknown): ProxyRequest {
  if (!body || typeof body !== 'object') throw new ProxyError(400, 'Corpo inválido')
  const b = body as Record<string, unknown>
  const page = int(b.page ?? 1, 1, 500) ?? 1
  switch (b.action) {
    case 'search': {
      const query = String(b.query ?? '').trim().slice(0, 100)
      if (!query) throw new ProxyError(400, 'Busca vazia')
      return { action: 'search', query, page }
    }
    case 'details':
    case 'recommendations': {
      const id = int(b.id)
      if (!isType(b.type) || !id) throw new ProxyError(400, 'Título inválido')
      return b.action === 'details' ? { action: 'details', type: b.type, id } : { action: 'recommendations', type: b.type, id, page }
    }
    case 'season': {
      const id = int(b.id)
      const season = int(b.season, 0, 500)
      if (!id || season === null) throw new ProxyError(400, 'Temporada inválida')
      return { action: 'season', id, season }
    }
    case 'trending': {
      const type = b.type === undefined || b.type === 'all' ? 'all' : isType(b.type) ? b.type : null
      if (!type) throw new ProxyError(400, 'Tipo inválido')
      return { action: 'trending', type, window: b.window === 'day' ? 'day' : 'week', page }
    }
    case 'popular':
    case 'providers':
    case 'genres': {
      if (!isType(b.type)) throw new ProxyError(400, 'Tipo inválido')
      return b.action === 'popular' ? { action: 'popular', type: b.type, page } : { action: b.action, type: b.type }
    }
    case 'discover': {
      if (!isType(b.type)) throw new ProxyError(400, 'Tipo inválido')
      const ids = (v: unknown) => (Array.isArray(v) ? v.map((x) => int(x)).filter((x): x is number => x !== null).slice(0, 20) : undefined)
      return { action: 'discover', type: b.type, genres: ids(b.genres), providers: ids(b.providers), page, maxRuntime: int(b.maxRuntime, 1, 1000) ?? undefined }
    }
    case 'ensure': {
      const list = Array.isArray(b.ids) ? b.ids.filter((x): x is string => typeof x === 'string' && /^(movie|tv)-\d+$/.test(x)) : []
      if (!list.length) throw new ProxyError(400, 'Lista vazia')
      return { action: 'ensure', ids: [...new Set(list)].slice(0, 40) }
    }
    default:
      throw new ProxyError(400, 'Ação desconhecida')
  }
}

/** Tempo de cache (segundos) por ação. */
export function ttlFor(req: ProxyRequest): number {
  const H = 3600
  switch (req.action) {
    case 'trending':
    case 'popular':
      return 6 * H
    case 'search':
      return 12 * H
    case 'discover':
    case 'recommendations':
      return 24 * H
    case 'details':
    case 'season':
      return 3 * 24 * H
    case 'providers':
    case 'genres':
      return 7 * 24 * H
    default:
      return 0
  }
}

export function cacheKey(path: string, params: Record<string, string>) {
  const qs = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')
  return `${path}?${qs}`
}

/** Monta caminho + parâmetros da chamada ao TMDB (sem a chave). */
export function buildTmdbCall(req: Exclude<ProxyRequest, { action: 'ensure' }>): { path: string; params: Record<string, string> } {
  const base = { language: LANG }
  switch (req.action) {
    case 'search':
      return { path: '/search/multi', params: { ...base, region: REGION, query: req.query, page: String(req.page ?? 1), include_adult: 'false' } }
    case 'details':
      return {
        path: `/${req.type}/${req.id}`,
        params: {
          ...base,
          append_to_response: `videos,watch/providers,credits,recommendations,${req.type === 'movie' ? 'release_dates' : 'content_ratings'}`,
          include_video_language: 'pt,en,null',
        },
      }
    case 'season':
      return { path: `/tv/${req.id}/season/${req.season}`, params: base }
    case 'trending':
      return { path: `/trending/${req.type ?? 'all'}/${req.window ?? 'week'}`, params: { ...base, page: String(req.page ?? 1) } }
    case 'popular':
      return { path: `/${req.type}/popular`, params: { ...base, region: REGION, page: String(req.page ?? 1) } }
    case 'recommendations':
      return { path: `/${req.type}/${req.id}/recommendations`, params: { ...base, page: String(req.page ?? 1) } }
    case 'providers':
      return { path: `/watch/providers/${req.type}`, params: { ...base, watch_region: REGION } }
    case 'genres':
      return { path: `/genre/${req.type}/list`, params: base }
    case 'discover': {
      const params: Record<string, string> = {
        ...base,
        region: REGION,
        watch_region: REGION,
        sort_by: 'popularity.desc',
        include_adult: 'false',
        'vote_count.gte': '50',
        page: String(req.page ?? 1),
      }
      if (req.genres?.length) params.with_genres = req.genres.join('|')
      if (req.providers?.length) {
        params.with_watch_providers = req.providers.join('|')
        params.with_watch_monetization_types = 'flatrate'
      }
      if (req.maxRuntime) params['with_runtime.lte'] = String(req.maxRuntime)
      return { path: `/discover/${req.type}`, params }
    }
  }
}

/** Monta URL + headers. Aceita a "API Key" (v3) ou o "Read Access Token" (v4). */
export function tmdbFetchArgs(path: string, params: Record<string, string>, apiKey: string) {
  const url = new URL(TMDB_API + path)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  const headers: Record<string, string> = { accept: 'application/json' }
  if (apiKey.startsWith('eyJ')) headers.authorization = `Bearer ${apiKey}`
  else url.searchParams.set('api_key', apiKey)
  return { url: url.toString(), headers }
}

// ---------------------------------------------------------------------
// Normalização
// ---------------------------------------------------------------------

export interface ListItem {
  id: string // 'movie-550'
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

type Raw = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const yearOf = (d: unknown) => (typeof d === 'string' && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null)
const round1 = (n: unknown) => (typeof n === 'number' && n > 0 ? Math.round(n * 10) / 10 : null)

export function normalizeListItem(raw: Raw, fallbackType?: MediaType): ListItem | null {
  const type: MediaType | undefined = raw.media_type === 'movie' || raw.media_type === 'tv' ? raw.media_type : fallbackType
  if (!type || typeof raw.id !== 'number') return null
  return {
    id: `${type}-${raw.id}`,
    tmdb_id: raw.id,
    media_type: type,
    title: raw.title ?? raw.name ?? raw.original_title ?? raw.original_name ?? 'Sem título',
    overview: raw.overview || null,
    poster_path: raw.poster_path ?? null,
    backdrop_path: raw.backdrop_path ?? null,
    genre_ids: Array.isArray(raw.genre_ids) ? raw.genre_ids : Array.isArray(raw.genres) ? raw.genres.map((g: Raw) => g.id) : [],
    vote_average: round1(raw.vote_average),
    release_year: yearOf(raw.release_date ?? raw.first_air_date),
  }
}

export function normalizeList(raw: Raw, fallbackType?: MediaType) {
  const results = (Array.isArray(raw.results) ? raw.results : [])
    .map((r: Raw) => normalizeListItem(r, fallbackType))
    .filter((r: ListItem | null): r is ListItem => r !== null)
  return { page: raw.page ?? 1, total_pages: raw.total_pages ?? 1, results }
}

/** Escolhe o melhor trailer: oficial, em português, depois inglês. */
export function pickTrailer(videos: Raw[] | undefined): string | null {
  const yt = (videos ?? []).filter((v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'))
  const score = (v: Raw) => (v.type === 'Trailer' ? 4 : 0) + (v.iso_639_1 === 'pt' ? 2 : 0) + (v.official ? 1 : 0)
  yt.sort((a, b) => score(b) - score(a))
  return yt[0]?.key ?? null
}

export interface Provider {
  provider_id: number
  provider_name: string
  logo_path: string | null
  kind: 'flatrate' | 'rent' | 'buy' | 'free' | 'ads'
}

export function pickProviders(raw: Raw | undefined): { link: string | null; list: Provider[] } {
  const br = raw?.results?.[REGION]
  if (!br) return { link: null, list: [] }
  const list: Provider[] = []
  const seen = new Set<string>()
  for (const kind of ['flatrate', 'free', 'ads', 'rent', 'buy'] as const) {
    for (const p of br[kind] ?? []) {
      const k = `${kind}-${p.provider_id}`
      if (seen.has(k)) continue
      seen.add(k)
      list.push({ provider_id: p.provider_id, provider_name: p.provider_name, logo_path: p.logo_path ?? null, kind })
    }
  }
  return { link: br.link ?? null, list }
}

/** Converte os detalhes do TMDB numa linha da tabela public.titles. */
export function toTitleRow(raw: Raw, type: MediaType) {
  const providers = pickProviders(raw['watch/providers'])
  const runtime =
    type === 'movie'
      ? raw.runtime || null
      : (Array.isArray(raw.episode_run_time) && raw.episode_run_time.length ? Math.round(raw.episode_run_time.reduce((a: number, b: number) => a + b, 0) / raw.episode_run_time.length) : null) ??
        raw.last_episode_to_air?.runtime ??
        null
  const release = type === 'movie' ? raw.release_date : raw.first_air_date
  return {
    id: `${type}-${raw.id}`,
    tmdb_id: raw.id as number,
    media_type: type,
    title: (type === 'movie' ? raw.title : raw.name) || raw.original_title || raw.original_name || 'Sem título',
    original_title: (type === 'movie' ? raw.original_title : raw.original_name) ?? null,
    overview: raw.overview || null,
    poster_path: raw.poster_path ?? null,
    backdrop_path: raw.backdrop_path ?? null,
    genre_ids: (raw.genres ?? []).map((g: Raw) => g.id),
    genres: (raw.genres ?? []).map((g: Raw) => g.name),
    runtime,
    number_of_seasons: type === 'tv' ? raw.number_of_seasons ?? null : null,
    number_of_episodes: type === 'tv' ? raw.number_of_episodes ?? null : null,
    seasons:
      type === 'tv'
        ? (raw.seasons ?? [])
            .filter((s: Raw) => s.season_number > 0)
            .map((s: Raw) => ({ season_number: s.season_number, episode_count: s.episode_count, name: s.name, air_date: s.air_date ?? null, poster_path: s.poster_path ?? null }))
        : [],
    vote_average: round1(raw.vote_average),
    release_date: typeof release === 'string' && release ? release : null,
    release_year: yearOf(release),
    trailer_key: pickTrailer(raw.videos?.results),
    providers: providers.list.filter((p) => p.kind === 'flatrate' || p.kind === 'free' || p.kind === 'ads').map((p) => p.provider_id),
    providers_data: providers.list,
    updated_at: new Date().toISOString(),
  }
}

export type TitleRow = ReturnType<typeof toTitleRow>

function certification(raw: Raw, type: MediaType): string | null {
  if (type === 'movie') {
    const br = raw.release_dates?.results?.find((r: Raw) => r.iso_3166_1 === REGION)
    return br?.release_dates?.find((d: Raw) => d.certification)?.certification ?? null
  }
  return raw.content_ratings?.results?.find((r: Raw) => r.iso_3166_1 === REGION)?.rating ?? null
}

/** Resposta completa da tela de detalhes. */
export function toDetails(raw: Raw, type: MediaType) {
  const title = toTitleRow(raw, type)
  return {
    title,
    tagline: raw.tagline || null,
    status: raw.status ?? null,
    certification: certification(raw, type),
    providers_link: pickProviders(raw['watch/providers']).link,
    cast: (raw.credits?.cast ?? []).slice(0, 12).map((c: Raw) => ({ id: c.id, name: c.name, character: c.character ?? null, profile_path: c.profile_path ?? null })),
    directors: (raw.credits?.crew ?? []).filter((c: Raw) => c.job === 'Director').map((c: Raw) => c.name).slice(0, 2),
    creators: (raw.created_by ?? []).map((c: Raw) => c.name).slice(0, 2),
    recommendations: normalizeList(raw.recommendations ?? {}, type).results.slice(0, 15),
  }
}

export function normalizeSeason(raw: Raw) {
  return {
    season_number: raw.season_number,
    name: raw.name,
    overview: raw.overview || null,
    episodes: (raw.episodes ?? []).map((e: Raw) => ({
      episode_number: e.episode_number,
      name: e.name,
      overview: e.overview || null,
      runtime: e.runtime ?? null,
      still_path: e.still_path ?? null,
      air_date: e.air_date ?? null,
      vote_average: round1(e.vote_average),
    })),
  }
}

/** Transforma a resposta bruta do TMDB no formato que o app consome. */
export function shapeResponse(req: Exclude<ProxyRequest, { action: 'ensure' }>, raw: Raw) {
  switch (req.action) {
    case 'search':
      return normalizeList(raw)
    case 'trending':
      return normalizeList(raw, req.type === 'all' ? undefined : req.type)
    case 'popular':
    case 'discover':
    case 'recommendations':
      return normalizeList(raw, req.type)
    case 'details':
      return toDetails(raw, req.type)
    case 'season':
      return normalizeSeason(raw)
    case 'providers':
      return (raw.results ?? [])
        .sort((a: Raw, b: Raw) => (a.display_priorities?.[REGION] ?? a.display_priority ?? 999) - (b.display_priorities?.[REGION] ?? b.display_priority ?? 999))
        .map((p: Raw) => ({ provider_id: p.provider_id, provider_name: p.provider_name, logo_path: p.logo_path ?? null }))
    case 'genres':
      return raw.genres ?? []
  }
}
