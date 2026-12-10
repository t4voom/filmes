// Simula o Supabase (REST, RPC, Auth, Edge Function) e as imagens do TMDB no Playwright.
import * as F from './fixtures.mjs'

export const SUPABASE_URL = 'https://demo.supabase.co'

function b64url(o) {
  return Buffer.from(JSON.stringify(o)).toString('base64url')
}

export function fakeSession(userId = F.ME) {
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24
  const access_token = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: userId, role: 'authenticated', exp, aud: 'authenticated' })}.sig`
  return {
    access_token, refresh_token: 'r', expires_in: 86400, expires_at: exp, token_type: 'bearer',
    user: { id: userId, aud: 'authenticated', role: 'authenticated', email: 'leo@exemplo.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() },
  }
}

const hue = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)
function posterSvg(id, wide) {
  const title = F.titles.find((t) => id.includes(t.id))?.title ?? 'Filme'
  const h = hue(id.replace(/\/w\d+/, ''))
  const [w, hgt] = wide ? [1280, 720] : [500, 750]
  const words = title.split(' ')
  const lines = []
  for (const word of words) {
    const last = lines[lines.length - 1]
    if (last && (last + ' ' + word).length <= 12) lines[lines.length - 1] = last + ' ' + word
    else lines.push(word)
  }
  const text = wide
    ? ''
    : lines.map((l, i) => `<text x="40" y="${560 + i * 54 - (lines.length - 1) * 54}" font-family="Georgia,serif" font-size="50" font-weight="700" fill="#fff">${l}</text>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hgt}" viewBox="0 0 ${w} ${hgt}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,45%)"/><stop offset="1" stop-color="hsl(${(h + 60) % 360},60%,12%)"/></linearGradient>
<radialGradient id="r" cx="70%" cy="30%" r="60%"><stop offset="0" stop-color="hsl(${(h + 30) % 360},90%,70%)" stop-opacity=".7"/><stop offset="1" stop-opacity="0"/></radialGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#r)"/>
<circle cx="${w * 0.7}" cy="${hgt * 0.35}" r="${w * 0.22}" fill="hsl(${(h + 180) % 360},70%,60%)" opacity=".35"/>
${text}</svg>`
}

function filterRows(rows, params) {
  let out = rows
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue
    if (v.startsWith('eq.')) out = out.filter((r) => String(r[k]) === v.slice(3))
    else if (v.startsWith('in.(')) {
      const set = v.slice(4, -1).split(',').map((x) => x.replace(/"/g, ''))
      out = out.filter((r) => set.includes(String(r[k])))
    } else if (v === 'is.null') out = out.filter((r) => r[k] == null)
    else if (v.startsWith('gte.')) out = out.filter((r) => String(r[k]) >= v.slice(4))
  }
  const limit = params.get('limit')
  if (limit) out = out.slice(0, Number(limit))
  return out
}

function embed(table, rows, select = '') {
  return rows.map((r) => {
    const o = { ...r }
    if (/title:titles/.test(select)) o.title = F.titles.find((t) => t.id === r.title_id) ?? null
    if (/items:custom_list_items/.test(select)) {
      o.items = F.custom_list_items.filter((i) => i.list_id === r.id).map((i) => ({ ...i, title: F.titles.find((t) => t.id === i.title_id) }))
    }
    return o
  })
}

const tmdbItem = (t) => ({ id: t.id, tmdb_id: t.tmdb_id, media_type: t.media_type, title: t.title, overview: t.overview, poster_path: t.poster_path, backdrop_path: t.backdrop_path, genre_ids: t.genre_ids, vote_average: t.vote_average, release_year: t.release_year })

function tmdbResponse(body) {
  const list = (arr) => ({ page: 1, total_pages: 1, results: arr.map(tmdbItem) })
  switch (body.action) {
    case 'trending':
    case 'popular':
      return list([...F.titles].reverse())
    case 'discover':
      return list(F.titles.filter((t) => t.media_type === body.type))
    case 'recommendations':
      return list(F.titles.slice(3, 12))
    case 'search': {
      const q = String(body.query).toLowerCase()
      return list(F.titles.filter((t) => t.title.toLowerCase().includes(q)))
    }
    case 'details': {
      const title = F.titles.find((t) => t.id === `${body.type}-${body.id}`) ?? F.titles[0]
      return {
        title, tagline: 'Algumas histórias só fazem sentido a dois.', status: 'Released', certification: '14', providers_link: null,
        cast: ['Zendaya', 'Timothée Chalamet', 'Fernanda Torres', 'Selton Mello', 'Rebecca Ferguson'].map((name, i) => ({ id: i, name, character: 'Personagem', profile_path: null })),
        directors: ['Fulana Diretora'], creators: [], recommendations: F.titles.slice(0, 8).map(tmdbItem),
      }
    }
    case 'season':
      return { season_number: body.season, name: `Temporada ${body.season}`, overview: null, episodes: Array.from({ length: 8 }, (_, i) => ({ episode_number: i + 1, name: `Episódio ${i + 1}`, overview: 'Um episódio cheio de tensão.', runtime: 50, still_path: null, air_date: '2022-01-01', vote_average: 8 })) }
    case 'providers':
      return [
        { provider_id: 8, provider_name: 'Netflix', logo_path: null },
        { provider_id: 119, provider_name: 'Amazon Prime Video', logo_path: null },
        { provider_id: 337, provider_name: 'Disney Plus', logo_path: null },
        { provider_id: 1899, provider_name: 'Max', logo_path: null },
        { provider_id: 307, provider_name: 'Globoplay', logo_path: null },
        { provider_id: 350, provider_name: 'Apple TV Plus', logo_path: null },
      ]
    case 'genres':
      return []
    case 'ensure':
      return F.titles.filter((t) => body.ids.includes(t.id))
  }
  return {}
}

export async function installMocks(context, { userId = F.ME, solo = false, loggedOut = false } = {}) {
  const db = {
    profiles: solo ? F.profiles.filter((p) => p.id === userId) : F.profiles,
    couples: solo ? [] : F.couples,
    couple_members: solo ? [] : F.couple_members,
    titles: F.titles,
    list_items: F.list_items,
    ratings: F.ratings,
    watch_sessions: F.watch_sessions,
    series_progress: F.series_progress,
    custom_lists: F.custom_lists,
    custom_list_items: F.custom_list_items,
    activity: F.activity,
    swipe_sessions: F.swipe_sessions,
    swipe_votes: F.swipe_votes,
    swipe_matches: F.swipe_matches,
  }

  await context.addInitScript(
    ([key, session, loggedOut]) => {
      if (!localStorage.getItem('__seeded') && !loggedOut) {
        localStorage.setItem(key, JSON.stringify(session))
        localStorage.setItem('__seeded', '1')
      }
    },
    ['sb-demo-auth-token', fakeSession(userId), loggedOut],
  )

  await context.route('https://image.tmdb.org/**', (route) => {
    const url = route.request().url()
    route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: posterSvg(url, url.includes('/b-')) })
  })

  await context.route(`${SUPABASE_URL}/**`, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })

    if (url.pathname.startsWith('/auth/v1/token') && url.searchParams.get('grant_type') === 'password') {
      // senha "errada" simula credenciais inválidas; qualquer outra entra
      const body = req.postDataJSON() ?? {}
      if (body.password === 'errada') return json({ code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials', message: 'Invalid login credentials' }, 400)
      return json(fakeSession(userId))
    }
    if (url.pathname.startsWith('/auth/v1/user')) return json(fakeSession(userId).user)
    if (url.pathname.startsWith('/auth/v1/')) return json({})
    if (url.pathname.startsWith('/functions/v1/tmdb')) return json(tmdbResponse(req.postDataJSON()))
    if (url.pathname.startsWith('/rest/v1/rpc/')) {
      const fn = url.pathname.split('/').pop()
      if (fn === 'create_couple') return json({ ...F.couples[0] })
      if (fn === 'join_couple') return json({ message: 'convite_invalido' }, 400)
      return json(null)
    }
    if (url.pathname.startsWith('/rest/v1/')) {
      const table = url.pathname.split('/').pop()
      const rows = db[table] ?? []
      const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object')
      if (req.method() === 'GET' || req.method() === 'HEAD') {
        const out = embed(table, filterRows(rows, url.searchParams), url.searchParams.get('select') ?? '')
        return json(single ? out[0] ?? null : out)
      }
      const body = req.postData() ? req.postDataJSON() : {}
      const items = Array.isArray(body) ? body : [body]
      if (req.method() === 'POST') {
        const created = items.map((i) => ({ id: `new-${Math.random().toString(36).slice(2)}`, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...i }))
        db[table] = [...rows, ...created]
        if (table === 'swipe_votes') {
          // simula o gatilho detect_swipe_match
          for (const v of created) {
            if (v.liked && db.swipe_votes.some((o) => o.session_id === v.session_id && o.title_id === v.title_id && o.user_id !== v.user_id && o.liked)) {
              db.swipe_matches = [...db.swipe_matches, { session_id: v.session_id, title_id: v.title_id, created_at: new Date().toISOString() }]
            }
          }
        }
        return json(single ? created[0] : created, 201)
      }
      if (req.method() === 'PATCH') {
        const hit = filterRows(rows, url.searchParams)
        hit.forEach((h) => Object.assign(h, body))
        return json(single ? hit[0] : hit)
      }
      if (req.method() === 'DELETE') {
        const hit = new Set(filterRows(rows, url.searchParams))
        db[table] = rows.filter((r) => !hit.has(r))
        return json([])
      }
    }
    return json({})
  })
}
