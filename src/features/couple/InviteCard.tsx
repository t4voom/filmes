import { Copy, RefreshCw, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { inviteLink, useCoupleActions } from '@/data/me'

export async function shareInvite(code: string) {
  const url = inviteLink(code)
  const text = `Bora organizar nossos filmes juntos no Pipoca? 🍿 Código: ${code}`
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Pipoca', text, url })
      return
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return
  }
  await navigator.clipboard.writeText(`${text}\n${url}`)
  toast.success('Convite copiado!')
}

export function InviteCard({ code, canRegenerate }: { code: string; canRegenerate?: boolean }) {
  const { regenerate } = useCoupleActions()
  return (
    <div className="rounded-card border border-line bg-gradient-to-br from-surface-2 to-surface p-5 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-subtle">Código de convite</p>
      <p className="mt-2 font-mono text-4xl font-bold tracking-[0.3em]">{code}</p>
      <div className="mt-5 flex justify-center gap-2">
        <Button variant="accent" onClick={() => shareInvite(code)}>
          <Share2 size={18} /> Enviar convite
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Copiar código"
          onClick={async () => {
            await navigator.clipboard.writeText(code)
            toast.success('Código copiado')
          }}
        >
          <Copy size={18} />
        </Button>
        {canRegenerate && (
          <Button
            variant="secondary"
            size="icon"
            aria-label="Gerar novo código"
            disabled={regenerate.isPending}
            onClick={() => regenerate.mutate(undefined, { onSuccess: () => toast.success('Novo código gerado'), onError: toast.error })}
          >
            <RefreshCw size={18} className={regenerate.isPending ? 'animate-spin' : ''} />
          </Button>
        )}
      </div>
    </div>
  )
}
