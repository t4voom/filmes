import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Poster } from '@/components/title/Poster'
import type { Profile } from '@/data/me'
import { celebrate } from '@/lib/confetti'
import type { Title } from '@/lib/tmdb'

export function MatchOverlay({ title, me, partner, onWatch, onContinue }: { title: Title; me: Profile; partner: Profile | null; onWatch: () => void; onContinue: () => void }) {
  useEffect(() => {
    celebrate([me.color, partner?.color ?? me.color])
    navigator.vibrate?.([60, 60, 120])
  }, [me.color, partner?.color])
  return (
    <motion.div className="fixed inset-0 z-[65] flex flex-col items-center justify-center overflow-hidden bg-black/85 px-8 text-center backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="alertdialog" aria-label={`Match em ${title.title}`}>
      <div aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(60% 40% at 30% 40%, ${me.color}55, transparent), radial-gradient(60% 40% at 70% 60%, ${partner?.color ?? me.color}55, transparent)` }} />
      <motion.h1
        className="relative bg-gradient-to-r bg-clip-text px-4 text-[4.5rem] font-black italic leading-none tracking-[-0.05em] text-transparent"
        style={{ backgroundImage: `linear-gradient(90deg, ${me.color}, #fff, ${partner?.color ?? me.color})` }}
        initial={{ scale: 3, opacity: 0, rotate: -10 }}
        animate={{ scale: 1, opacity: 1, rotate: -4 }}
        transition={{ type: 'spring', stiffness: 220, damping: 13 }}
      >
        MATCH!
      </motion.h1>
      <div className="relative mt-8 flex items-center justify-center">
        <motion.div initial={{ x: -120, opacity: 0 }} animate={{ x: 18, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.15 }} className="z-10">
          <Avatar src={me.avatar_url} name={me.display_name} color={me.color} size={64} />
        </motion.div>
        <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.3 }} className="z-20 w-28 overflow-hidden rounded-2xl border-2 border-white shadow-[0_0_60px_rgba(255,255,255,0.35)]">
          <Poster path={title.poster_path} alt={title.title} size="w342" eager />
        </motion.div>
        {partner && (
          <motion.div initial={{ x: 120, opacity: 0 }} animate={{ x: -18, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.15 }} className="z-10">
            <Avatar src={partner.avatar_url} name={partner.display_name} color={partner.color} size={64} />
          </motion.div>
        )}
      </div>
      <motion.p className="relative mt-6 text-lg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        Vocês dois querem ver <span className="font-bold">{title.title}</span> 💘
      </motion.p>
      <motion.div className="relative mt-8 flex w-full max-w-xs flex-col gap-2" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }}>
        <Button variant="accent" size="lg" onClick={onWatch}>Bora assistir esse</Button>
        <Button variant="ghost" onClick={onContinue}>Continuar deslizando</Button>
      </motion.div>
    </motion.div>
  )
}
