import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { MONTHS, MONTHS_LONG } from '@/lib/stats'

/** Títulos por mês: uma série, uma cor (a da pessoa), tooltip ao tocar/passar. */
export function MonthlyChart({ byMonth, color, year }: { byMonth: number[]; color: string; year: number }) {
  const data = byMonth.map((count, m) => ({ m: MONTHS[m], label: MONTHS_LONG[m], count }))
  const max = Math.max(...byMonth)
  return (
    <figure>
      <div className="h-40" role="img" aria-label={`Títulos assistidos por mês em ${year}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap={2}>
            <XAxis dataKey="m" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tick={{ fill: '#8a8a95', fontSize: 10 }} interval={0} />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <div className="rounded-xl border border-line-strong bg-surface-3 px-3 py-2 text-xs shadow-xl">
                    <p className="font-semibold capitalize text-fg">{payload[0].payload.label}</p>
                    <p className="text-muted">{payload[0].payload.count} {payload[0].payload.count === 1 ? 'título' : 'títulos'}</p>
                  </div>
                ) : null
              }
            />
            <Bar dataKey="count" fill={color} radius={[4, 4, 0, 0]} minPointSize={max ? 2 : 0} isAnimationActive />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* tabela para leitores de tela */}
      <table className="sr-only">
        <caption>Títulos por mês em {year}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.m}>
              <th>{d.label}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

/** Barras horizontais com valor escrito (gêneros, distribuição). */
export function HBars({ rows, color, max }: { rows: { label: string; value: number }[]; color: string; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3 text-sm" title={`${r.label}: ${r.value}`}>
          <span className="truncate text-muted">{r.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(r.value / top) * 100}%`, background: color }} />
          </span>
          <span className="text-right tabular-nums text-fg">{r.value}</span>
        </li>
      ))}
    </ul>
  )
}

/** Distribuição das notas (0,5 a 5): colunas finas, rótulos só nas inteiras. */
export function Distribution({ counts, color }: { counts: number[]; color: string }) {
  const max = Math.max(1, ...counts)
  return (
    <div>
      <div className="flex h-20 items-end gap-[2px]" role="img" aria-label={`Distribuição das notas: ${counts.map((c, i) => `${(i + 1) / 2} estrelas: ${c}`).join(', ')}`}>
        {counts.map((c, i) => (
          <div key={i} className="group relative flex-1" style={{ height: '100%' }} title={`${((i + 1) / 2).toLocaleString('pt-BR')}★: ${c}`}>
            <div className="absolute inset-x-0 bottom-0 rounded-t-[4px] transition-[height] duration-700" style={{ height: c ? `${Math.max(6, (c / max) * 100)}%` : '2px', background: c ? color : 'rgba(255,255,255,0.08)' }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex text-[10px] text-subtle">
        {counts.map((_, i) => (
          <span key={i} className="flex-1 text-center">{i % 2 === 1 ? `${(i + 1) / 2}★` : ''}</span>
        ))}
      </div>
    </div>
  )
}
