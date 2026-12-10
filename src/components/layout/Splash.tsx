import { motion } from 'framer-motion'

export function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true" aria-label="Carregando">
      <motion.img
        src={`${import.meta.env.BASE_URL}pwa-192.png`}
        alt=""
        className="h-20 w-20"
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
      />
    </div>
  )
}
