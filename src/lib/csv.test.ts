import { describe, expect, it } from 'vitest'
import type { Title } from './tmdb'
import { csvCell, libraryCsv, toCsv } from './csv'

const T = (id: string, title: string, o: Partial<Title> = {}): Title =>
  ({ id, title, original_title: title, tmdb_id: Number(id.split('-')[1]), media_type: id.startsWith('tv') ? 'tv' : 'movie', genres: ['Drama'], release_year: 2020, vote_average: 7.5, ...o }) as Title

describe('csv', () => {
  it('escapa aspas, ponto e vírgula e quebras de linha; decimal com vírgula', () => {
    expect(csvCell('simples')).toBe('simples')
    expect(csvCell('a; b')).toBe('"a; b"')
    expect(csvCell('ele disse "oi"')).toBe('"ele disse ""oi"""')
    expect(csvCell('linha\nnova')).toBe('"linha\nnova"')
    expect(csvCell(4.5)).toBe('4,5')
    expect(csvCell(null)).toBe('')
  })
  it('toCsv tem BOM e CRLF', () => {
    const out = toCsv(['a', 'b'], [[1, 'x']])
    expect(out.startsWith('﻿')).toBe(true)
    expect(out.slice(1)).toBe('a;b\r\n1;x')
  })
  it('biblioteca: uma linha por lista, notas dos dois, títulos só avaliados', () => {
    const csv = libraryCsv({
      meId: 'me', partnerId: 'par', partnerName: 'Mari',
      titles: { 'movie-1': T('movie-1', 'Bacurau', { original_title: 'Bacurau' }), 'movie-2': T('movie-2', 'Amélie', { original_title: 'Le Fabuleux Destin' }), 'tv-3': T('tv-3', 'Dark') },
      items: [
        { title_id: 'movie-2', status: 'ja_vi', user_id: null, couple_id: 'c', created_at: '2026-01-02T10:00:00Z' },
        { title_id: 'tv-3', status: 'assistindo', user_id: 'me', couple_id: null, created_at: '2026-02-02T10:00:00Z' },
      ],
      ratings: [
        { user_id: 'me', title_id: 'movie-2', score: 4.5, favorite: true, comment: 'lindo; demais' },
        { user_id: 'par', title_id: 'movie-2', score: 3, favorite: false, comment: null },
        { user_id: 'me', title_id: 'movie-1', score: 5, favorite: false, comment: null },
      ],
      sessions: [{ user_id: 'me', title_id: 'movie-2', watched_on: '2026-01-05', together: true }],
      progress: [{ title_id: 'tv-3', user_id: 'me', couple_id: null, season: 2, episode: 4 }],
    })
    const lines = csv.slice(1).split('\r\n')
    expect(lines[0]).toContain('Nota de Mari')
    expect(lines).toHaveLength(4)
    expect(lines[1]).toMatch(/^Amélie;Le Fabuleux Destin;Filme;2020;Drama;Casal;Já vi;2026-01-02;4,5;"lindo; demais";Sim;3;;1;2026-01-05;;7,5;https:\/\/www.themoviedb.org\/movie\/2$/)
    expect(lines[2]).toContain('Dark;;Série')
    expect(lines[2]).toContain('T2 · E4')
    expect(lines[3]).toMatch(/^Bacurau;;Filme;2020;Drama;;Assistido;;5;/)
  })
})
