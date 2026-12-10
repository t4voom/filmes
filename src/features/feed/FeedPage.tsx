import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { Page, PageHeader } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Stars } from '@/components/ui/stars'
import { Poster } from '@/components/title/Poster'
import { markFeedSeen, useActivity, type ActivityRow } from '@/data/activity'
import { useMeData, type Me } from '@/data/me'
import { describeActivity, groupBy } from '@/lib/activity'
import { dayLabel, relativeTime } from '@/lib/time'
import { ErrorScreen } from '@/components/layout/ErrorScreen'

type Who = 'all' | 'me' | 'partner'

function ActivityItem({ a, me, index }: { a: ActivityRow; me: Me; index: number }) {
  const d = describeActivity({ type: a.type, actor_id: a.actor_id, data: a.data as Record<string, unknown> })
  const actor = a.actor_id ? me.people[a.actor_id] : null
  const isMe = a.actor_id === me.userId
  const name = isMe ? 'Você' : actor?.display_name ?? 'Seu par'
  const isMatch = a.type === 'match'

  const body = (
    <motion.div
      className="flex gap-3 rounded-card px-3 py-3 transition-colors hover:bg-white/[0.03]"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.03 }}
    >
      <div className="relative shrink-0">
        {isMatch ? (
          <div className="flex -space-x-3">
            <Avatar src={me.profile.avatar_url} name={me.profile.display_name} color={me.profile.color} size={36} />
            {me.partner && <Avatar src={me.partner.avatar_url} name={me.partner.display_name} color={me.partner.color} size={36} />}
          </div>
        ) : (
          <Avatar src={actor?.avatar_url} name={actor?.display_name} color={actor?.color} size={40} />
        )}
        <span aria-hidden className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-surface-2 text-[11px] ring-2 ring-bg">
          {d.emoji}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug text-muted">
          {isMatch ? (
            <>
              <span className="font-semibold text-fg">{d.verb}</span> <span className="font-semibold text-fg">{a.title?.title ?? 'um título'}</span> 💘
            </>
          ) : (
            <>
              <span className="font-semibold" style={{ color: actor?.color ?? undefined }}>{name}</span> {d.verb}
              {a.title && <> <span className="font-semibold text-fg">{a.title.title}</span></>}
              {d.suffix && <> {d.suffix}</>}
            </>
          )}
        </p>
        {d.score ? <Stars value={d.score} size={13} className="mt-1" /> : null}
        {d.comment && (
          <p className="mt-1.5 w-fit max-w-full rounded-2xl rounded-tl-md border border-line bg-surface px-3 py-1.5 text-sm text-fg/90">“{d.comment}”</p>
        )}
        <p className="mt-1 text-xs text-subtle">{relativeTime(a.created_at)}</p>
      </div>
      {a.title && (
        <div className="w-11 shrink-0 overflow-hidden rounded-lg border border-line">
          <Poster path={a.title.poster_path} alt={a.title.title} size="w185" />
        </div>
      )}
    </motion.div>
  )

  return a.title_id ? (
    <Link to={`/titulo/${a.title_id}`} aria-label={`${name} ${d.verb} ${a.title?.title ?? ''}`.trim()} className="block">
      {body}
    </Link>
  ) : (
    body
  )
}

export default function FeedPage() {
  const me = useMeData()
  const { data, isPending, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useActivity()
  const [who, setWho] = useState<Who>('all')

  // abrir o feed marca as novidades como vistas
  const newest = data?.pages[0]?.[0]?.created_at
  useEffect(() => {
    markFeedSeen(me.userId)
  }, [me.userId, newest])

  const groups = useMemo(() => {
    const rows = (data?.pages.flat() ?? []).filter((a) =>
      who === 'all' ? true : who === 'me' ? a.actor_id === me.userId : a.actor_id === me.partner?.id,
    )
    return groupBy(rows, (a) => dayLabel(a.created_at))
  }, [data, who, me.userId, me.partner?.id])

  if (error && !data) return <ErrorScreen error={error} onRetry={() => refetch()} />

  return (
    <Page>
      <PageHeader title="Atividade" subtitle={me.partner ? `O que você e ${me.partner.display_name} andam vendo` : 'Tudo o que você anda vendo'} />
      {me.partner && (
        <div className="px-5 pb-2">
          <Segmented<Who>
            value={who}
            onChange={setWho}
            options={[
              { value: 'all', label: 'Tudo' },
              { value: 'me', label: 'Você' },
              { value: 'partner', label: me.partner.display_name ?? 'Par' },
            ]}
          />
        </div>
      )}

      <div className="mx-auto max-w-2xl px-2">
        {isPending ? (
          <div className="flex flex-col gap-4 px-3 pt-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-4/5" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-16 w-11 rounded-lg" />
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            emoji="🎞️"
            title="Nada por aqui ainda"
            text={who === 'all' ? 'Adicione títulos, dê notas e marque o que assistiram: tudo aparece aqui em tempo real.' : 'Nenhuma atividade com esse filtro.'}
          />
        ) : (
          groups.map((g) => (
            <section key={g.label} className="mt-3">
              <h2 className="sticky top-0 z-10 bg-bg/85 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-subtle backdrop-blur first-letter:uppercase" style={{ top: 'var(--safe-top)' }}>
                {g.label}
              </h2>
              {g.items.map((a, i) => (
                <ActivityItem key={a.id} a={a} me={me} index={i} />
              ))}
            </section>
          ))
        )}
        {hasNextPage && (
          <div className="flex justify-center py-6">
            <Button variant="secondary" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
              {isFetchingNextPage && <Loader2 size={16} className="animate-spin" />} Carregar mais
            </Button>
          </div>
        )}
      </div>
    </Page>
  )
}
