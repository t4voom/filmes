import { motion } from 'framer-motion'
import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/errors'
import { useAuth } from './AuthProvider'

const field =
  'h-13 w-full rounded-2xl border border-line bg-surface/80 px-4 text-[16px] outline-none backdrop-blur transition-colors placeholder:text-subtle focus:border-line-strong focus:bg-surface-2'

export function LoginPage({ inviteCode }: { inviteCode?: string | null }) {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await signIn(email, password)
    } catch (err) {
      setError(errorMessage(err))
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden px-safe">
      {/* fundo: luz de projetor + grão */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-1/3 left-1/2 h-[80vh] w-[140vw] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,59,59,0.28),transparent)] blur-2xl" />
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-[radial-gradient(ellipse_at_bottom,rgba(255,201,64,0.10),transparent_70%)]" />
        <div className="absolute inset-0 opacity-[0.07] mix-blend-overlay [background-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E&quot;)]" />
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-8 pt-safe text-center">
        <motion.img
          src={`${import.meta.env.BASE_URL}pwa-192.png`}
          alt=""
          className="h-24 w-24 drop-shadow-[0_20px_40px_rgba(255,59,59,0.35)]"
          initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 14 }}
        />
        <motion.h1 className="mt-8 text-[3.25rem] font-extrabold leading-none tracking-[-0.045em]" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
          Pipoca
        </motion.h1>
        <motion.p className="mt-4 max-w-xs text-balance text-lg text-muted" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
          O cinema de vocês dois. Listas, notas, sorteio e match pra decidir o filme de hoje.
        </motion.p>
        {inviteCode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 rounded-2xl border border-line bg-surface/80 px-4 py-3 text-sm">
            💌 Você recebeu um convite <span className="font-mono font-bold tracking-widest">{inviteCode}</span>. Entre para aceitar.
          </motion.div>
        )}
      </div>

      <motion.div className="relative mx-auto w-full max-w-sm px-6 pb-10" style={{ paddingBottom: 'calc(var(--safe-bottom) + 40px)' }} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <label className="sr-only" htmlFor="login-email">E-mail</label>
          <input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
            aria-invalid={!!error}
          />
          <div className="relative">
            <label className="sr-only" htmlFor="login-senha">Senha</label>
            <input
              id="login-senha"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${field} pr-12`}
              aria-invalid={!!error}
              aria-describedby={error ? 'login-erro' : undefined}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:text-fg"
              aria-label={show ? 'Esconder senha' : 'Mostrar senha'}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && (
            <p id="login-erro" role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" variant="accent" className="mt-1 w-full" disabled={loading}>
            {loading ? <><Loader2 size={18} className="animate-spin" /> Entrando…</> : 'Entrar'}
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-subtle">Só vocês dois têm conta aqui. Esqueceu a senha? Dá pra redefinir no painel do Supabase.</p>
      </motion.div>
    </main>
  )
}
