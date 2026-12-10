import { AnimatePresence, motion } from 'framer-motion'
import { useSyncExternalStore } from 'react'
import { AlertCircle, CheckCircle2, Info, WifiOff } from 'lucide-react'
import { toAppError } from '@/lib/errors'

type Kind = 'success' | 'error' | 'info' | 'offline'
interface Toast {
  id: number
  kind: Kind
  text: string
  action?: { label: string; onClick: () => void }
}

let toasts: Toast[] = []
let seq = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function push(kind: Kind, text: string, action?: Toast['action'], ms = 3200) {
  const id = ++seq
  toasts = [...toasts.filter((t) => t.text !== text), { id, kind, text, action }].slice(-3)
  emit()
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    emit()
  }, ms)
}

export const toast = {
  success: (text: string, action?: Toast['action']) => push('success', text, action),
  info: (text: string) => push('info', text),
  error: (e: unknown) => {
    const err = toAppError(e)
    push(err.kind === 'offline' ? 'offline' : 'error', err.message, undefined, 4500)
  },
}

const icons = { success: CheckCircle2, error: AlertCircle, info: Info, offline: WifiOff }

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => toasts,
  )
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4" style={{ paddingTop: 'calc(var(--safe-top) + 12px)' }}>
      <AnimatePresence initial={false}>
        {list.map((t) => {
          const Icon = icons[t.kind]
          return (
            <motion.div
              key={t.id}
              layout
              role="status"
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              className="glass pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-line px-4 py-3 text-sm shadow-2xl"
            >
              <Icon className={t.kind === 'success' ? 'text-success' : t.kind === 'info' ? 'text-muted' : 'text-danger'} size={18} />
              <span className="flex-1">{t.text}</span>
              {t.action && (
                <button className="font-semibold text-accent" onClick={t.action.onClick}>
                  {t.action.label}
                </button>
              )}
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
