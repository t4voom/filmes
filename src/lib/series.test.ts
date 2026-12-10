import { describe, expect, it } from 'vitest'
import { label, nextEpisode, previousEpisode, progressPercent, seasonList, totalEpisodes, watchedEpisodes } from './series'

const seasons = seasonList([
  { season_number: 0, episode_count: 5 }, // especiais: ignorados
  { season_number: 2, episode_count: 2 },
  { season_number: 1, episode_count: 3 },
])

describe('séries', () => {
  it('ignora especiais e ordena temporadas', () => {
    expect(seasons.map((s) => s.season_number)).toEqual([1, 2])
    expect(totalEpisodes(seasons)).toBe(5)
  })

  it('+1 episódio dentro da temporada', () => {
    expect(nextEpisode({ season: 1, episode: 0 }, seasons)).toEqual({ season: 1, episode: 1, finishedSeason: null, finishedSeries: false })
  })

  it('avisa quando termina a temporada e depois pula para a próxima', () => {
    const end = nextEpisode({ season: 1, episode: 2 }, seasons)
    expect(end).toMatchObject({ season: 1, episode: 3, finishedSeason: 1, finishedSeries: false })
    expect(nextEpisode({ season: 1, episode: 3 }, seasons)).toMatchObject({ season: 2, episode: 1, finishedSeason: null })
  })

  it('avisa quando termina a série e não passa do fim', () => {
    expect(nextEpisode({ season: 2, episode: 1 }, seasons)).toMatchObject({ season: 2, episode: 2, finishedSeason: 2, finishedSeries: true })
    expect(nextEpisode({ season: 2, episode: 2 }, seasons)).toMatchObject({ season: 2, episode: 2, finishedSeries: true })
  })

  it('sem dados de temporadas, apenas soma', () => {
    expect(nextEpisode({ season: 3, episode: 4 }, [])).toMatchObject({ season: 3, episode: 5 })
  })

  it('progresso em episódios e porcentagem', () => {
    expect(watchedEpisodes({ season: 2, episode: 1 }, seasons)).toBe(4)
    expect(progressPercent({ season: 2, episode: 1 }, seasons)).toBe(80)
    expect(progressPercent({ season: 2, episode: 2 }, seasons)).toBe(100)
    expect(progressPercent({ season: 1, episode: 0 }, [])).toBe(0)
  })

  it('desfaz episódio', () => {
    expect(previousEpisode({ season: 1, episode: 2 }, seasons)).toEqual({ season: 1, episode: 1 })
    expect(previousEpisode({ season: 2, episode: 0 }, seasons)).toEqual({ season: 1, episode: 2 })
    expect(previousEpisode({ season: 1, episode: 0 }, seasons)).toEqual({ season: 1, episode: 0 })
  })

  it('rótulo curto', () => {
    expect(label({ season: 2, episode: 3 })).toBe('T2 · E3')
    expect(label({ season: 1, episode: 0 })).toBe('T1 · começar')
  })
})
