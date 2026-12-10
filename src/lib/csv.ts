/** Exportação CSV (abre no Excel/Google Planilhas em pt-BR: separador ";" e BOM UTF-8). */
import type { Title } from './tmdb'

export function csvCell(v: unknown): string {
  if (v == null) return ''
  const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v)
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n')
}

const STATUS: Record<string, string> = { quero_ver: 'Quero ver', assistindo: 'Assistindo', ja_vi: 'Já vi' }

export interface CsvInput {
  meId: string
  partnerId: string | null
  partnerName: string | null
  items: { title_id: string; status: string; user_id: string | null; couple_id: string | null; created_at: string }[]
  ratings: { user_id: string; title_id: string; score: number | null; favorite: boolean; comment: string | null }[]
  sessions: { user_id: string; title_id: string; watched_on: string; together: boolean }[]
  progress: { title_id: string; user_id: string | null; couple_id: string | null; season: number; episode: number }[]
  titles: Record<string, Title>
}

/** Uma linha por título por lista; títulos só avaliados/assistidos (sem lista) também entram. */
export function libraryCsv(d: CsvInput): string {
  const header = [
    'Título', 'Título original', 'Tipo', 'Ano', 'Gêneros', 'Lista', 'Status', 'Adicionado em',
    'Minha nota', 'Meu comentário', 'Meu favorito',
    ...(d.partnerId ? [`Nota de ${d.partnerName ?? 'par'}`, `Comentário de ${d.partnerName ?? 'par'}`] : []),
    'Vezes que vi', 'Última vez', 'Progresso', 'Nota TMDB', 'Link TMDB',
  ]
  const rate = (u: string | null, t: string) => (u ? d.ratings.find((r) => r.user_id === u && r.title_id === t) : undefined)
  const owner = (i: { user_id: string | null; couple_id: string | null }) =>
    i.couple_id ? 'Casal' : i.user_id === d.meId ? 'Minha' : d.partnerName ? `De ${d.partnerName}` : 'Do par'

  const rowFor = (titleId: string, list: string, status: string, added: string) => {
    const t = d.titles[titleId]
    const mine = rate(d.meId, titleId)
    const theirs = rate(d.partnerId, titleId)
    const watched = d.sessions.filter((s) => s.user_id === d.meId && s.title_id === titleId).map((s) => s.watched_on).sort()
    const prog = d.progress.find((p) => p.title_id === titleId && (p.couple_id || p.user_id === d.meId))
    return [
      t.title, t.original_title && t.original_title !== t.title ? t.original_title : '', t.media_type === 'tv' ? 'Série' : 'Filme',
      t.release_year, t.genres.join(', '), list, status, added ? added.slice(0, 10) : '',
      mine?.score ?? '', mine?.comment ?? '', mine?.favorite ? 'Sim' : '',
      ...(d.partnerId ? [theirs?.score ?? '', theirs?.comment ?? ''] : []),
      watched.length || '', watched.at(-1) ?? '', prog ? `T${prog.season} · E${prog.episode}` : '',
      t.vote_average ?? '', `https://www.themoviedb.org/${t.media_type}/${t.tmdb_id}`,
    ]
  }

  const rows: unknown[][] = []
  const listed = new Set<string>()
  const items = [...d.items].filter((i) => d.titles[i.title_id]).sort((a, b) => d.titles[a.title_id].title.localeCompare(d.titles[b.title_id].title, 'pt-BR'))
  for (const i of items) {
    listed.add(i.title_id)
    rows.push(rowFor(i.title_id, owner(i), STATUS[i.status] ?? i.status, i.created_at))
  }
  const extra = new Set([...d.ratings.filter((r) => r.user_id === d.meId).map((r) => r.title_id), ...d.sessions.filter((s) => s.user_id === d.meId).map((s) => s.title_id)])
  for (const id of [...extra].filter((x) => !listed.has(x) && d.titles[x]).sort((a, b) => d.titles[a].title.localeCompare(d.titles[b].title, 'pt-BR'))) {
    rows.push(rowFor(id, '', 'Assistido', ''))
  }
  return toCsv(header, rows)
}

export function downloadText(text: string, filename: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
