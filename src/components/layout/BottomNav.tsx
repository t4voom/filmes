import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, Home, Library, Search, Shuffle } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/buscar', label: 'Buscar', icon: Search },
  { to: '/sortear', label: 'Sortear', icon: Shuffle, primary: true },
  { to: '/listas', label: 'Listas', icon: Library },
  { to: '/atividade', label: 'Feed', icon: Activity },
]

export function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4"
      style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}
    >
      <div className="glass flex w-full max-w-md items-center justify-between rounded-full border border-line px-2 py-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.8)]">
        {items.map(({ to, label, icon: Icon, end, primary }) => {
          const active = end ? pathname === to : pathname.startsWith(to)
          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              aria-label={label}
              className={cn('relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-semibold transition-colors', active ? 'text-fg' : 'text-subtle')}
            >
              {active && !primary && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/[0.07]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
              )}
              {primary ? (
                <span className="relative -my-1 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-[0_8px_24px_-6px_rgb(255_59_59/0.8)]">
                  <Icon size={21} strokeWidth={2.4} />
                </span>
              ) : (
                <Icon className="relative" size={21} strokeWidth={active ? 2.4 : 2} />
              )}
              {!primary && <span className="relative">{label}</span>}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
