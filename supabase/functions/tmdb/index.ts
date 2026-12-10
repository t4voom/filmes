// Supabase Edge Function: proxy do TMDB com cache.
// A chave fica no secret TMDB_API_KEY (nunca no front-end).
// Publicar: npx supabase functions deploy tmdb
import { createClient } from 'jsr:@supabase/supabase-js@2'
import {
  buildTmdbCall,
  cacheKey,
  parseRequest,
  ProxyError,
  shapeResponse,
  tmdbFetchArgs,
  toTitleRow,
  ttlFor,
  type MediaType,
  type ProxyRequest,
} from './core.ts'

const TMDB_API_KEY = Deno.env.get('TMDB_API_KEY') ?? ''
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } })

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } })

// Cache em memória (dura enquanto a instância estiver viva) + cache no banco (tmdb_cache)
const memory = new Map<string, { exp: number; data: unknown }>()
const authCache = new Map<string, number>()

async function requireUser(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) throw new ProxyError(401, 'Sessão expirada. Entre de novo.')
  const cached = authCache.get(token)
  if (cached && cached > Date.now()) return
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) throw new ProxyError(401, 'Sessão expirada. Entre de novo.')
  authCache.set(token, Date.now() + 5 * 60_000)
  if (authCache.size > 500) authCache.clear()
}

async function fetchTmdb(path: string, params: Record<string, string>) {
  if (!TMDB_API_KEY) throw new ProxyError(500, 'TMDB_API_KEY não configurada no Supabase.')
  const { url, headers } = tmdbFetchArgs(path, params, TMDB_API_KEY)
  let res: Response
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) })
  } catch {
    throw new ProxyError(503, 'O TMDB não respondeu. Tente de novo em instantes.')
  }
  if (res.status === 404) throw new ProxyError(404, 'Título não encontrado no TMDB.')
  if (res.status === 401) throw new ProxyError(500, 'Chave do TMDB inválida.')
  if (res.status === 429) throw new ProxyError(429, 'Muitas buscas seguidas. Espere um pouquinho.')
  if (!res.ok) throw new ProxyError(502, 'O TMDB está fora do ar agora.')
  return res.json()
}

async function cached(req: Exclude<ProxyRequest, { action: 'ensure' }>) {
  const { path, params } = buildTmdbCall(req)
  const key = cacheKey(path, params)
  const now = Date.now()
  const mem = memory.get(key)
  if (mem && mem.exp > now) return mem.data

  const { data: row } = await admin.from('tmdb_cache').select('payload, expires_at').eq('key', key).maybeSingle()
  if (row && new Date(row.expires_at).getTime() > now) {
    memory.set(key, { exp: new Date(row.expires_at).getTime(), data: row.payload })
    return row.payload
  }

  let shaped: unknown
  try {
    shaped = shapeResponse(req, await fetchTmdb(path, params))
  } catch (e) {
    // TMDB fora? Se houver cache vencido, usa ele mesmo.
    if (row) return row.payload
    throw e
  }
  const exp = now + ttlFor(req) * 1000
  memory.set(key, { exp, data: shaped })
  if (memory.size > 300) memory.delete(memory.keys().next().value!)
  await admin.from('tmdb_cache').upsert({ key, payload: shaped, expires_at: new Date(exp).toISOString() })

  if (req.action === 'details') {
    await admin.from('titles').upsert((shaped as { title: Record<string, unknown> }).title)
  }
  return shaped
}

/** Garante que os títulos existam em public.titles (antes de entrar numa lista). */
async function ensure(ids: string[]) {
  const { data: existing } = await admin.from('titles').select('id, updated_at').in('id', ids)
  const fresh = new Set(
    (existing ?? []).filter((t) => Date.now() - new Date(t.updated_at).getTime() < 7 * 86400_000).map((t) => t.id),
  )
  const missing = ids.filter((id) => !fresh.has(id))
  const rows = await Promise.all(
    missing.map(async (id) => {
      const [type, tmdb] = id.split('-') as [MediaType, string]
      const { path, params } = buildTmdbCall({ action: 'details', type, id: Number(tmdb) })
      try {
        return toTitleRow(await fetchTmdb(path, params), type)
      } catch {
        return null
      }
    }),
  )
  const ok = rows.filter((r) => r !== null)
  if (ok.length) await admin.from('titles').upsert(ok)
  const { data } = await admin.from('titles').select('*').in('id', ids)
  return data ?? []
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405)
  try {
    await requireUser(req)
    const body = parseRequest(await req.json().catch(() => null))
    const data = body.action === 'ensure' ? await ensure(body.ids) : await cached(body)
    return json(data)
  } catch (e) {
    if (e instanceof ProxyError) return json({ error: e.message }, e.status)
    console.error(e)
    return json({ error: 'Erro inesperado no servidor.' }, 500)
  }
})
