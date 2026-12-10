import { img, type ProviderInfo } from '@/lib/tmdb'
import { cn } from '@/lib/utils'

const KIND: Record<string, string> = { flatrate: 'Assinatura', free: 'Grátis', ads: 'Com anúncios', rent: 'Aluguel', buy: 'Compra' }

export function WhereToWatch({ providers, ours, link }: { providers: ProviderInfo[]; ours: number[]; link?: string | null }) {
  if (!providers.length) return <p className="text-sm text-muted">Não encontramos onde assistir no Brasil agora.</p>
  const sorted = [...providers].sort((a, b) => Number(ours.includes(b.provider_id)) - Number(ours.includes(a.provider_id)))
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {sorted.map((p) => {
          const have = ours.includes(p.provider_id)
          return (
            <div key={`${p.kind}-${p.provider_id}`} className={cn('flex items-center gap-2 rounded-2xl border py-1.5 pl-1.5 pr-3', have ? 'border-success/40 bg-success/10' : 'border-line bg-surface')}>
              {p.logo_path ? (
                <img src={img(p.logo_path, 'w92')!} alt="" className="h-7 w-7 rounded-lg" loading="lazy" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-3 text-xs font-bold">{p.provider_name[0]}</span>
              )}
              <div className="leading-tight">
                <p className="text-[13px] font-semibold">{p.provider_name}</p>
                <p className={cn('text-[11px]', have ? 'text-success' : 'text-subtle')}>{have ? 'Vocês têm ✓' : KIND[p.kind ?? 'flatrate']}</p>
              </div>
            </div>
          )
        })}
      </div>
      {link && (
        <a href={link} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-subtle underline-offset-2 hover:underline">
          Dados de disponibilidade: JustWatch via TMDB
        </a>
      )}
    </div>
  )
}
