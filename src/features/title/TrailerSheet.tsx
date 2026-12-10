import { Sheet } from '@/components/ui/sheet'
import { youtubeEmbed } from '@/lib/tmdb'

export function TrailerSheet({ videoKey, title, open, onClose }: { videoKey: string | null; title: string; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={`Trailer · ${title}`} className="max-w-3xl">
      {videoKey && open && (
        <div className="aspect-video overflow-hidden rounded-2xl bg-black">
          <iframe
            src={youtubeEmbed(videoKey)}
            title={`Trailer de ${title}`}
            className="h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      )}
    </Sheet>
  )
}
