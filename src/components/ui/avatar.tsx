import { cn } from '@/lib/utils'

export function Avatar({
  src,
  name,
  color,
  emoji,
  size = 36,
  className,
  ring = true,
}: {
  src?: string | null
  name?: string | null
  color?: string | null
  emoji?: string | null
  size?: number
  className?: string
  ring?: boolean
}) {
  const initials = (name ?? '?').trim().slice(0, 1).toUpperCase()
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center rounded-full bg-surface-3 font-bold', className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        boxShadow: ring && color ? `0 0 0 2px #08080a, 0 0 0 ${size > 48 ? 4 : 3.5}px ${color}` : undefined,
      }}
    >
      {src ? (
        <img src={src} alt={name ?? ''} referrerPolicy="no-referrer" className="h-full w-full rounded-full object-cover" loading="lazy" />
      ) : (
        <span style={{ color: color ?? undefined }}>{initials}</span>
      )}
      {emoji && size >= 32 && (
        <span className="absolute -bottom-1 -right-1 leading-none" style={{ fontSize: Math.max(12, size * 0.36) }}>
          {emoji}
        </span>
      )}
    </span>
  )
}
