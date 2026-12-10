/** Progresso de séries (lógica pura, testada). episode = último episódio visto na temporada (0 = nenhum). */

export interface SeasonCount {
  season_number: number
  episode_count: number
}
export interface ProgressPos {
  season: number
  episode: number
}

export function seasonList(seasons: unknown): SeasonCount[] {
  return (Array.isArray(seasons) ? (seasons as SeasonCount[]) : [])
    .filter((s) => s.season_number > 0 && s.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number)
}

const countOf = (seasons: SeasonCount[], n: number) => seasons.find((s) => s.season_number === n)?.episode_count ?? 0

export function totalEpisodes(seasons: SeasonCount[]) {
  return seasons.reduce((a, s) => a + s.episode_count, 0)
}

export function watchedEpisodes(p: ProgressPos, seasons: SeasonCount[]) {
  const before = seasons.filter((s) => s.season_number < p.season).reduce((a, s) => a + s.episode_count, 0)
  return before + Math.min(p.episode, countOf(seasons, p.season) || p.episode)
}

export function progressPercent(p: ProgressPos, seasons: SeasonCount[]) {
  const total = totalEpisodes(seasons)
  return total ? Math.min(100, Math.round((watchedEpisodes(p, seasons) / total) * 100)) : 0
}

export interface Advance extends ProgressPos {
  finishedSeason: number | null
  finishedSeries: boolean
}

/** +1 episódio: avança dentro da temporada ou pula para a próxima. */
export function nextEpisode(p: ProgressPos, seasons: SeasonCount[]): Advance {
  const count = countOf(seasons, p.season)
  const last = seasons[seasons.length - 1]?.season_number ?? p.season
  // temporada desconhecida (dados do TMDB faltando): só soma
  if (!count) return { season: p.season, episode: p.episode + 1, finishedSeason: null, finishedSeries: false }
  if (p.episode < count) {
    const episode = p.episode + 1
    const done = episode === count
    return { season: p.season, episode, finishedSeason: done ? p.season : null, finishedSeries: done && p.season >= last }
  }
  // já terminou a temporada atual: começa a próxima
  const next = seasons.find((s) => s.season_number > p.season)
  if (!next) return { ...p, finishedSeason: null, finishedSeries: true }
  const done = next.episode_count === 1
  return { season: next.season_number, episode: 1, finishedSeason: done ? next.season_number : null, finishedSeries: done && next.season_number >= last }
}

/** Desfaz um episódio. */
export function previousEpisode(p: ProgressPos, seasons: SeasonCount[]): ProgressPos {
  if (p.episode > 1) return { season: p.season, episode: p.episode - 1 }
  const prev = [...seasons].reverse().find((s) => s.season_number < p.season)
  if (p.episode === 1 && prev) return { season: p.season, episode: 0 }
  if (p.episode === 0 && prev) return { season: prev.season_number, episode: prev.episode_count - 1 }
  return { season: p.season, episode: 0 }
}

/** Texto curto: "T2 · E3" */
export function label(p: ProgressPos) {
  return p.episode === 0 ? `T${p.season} · começar` : `T${p.season} · E${p.episode}`
}
