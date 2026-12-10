import { motion } from 'framer-motion'
import { PosterCard } from '@/components/title/PosterCard'
import { TitleRow } from '@/components/title/TitleRow'
import type { Title } from '@/lib/tmdb'

/** Grade de pôsteres ou lista, com entrada animada. */
export function TitleCollection({ titles, view, renderSub, renderRight }: { titles: Title[]; view: 'grid' | 'list'; renderSub?: (t: Title) => React.ReactNode; renderRight?: (t: Title) => React.ReactNode }) {
  if (view === 'list') {
    return (
      <div className="grid gap-2 px-5 md:grid-cols-2">
        {titles.map((t, i) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.02 }}>
            <TitleRow t={t} sub={renderSub?.(t)} right={renderRight?.(t)} />
          </motion.div>
        ))}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-5 px-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
      {titles.map((t, i) => (
        <motion.div key={t.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i, 12) * 0.02 }}>
          <PosterCard t={t} showMeta footer={renderSub ? <div className="text-[11px]">{renderSub(t)}</div> : undefined} />
        </motion.div>
      ))}
    </div>
  )
}
