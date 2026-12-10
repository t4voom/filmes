// Dados de exemplo para os testes visuais (Supabase e TMDB simulados).
export const ME = '11111111-1111-1111-1111-111111111111'
export const PARTNER = '22222222-2222-2222-2222-222222222222'
export const COUPLE = '33333333-3333-3333-3333-333333333333'

const now = Date.now()
const ago = (h) => new Date(now - h * 3600_000).toISOString()
const day = (d) => new Date(now - d * 86400_000).toISOString().slice(0, 10)

const t = (id, title, year, genres, genre_ids, runtime, vote, extra = {}) => {
  const [media_type, tmdb] = id.split('-')
  return {
    id, tmdb_id: Number(tmdb), media_type, title, original_title: title,
    overview: `${title} é uma história envolvente sobre escolhas, afeto e reviravoltas — perfeita para assistir a dois numa noite de sexta.`,
    poster_path: `/p-${id}.jpg`, backdrop_path: `/b-${id}.jpg`, genre_ids, genres, runtime,
    number_of_seasons: null, number_of_episodes: null, seasons: [], vote_average: vote,
    release_date: `${year}-05-10`, release_year: year, trailer_key: 'dQw4w9WgXcQ',
    providers: [8], providers_data: [{ provider_id: 8, provider_name: 'Netflix', logo_path: null, kind: 'flatrate' }],
    updated_at: ago(1), ...extra,
  }
}
const tv = (id, title, year, genres, ids, runtime, vote, seasons) =>
  t(id, title, year, genres, ids, runtime, vote, {
    number_of_seasons: seasons.length,
    number_of_episodes: seasons.reduce((a, b) => a + b, 0),
    seasons: seasons.map((n, i) => ({ season_number: i + 1, episode_count: n, name: `Temporada ${i + 1}` })),
    providers: [337], providers_data: [{ provider_id: 337, provider_name: 'Disney Plus', logo_path: null, kind: 'flatrate' }],
  })

export const titles = [
  t('movie-693134', 'Duna: Parte Dois', 2024, ['Ficção científica', 'Aventura'], [878, 12], 166, 8.2),
  t('movie-872585', 'Oppenheimer', 2023, ['Drama', 'História'], [18, 36], 180, 8.1),
  t('movie-346698', 'Barbie', 2023, ['Comédia', 'Aventura'], [35, 12], 114, 7.0),
  t('movie-157336', 'Interestelar', 2014, ['Aventura', 'Drama', 'Ficção científica'], [12, 18, 878], 169, 8.4),
  t('movie-1000837', 'Ainda Estou Aqui', 2024, ['Drama', 'História'], [18, 36], 136, 8.0),
  t('movie-598', 'Cidade de Deus', 2002, ['Drama', 'Crime'], [18, 80], 130, 8.4),
  t('movie-496243', 'Parasita', 2019, ['Comédia', 'Suspense', 'Drama'], [35, 53, 18], 132, 8.5),
  t('movie-313369', 'La La Land', 2016, ['Comédia', 'Drama', 'Romance'], [35, 18, 10749], 128, 7.9),
  t('movie-545611', 'Tudo em Todo o Lugar ao Mesmo Tempo', 2022, ['Ação', 'Aventura', 'Comédia'], [28, 12, 35], 139, 7.8),
  t('movie-1022789', 'Divertida Mente 2', 2024, ['Animação', 'Família', 'Comédia'], [16, 10751, 35], 96, 7.6),
  t('movie-19404', 'Dilwale Dulhania Le Jayenge', 1995, ['Comédia', 'Romance'], [35, 10749], 190, 8.5),
  t('movie-447365', 'Guardiões da Galáxia Vol. 3', 2023, ['Ação', 'Comédia'], [28, 35], 150, 7.9),
  t('movie-129', 'A Viagem de Chihiro', 2001, ['Animação', 'Família', 'Fantasia'], [16, 10751, 14], 125, 8.5),
  t('movie-680', 'Pulp Fiction', 1994, ['Suspense', 'Crime'], [53, 80], 154, 8.5),
  tv('tv-70523', 'Dark', 2017, ['Crime', 'Drama', 'Mistério'], [80, 18, 9648], 55, 8.4, [10, 8, 8]),
  tv('tv-95396', 'Ruptura', 2022, ['Drama', 'Mistério', 'Ficção científica'], [18, 9648, 10765], 50, 8.4, [9, 10]),
  tv('tv-136315', 'O Urso', 2022, ['Comédia', 'Drama'], [35, 18], 32, 8.1, [8, 10, 10]),
  tv('tv-94605', 'Arcane', 2021, ['Animação', 'Drama', 'Ação e Aventura'], [16, 18, 10759], 40, 8.7, [9, 9]),
]

export const profiles = [
  { id: ME, display_name: 'Leo', avatar_url: null, color: '#5b9dff', emoji: '🎧', providers: [8, 337, 119], created_at: ago(900), updated_at: ago(1) },
  { id: PARTNER, display_name: 'Mari', avatar_url: null, color: '#ff5fa2', emoji: '🌻', providers: [8, 1899], created_at: ago(880), updated_at: ago(1) },
]

export const couples = [{ id: COUPLE, invite_code: 'K7M2QP', name: 'Leo & Mari', created_by: ME, created_at: ago(870) }]
export const couple_members = [
  { couple_id: COUPLE, user_id: ME, joined_at: ago(870) },
  { couple_id: COUPLE, user_id: PARTNER, joined_at: ago(860) },
]

let n = 0
const li = (title_id, owner, status, h) => ({
  id: `li-${++n}`, title_id, user_id: owner === 'c' ? null : owner, couple_id: owner === 'c' ? COUPLE : null,
  status, added_by: owner === PARTNER ? PARTNER : ME, created_at: ago(h), updated_at: ago(h),
})
export const list_items = [
  li('movie-693134', 'c', 'quero_ver', 2),
  li('movie-1000837', 'c', 'quero_ver', 20),
  li('movie-313369', 'c', 'quero_ver', 50),
  li('movie-545611', 'c', 'quero_ver', 70),
  li('movie-1022789', 'c', 'quero_ver', 90),
  li('tv-70523', 'c', 'assistindo', 5),
  li('tv-136315', ME, 'assistindo', 30),
  li('movie-872585', 'c', 'ja_vi', 200),
  li('movie-157336', 'c', 'ja_vi', 400),
  li('movie-346698', 'c', 'ja_vi', 300),
  li('movie-598', ME, 'ja_vi', 500),
  li('movie-496243', 'c', 'ja_vi', 600),
  li('movie-447365', ME, 'quero_ver', 10),
  li('movie-129', ME, 'quero_ver', 15),
  li('tv-95396', PARTNER, 'quero_ver', 8),
  li('movie-680', PARTNER, 'ja_vi', 700),
  li('tv-94605', PARTNER, 'ja_vi', 800),
]

const r = (user_id, title_id, score, comment = null, favorite = false, h = 100) => ({ user_id, title_id, score, comment, favorite, created_at: ago(h), updated_at: ago(h) })
export const ratings = [
  r(ME, 'movie-872585', 5, 'Que trilha sonora!', true, 190),
  r(PARTNER, 'movie-872585', 3.5, 'Longo demais 😴', false, 189),
  r(ME, 'movie-157336', 5, null, true, 390),
  r(PARTNER, 'movie-157336', 4.5, 'Chorei no final', true, 380),
  r(ME, 'movie-346698', 2, 'Não é pra mim', false, 290),
  r(PARTNER, 'movie-346698', 5, 'Amei cada segundo 💖', true, 280),
  r(ME, 'movie-598', 4.5, null, false, 480),
  r(ME, 'movie-496243', 4.5, null, false, 590),
  r(PARTNER, 'movie-496243', 4.5, 'Genial', false, 580),
  r(PARTNER, 'movie-680', 4, null, false, 690),
  r(PARTNER, 'tv-94605', 5, 'Animação perfeita', true, 790),
]

const w = (user_id, title_id, d, together = true) => ({ id: `w-${++n}`, user_id, title_id, watched_on: day(d), together, created_at: ago(d * 24) })
export const watch_sessions = [
  w(ME, 'movie-872585', 8), w(PARTNER, 'movie-872585', 8),
  w(ME, 'movie-157336', 16), w(PARTNER, 'movie-157336', 16),
  w(ME, 'movie-346698', 12), w(PARTNER, 'movie-346698', 12),
  w(ME, 'movie-598', 40, false),
  w(ME, 'movie-496243', 60), w(PARTNER, 'movie-496243', 60),
  w(PARTNER, 'movie-680', 90, false), w(PARTNER, 'tv-94605', 120, false),
  w(ME, 'movie-157336', 200, false),
]

export const series_progress = [
  { id: 'sp-1', title_id: 'tv-70523', user_id: null, couple_id: COUPLE, season: 2, episode: 3, updated_by: PARTNER, updated_at: ago(5) },
  { id: 'sp-2', title_id: 'tv-136315', user_id: ME, couple_id: null, season: 1, episode: 6, updated_by: ME, updated_at: ago(30) },
]

export const custom_lists = [
  { id: 'cl-1', name: 'Noite de terror', emoji: '👻', color: '#a78bfa', user_id: null, couple_id: COUPLE, created_by: PARTNER, created_at: ago(300) },
  { id: 'cl-2', name: 'Pra chorar', emoji: '😭', color: '#5b9dff', user_id: ME, couple_id: null, created_by: ME, created_at: ago(200) },
]
export const custom_list_items = [
  { list_id: 'cl-1', title_id: 'movie-496243', added_by: PARTNER, created_at: ago(290) },
  { list_id: 'cl-2', title_id: 'movie-157336', added_by: ME, created_at: ago(190) },
  { list_id: 'cl-2', title_id: 'movie-1000837', added_by: ME, created_at: ago(180) },
]

const a = (actor_id, type, title_id, data, h) => ({ id: `a-${++n}`, couple_id: COUPLE, actor_id, type, title_id, data, created_at: ago(h) })
export const activity = [
  a(PARTNER, 'added', 'movie-693134', { scope: 'casal' }, 2),
  a(PARTNER, 'season_finished', 'tv-70523', { season: 1, scope: 'casal' }, 5),
  a(null, 'match', 'movie-1000837', {}, 20),
  a(ME, 'rated', 'movie-872585', { score: 5 }, 190),
  a(PARTNER, 'rated', 'movie-346698', { score: 5, comment: 'Amei cada segundo 💖' }, 280),
  a(ME, 'watched', 'movie-346698', { together: true }, 288),
  a(PARTNER, 'favorited', 'tv-94605', {}, 790),
  a(ME, 'watched', 'movie-872585', { together: false, rewatch: true }, 1500),
  a(PARTNER, 'joined', null, {}, 2000),
]

const SW_IDS = ['movie-693134', 'movie-1000837', 'movie-313369', 'movie-545611', 'movie-1022789', 'movie-447365', 'movie-129']
export const swipe_sessions = [
  { id: 'sw-1', couple_id: COUPLE, created_by: PARTNER, status: 'ativa', source: 'couple', filters: {}, title_ids: SW_IDS, created_at: ago(3), ended_at: null },
]
// a parceira já votou nos 4 primeiros (curtiu o 1º e o 3º)
export const swipe_votes = SW_IDS.slice(0, 4).map((t, i) => ({ session_id: 'sw-1', user_id: PARTNER, title_id: t, liked: i % 2 === 0, created_at: ago(2) }))
export const swipe_matches = []
