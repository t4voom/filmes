import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

/** Carrossel horizontal com scroll-snap. */
export function Carousel({ title, subtitle, to, children, loading, itemWidth = 'w-[118px] sm:w-[150px]' }: { title: ReactNode; subtitle?: ReactNode; to?: string; children?: ReactNode; loading?: boolean; itemWidth?: string }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-end justify-between px-5">
        <div className="min-w-0">
          <h2 className="text-heading">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {to && (
          <Link to={to} className="flex shrink-0 items-center text-sm font-semibold text-muted hover:text-fg">
            Ver tudo <ChevronRight size={16} />
          </Link>
        )}
      </div>
      <div className="no-scrollbar snap-row flex gap-3 overflow-x-auto px-5 pb-2">
        {loading
          ? Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={`${itemWidth} shrink-0`}>
                <Skeleton className="aspect-[2/3] w-full rounded-[14px]" />
              </div>
            ))
          : children}
      </div>
    </section>
  )
}

export function CarouselItem({ children, width = 'w-[118px] sm:w-[150px]' }: { children: ReactNode; width?: string }) {
  return <div className={`${width} shrink-0 snap-start`}>{children}</div>
}
