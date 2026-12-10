import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Container padrão das telas: respeita safe areas e deixa espaço para a nav flutuante. */
export function Page({ children, className, bare }: { children: ReactNode; className?: string; bare?: boolean }) {
  return (
    <main className={cn('mx-auto w-full max-w-6xl px-safe', !bare && 'pt-safe', className)} style={{ paddingBottom: 'calc(var(--safe-bottom) + 110px)' }}>
      {children}
    </main>
  )
}

export function PageHeader({ title, subtitle, back, right }: { title: ReactNode; subtitle?: ReactNode; back?: boolean; right?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="flex items-end justify-between gap-3 px-5 pb-4 pt-5">
      <div className="min-w-0">
        {back && (
          <button onClick={() => navigate(-1)} className="-ml-2 mb-1 flex items-center text-sm font-medium text-muted hover:text-fg">
            <ChevronLeft size={20} /> Voltar
          </button>
        )}
        <h1 className="text-title text-balance">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  )
}
