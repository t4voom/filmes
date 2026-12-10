import { AnimatePresence, motion } from 'framer-motion'
import { WifiOff } from 'lucide-react'
import { useOnline } from '@/hooks/useOnline'

export function OfflineBanner() {
  const online = useOnline()
  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          className="fixed inset-x-0 top-0 z-50 flex justify-center"
          style={{ paddingTop: 'calc(var(--safe-top) + 6px)' }}
        >
          <div className="glass flex items-center gap-2 rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-warning">
            <WifiOff size={14} /> Sem internet — mostrando o que está salvo
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
