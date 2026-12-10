/** "agora", "há 5 min", "há 2h", "ontem", "há 3 dias", "12 de mar." — em pt-BR. */
export function relativeTime(iso: string | Date, now: Date = new Date()): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  const s = Math.round((now.getTime() - d.getTime()) / 1000)
  if (s < 45) return 'agora'
  const m = Math.round(s / 60)
  if (m < 60) return `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h}h`
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((startOf(now) - startOf(d)) / 86_400_000)
  if (days <= 1) return 'ontem'
  if (days < 7) return `há ${days} dias`
  if (days < 30) {
    const w = Math.floor(days / 7)
    return w === 1 ? 'há 1 semana' : `há ${w} semanas`
  }
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('pt-BR', opts)
}

/** Agrupa por dia para cabeçalhos do feed: "Hoje", "Ontem", "segunda-feira", "12 de março". */
export function dayLabel(iso: string | Date, now: Date = new Date()): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((startOf(now) - startOf(d)) / 86_400_000)
  if (days <= 0) return 'Hoje'
  if (days === 1) return 'Ontem'
  if (days < 7) return d.toLocaleDateString('pt-BR', { weekday: 'long' })
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('pt-BR', opts)
}
