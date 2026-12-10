import { Chip } from '@/components/ui/chip'
import { Segmented } from '@/components/ui/segmented'
import { useMeData } from '@/data/me'
import { MOODS, type Mood, type TimeLimit } from '@/lib/draw'
import { useDrawFilters, useDrawPool } from './useDraw'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 px-5 text-xs font-semibold uppercase tracking-wider text-subtle">{label}</p>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-5">{children}</div>
    </div>
  )
}

export function DrawFiltersPanel() {
  const me = useMeData()
  const [f, setF] = useDrawFilters()
  const { genres, providers } = useDrawPool()
  const set = (patch: Partial<typeof f>) => setF({ ...f, ...patch })
  return (
    <div className="space-y-4">
      <div className="px-5">
        <Segmented
          value={me.couple ? f.source : f.source === 'couple' ? 'mine' : f.source}
          onChange={(source) => set({ source })}
          options={[...(me.couple ? [{ value: 'couple' as const, label: 'Do casal' }] : []), { value: 'mine' as const, label: 'Minha lista' }, { value: 'all' as const, label: 'Tudo' }]}
        />
      </div>
      <Row label="O quê">
        {(['all', 'movie', 'tv'] as const).map((t) => (
          <Chip key={t} active={f.type === t} onClick={() => set({ type: t })}>
            {t === 'all' ? '🎬 Tanto faz' : t === 'movie' ? '🍿 Filme' : '📺 Série'}
          </Chip>
        ))}
      </Row>
      <Row label="Quanto tempo vocês têm">
        {([['any', 'Tanto faz'], [90, 'Até 1h30'], [120, 'Até 2h']] as [TimeLimit, string][]).map(([v, l]) => (
          <Chip key={String(v)} active={f.time === v} onClick={() => set({ time: v })}>
            ⏱️ {l}
          </Chip>
        ))}
      </Row>
      <Row label="Humor">
        {(Object.keys(MOODS) as Mood[]).map((m) => (
          <Chip key={m} active={f.mood === m} onClick={() => set({ mood: f.mood === m ? null : m })}>
            {MOODS[m].emoji} {MOODS[m].label}
          </Chip>
        ))}
      </Row>
      {genres.length > 0 && (
        <Row label="Gênero">
          <Chip active={!f.genre} onClick={() => set({ genre: null })}>Todos</Chip>
          {genres.map(([id, name]) => (
            <Chip key={id} active={f.genre === id} onClick={() => set({ genre: f.genre === id ? null : id })}>
              {name}
            </Chip>
          ))}
        </Row>
      )}
      {providers.length > 0 && (
        <Row label="Plataforma">
          <Chip active={!f.provider} onClick={() => set({ provider: null })}>Qualquer</Chip>
          {providers.map(([id, name]) => (
            <Chip key={id} active={f.provider === id} onClick={() => set({ provider: f.provider === id ? null : id })}>
              {name}
            </Chip>
          ))}
        </Row>
      )}
    </div>
  )
}
