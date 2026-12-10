import { useState } from 'react'
import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import { StarInput } from '@/components/ui/stars'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useMeData } from '@/data/me'
import { useWatchActions } from '@/data/watch'
import type { Rating } from '@/data/library'
import type { Title } from '@/lib/tmdb'
import { cn } from '@/lib/utils'

export type RateMode = 'watched' | 'rewatch' | 'rate'

/** Avaliação: nota (0,5–5), comentário curto, favorito ❤️ e registro de "assistimos". */
export function RateSheet({ title, mode, existing, open, onClose, onSaved }: { title: Title; mode: RateMode; existing?: Rating; open: boolean; onClose: () => void; onSaved?: () => void }) {
  const me = useMeData()
  const { rate, logWatch } = useWatchActions()
  const [score, setScore] = useState<number | null>(existing?.score ?? null)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [favorite, setFavorite] = useState(existing?.favorite ?? false)
  const [together, setTogether] = useState(!!me.partner)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const logs = mode !== 'rate'

  const save = async () => {
    try {
      if (logs) await logWatch.mutateAsync({ title_id: title.id, together, watched_on: date })
      if (score !== existing?.score || comment !== (existing?.comment ?? '') || favorite !== (existing?.favorite ?? false)) {
        await rate.mutateAsync({ title_id: title.id, score, comment: comment.trim() || null, favorite })
      }
      toast.success(mode === 'rewatch' ? 'Mais uma sessão registrada 🍿' : score ? 'Nota salva ⭐' : 'Registrado!')
      onSaved?.()
      onClose()
    } catch (e) {
      toast.error(e)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={mode === 'rewatch' ? `Viram de novo? 🔁` : mode === 'watched' ? 'E aí, o que achou?' : 'Sua nota'}>
      <p className="mb-6 text-sm text-muted">{title.title}</p>
      <StarInput value={score} onChange={setScore} color={me.profile.color} />

      <div className="mt-6 flex items-start gap-2">
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, 280))}
          placeholder="Um comentário curtinho (opcional)"
          rows={2}
          className="min-h-[52px] flex-1 resize-none rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] outline-none placeholder:text-subtle focus:border-line-strong"
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.8 }}
          aria-pressed={favorite}
          aria-label={favorite ? 'Tirar dos favoritos' : 'Favoritar'}
          onClick={() => setFavorite(!favorite)}
          className={cn('flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border transition-colors', favorite ? 'border-accent/50 bg-accent/15' : 'border-line bg-surface')}
        >
          <motion.span key={String(favorite)} initial={{ scale: favorite ? 0.3 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 12 }}>
            <Heart size={22} className={favorite ? 'fill-accent text-accent' : 'text-muted'} />
          </motion.span>
        </motion.button>
      </div>
      <p className="mt-1 text-right text-[11px] text-subtle">{comment.length}/280</p>

      {logs && (
        <div className="mt-4 space-y-3 rounded-card border border-line bg-surface p-4">
          {me.partner && (
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm">Assistimos juntos 💑</span>
              <input type="checkbox" checked={together} onChange={(e) => setTogether(e.target.checked)} className="h-5 w-5 accent-[#ff3b3b]" />
            </label>
          )}
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">Quando</span>
            <input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className="rounded-lg bg-surface-3 px-2 py-1 text-sm [color-scheme:dark]" />
          </label>
        </div>
      )}

      <Button size="lg" variant="accent" className="mt-6 w-full" disabled={rate.isPending || logWatch.isPending} onClick={save}>
        Salvar
      </Button>
    </Sheet>
  )
}
