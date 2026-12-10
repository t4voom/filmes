import { useState } from 'react'
import { Film } from 'lucide-react'
import { img } from '@/lib/tmdb'
import { cn } from '@/lib/utils'

/**
 * Pôster com placeholder borrado: carrega primeiro a versão minúscula (w92, borrada)
 * e troca pela grande com fade quando ela chega. Lazy loading nativo.
 */
export function Poster({
  path,
  alt,
  size = 'w342',
  className,
  eager,
}: {
  path: string | null | undefined
  alt: string
  size?: 'w185' | 'w342' | 'w500' | 'w780'
  className?: string
  eager?: boolean
}) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const full = img(path, size)
  const tiny = img(path, 'w92')
  return (
    <div className={cn('relative aspect-[2/3] overflow-hidden bg-surface-2', className)}>
      {full && !failed ? (
        <>
          <img src={tiny!} alt="" aria-hidden className={cn('absolute inset-0 h-full w-full scale-110 object-cover blur-md transition-opacity duration-500', loaded && 'opacity-0')} />
          <img
            src={full}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')}
          />
        </>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-subtle">
          <Film size={28} />
          <span className="line-clamp-3 text-xs font-medium">{alt}</span>
        </div>
      )}
    </div>
  )
}

export function Backdrop({ path, alt, className }: { path: string | null | undefined; alt: string; className?: string }) {
  const [loaded, setLoaded] = useState(false)
  const full = img(path, 'w1280')
  return (
    <div className={cn('relative overflow-hidden bg-surface', className)}>
      {full && (
        <>
          <img src={img(path, 'w300') ?? undefined} alt="" aria-hidden className={cn('absolute inset-0 h-full w-full scale-110 object-cover blur-xl transition-opacity duration-700', loaded && 'opacity-0')} />
          <img src={full} alt={alt} onLoad={() => setLoaded(true)} className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-700', loaded ? 'opacity-100' : 'opacity-0')} />
        </>
      )}
    </div>
  )
}
