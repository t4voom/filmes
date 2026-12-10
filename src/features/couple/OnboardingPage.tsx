import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useMeData, useUpdateProfile } from '@/data/me'
import { ColorPicker, EmojiPicker, TextField } from '@/features/settings/ProfileFields'
import { CoupleSetup } from './CoupleSetup'

export function OnboardingPage({ onDone, inviteCode }: { onDone: () => void; inviteCode?: string | null }) {
  const me = useMeData()
  const update = useUpdateProfile()
  const [step, setStep] = useState<1 | 2>(1)
  const [name, setName] = useState(me.profile.display_name)
  const [color, setColor] = useState(me.profile.color)
  const [emoji, setEmoji] = useState(me.profile.emoji)

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-safe" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
      <div className="flex gap-1.5 pt-6">
        {[1, 2].map((s) => (
          <div key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full bg-fg" initial={false} animate={{ width: step >= s ? '100%' : '0%' }} />
          </div>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.section key="1" className="flex flex-1 flex-col" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }}>
            <h1 className="mt-8 text-title">Oi! Esse é você? 👋</h1>
            <p className="mt-2 text-muted">Sua cor e seu emoji aparecem nas notas, no feed e nas estatísticas.</p>
            <div className="my-8 flex justify-center">
              <Avatar src={me.profile.avatar_url} name={name} color={color} emoji={emoji} size={96} />
            </div>
            <div className="space-y-6">
              <TextField label="Como quer ser chamado(a)" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtle">Sua cor</span>
                <ColorPicker value={color} onChange={setColor} disabledColor={me.partner?.color} />
              </div>
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtle">Seu emoji</span>
                <EmojiPicker value={emoji} onChange={setEmoji} />
              </div>
            </div>
            <div className="flex-1" />
            <Button
              size="lg"
              className="mt-8 w-full"
              disabled={!name.trim() || update.isPending}
              onClick={() =>
                update.mutate(
                  { display_name: name.trim(), color, emoji },
                  { onSuccess: () => (me.partner ? onDone() : setStep(2)), onError: toast.error },
                )
              }
            >
              Continuar <ArrowRight size={18} />
            </Button>
          </motion.section>
        ) : (
          <motion.section key="2" className="flex flex-1 flex-col" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }}>
            <h1 className="mt-8 text-title">Agora, o casal 💑</h1>
            <p className="mb-8 mt-2 text-muted">Um de vocês cria e manda o código; o outro entra com ele.</p>
            <CoupleSetup initialCode={inviteCode} onJoined={onDone} />
            <div className="flex-1" />
            <Button variant="ghost" className="mt-8 w-full text-muted" onClick={onDone}>
              {me.couple ? 'Continuar e esperar lá dentro' : 'Pular por enquanto'}
            </Button>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  )
}
