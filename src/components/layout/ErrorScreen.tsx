import { Button } from '@/components/ui/button'
import { toAppError } from '@/lib/errors'

export function ErrorScreen({ error, onRetry, onSignOut }: { error: unknown; onRetry?: () => void; onSignOut?: () => void }) {
  const err = toAppError(error)
  const emoji = err.kind === 'offline' ? '📡' : err.kind === 'auth' ? '🔑' : '🎞️'
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
      <div className="text-6xl">{emoji}</div>
      <h1 className="mt-6 text-heading">{err.kind === 'auth' ? 'Sessão expirada' : err.kind === 'offline' ? 'Sem conexão' : 'Ops, o filme travou'}</h1>
      <p className="mt-2 max-w-xs text-sm text-muted">{err.message}</p>
      <div className="mt-8 flex gap-3">
        {err.kind === 'auth' && onSignOut ? (
          <Button onClick={onSignOut}>Entrar de novo</Button>
        ) : (
          onRetry && <Button onClick={onRetry}>Tentar de novo</Button>
        )}
      </div>
    </div>
  )
}
