import { motion } from 'framer-motion'
import { useRef } from 'react'
import { Star } from 'lucide-react'
import { clampScore, formatScore } from '@/lib/ratings'
import { cn } from '@/lib/utils'

function StarShape({ fill, size, color }: { fill: number; size: number; color: string }) {
  return (
    <span className="relative inline-block" style={{ width: size, height: size }}>
      <Star size={size} className="absolute inset-0 text-white/15" fill="currentColor" strokeWidth={0} />
      <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
        <Star size={size} fill={color} strokeWidth={0} style={{ color }} />
      </span>
    </span>
  )
}

/** Estrelas somente leitura (aceita meias). */
export function Stars({ value, size = 14, color = '#ffc940', className }: { value: number | null | undefined; size?: number; color?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={value ? `${formatScore(value)} de 5 estrelas` : 'Sem nota'}>
      {[1, 2, 3, 4, 5].map((i) => (
        <StarShape key={i} size={size} color={color} fill={Math.max(0, Math.min(1, (value ?? 0) - (i - 1)))} />
      ))}
    </span>
  )
}

/** Seletor de nota de 0,5 a 5: toque ou arraste; setas do teclado também funcionam. */
export function StarInput({ value, onChange, size = 40, color = '#ffc940' }: { value: number | null; onChange: (v: number) => void; size?: number; color?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const fromX = (clientX: number) => {
    const rect = ref.current!.getBoundingClientRect()
    return clampScore(Math.ceil(((clientX - rect.left) / rect.width) * 10) / 2)
  }
  return (
    <div className="flex flex-col items-center">
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Sua nota"
        aria-valuemin={0.5}
        aria-valuemax={5}
        aria-valuenow={value ?? 0}
        aria-valuetext={value ? `${formatScore(value)} estrelas` : 'sem nota'}
        className="flex touch-none select-none gap-1.5 rounded-xl outline-none"
        onPointerDown={(e) => {
          ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
          onChange(fromX(e.clientX))
        }}
        onPointerMove={(e) => e.buttons === 1 && onChange(fromX(e.clientX))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(clampScore((value ?? 0) + 0.5))
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(clampScore((value ?? 1) - 0.5))
        }}
      >
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.max(0, Math.min(1, (value ?? 0) - (i - 1)))
          return (
            <motion.span key={`${i}-${fill}`} initial={fill > 0 ? { scale: 0.6, rotate: -15 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14, delay: fill > 0 ? (i - 1) * 0.03 : 0 }}>
              <StarShape size={size} color={color} fill={fill} />
            </motion.span>
          )
        })}
      </div>
      <p className="mt-2 h-5 text-sm font-semibold tabular-nums" style={{ color: value ? color : undefined }}>
        {value ? `${formatScore(value)} de 5` : 'Toque nas estrelas'}
      </p>
    </div>
  )
}
