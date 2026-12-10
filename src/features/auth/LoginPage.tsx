import { motion } from 'framer-motion'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from './AuthProvider'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export function LoginPage({ inviteCode }: { inviteCode?: string | null }) {
  const { signInWithGoogle } = useAuth()
  const [loading, setLoading] = useState(false)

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
        <Button
          size="lg"
          className="w-full"
          disabled={loading}
          onClick={async () => {
            setLoading(true)
            try {
              await signInWithGoogle()
            } catch (e) {
              toast.error(e)
              setLoading(false)
            }
          }}
        >
          <GoogleIcon /> {loading ? 'Abrindo o Google…' : 'Entrar com Google'}
        </Button>
        <p className="mt-4 text-center text-xs text-subtle">Só vocês dois veem o que é de vocês.</p>
      </motion.div>
    </main>
  )
}
