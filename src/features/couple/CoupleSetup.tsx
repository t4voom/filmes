import { useState } from 'react'
import { Heart, LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { toast } from '@/components/ui/toast'
import { useCoupleActions, useMeData } from '@/data/me'
import { errorMessage } from '@/lib/errors'
import { TextField } from '@/features/settings/ProfileFields'
import { InviteCard } from './InviteCard'

/** Criar casal ou entrar com código. Usado no onboarding e nas configurações. */
export function CoupleSetup({ initialCode, onJoined }: { initialCode?: string | null; onJoined?: () => void }) {
  const me = useMeData()
  const { create, join } = useCoupleActions()
  const [mode, setMode] = useState<'criar' | 'entrar'>(initialCode ? 'entrar' : 'criar')
  const [code, setCode] = useState(initialCode ?? '')
  const [error, setError] = useState<string | null>(null)

  if (me.couple && !me.partner) {
    return (
      <div className="space-y-4">
        <InviteCard code={me.couple.invite_code} canRegenerate />
        <p className="text-center text-sm text-muted">Esperando seu par entrar… assim que seu par usar o código, vocês ficam conectados. 💕</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Segmented
        value={mode}
        onChange={(v) => {
          setMode(v)
          setError(null)
        }}
        options={[
          { value: 'criar', label: 'Criar casal' },
          { value: 'entrar', label: 'Tenho um código' },
        ]}
      />
      {mode === 'criar' ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-muted">Crie o casal e mande o código para o seu par. Vocês terão listas em comum, notas lado a lado e o modo Match.</p>
          <Button variant="accent" size="lg" className="w-full" disabled={create.isPending} onClick={() => create.mutate(undefined, { onError: toast.error })}>
            <Heart size={18} /> {create.isPending ? 'Criando…' : 'Criar nosso casal'}
          </Button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            setError(null)
            join.mutate(code, {
              onSuccess: () => {
                toast.success('Vocês estão conectados! 💑')
                localStorage.removeItem('pipoca-pending-invite')
                onJoined?.()
              },
              onError: (err) => setError(errorMessage(err)),
            })
          }}
        >
          <TextField
            label="Código de convite"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
            placeholder="EX: K7M2QP"
            autoCapitalize="characters"
            autoComplete="off"
            className="text-center font-mono text-2xl tracking-[0.3em]"
          />
          {error && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={code.length < 6 || join.isPending}>
            <LogIn size={18} /> {join.isPending ? 'Entrando…' : 'Entrar no casal'}
          </Button>
        </form>
      )}
    </div>
  )
}
