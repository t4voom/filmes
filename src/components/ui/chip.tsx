import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  icon?: ReactNode
  color?: string
}

export function Chip({ active, icon, color, className, children, style, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors active:scale-[0.97]',
        active ? 'border-transparent bg-fg text-bg' : 'border-line bg-surface-2 text-muted hover:text-fg',
        className,
      )}
      style={active && color ? { background: color, color: '#0b0b0d', ...style } : style}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}
