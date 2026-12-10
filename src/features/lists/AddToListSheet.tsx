import { Check, Trash2, ArrowLeftRight } from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import { Segmented } from '@/components/ui/segmented'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { Avatar } from '@/components/ui/avatar'
import { PeopleStack } from '@/components/title/PeopleStack'
import { useMeData } from '@/data/me'
import { emptyLibrary, entriesFor, STATUS_LABEL, useLibrary, useLibraryActions, type ListStatus, type Scope } from '@/data/library'
import type { Title, TmdbItem } from '@/lib/tmdb'
import { cn } from '@/lib/utils'

const statuses: ListStatus[] = ['quero_ver', 'assistindo', 'ja_vi']

/**
 * Bottom sheet para adicionar/mover/remover um título.
 * Um toque escolhe "minha lista" ou "lista do casal".
 */
export function AddToListSheet({
  item,
  open,
  onClose,
  onWatched,
}: {
  item: TmdbItem | Title | null
  open: boolean
  onClose: () => void
  /** chamado quando o título vai para "Já vi" (abre a avaliação) */
  onWatched?: (scope: Scope) => void
}) {
  const me = useMeData()
  const { data: lib = emptyLibrary } = useLibrary()
  const actions = useLibraryActions()
  if (!item) return null

  const entries = entriesFor(lib, item.id)
  const mine = entries.find((e) => e.user_id === me.userId)
  const ours = entries.find((e) => e.couple_id)

  const add = (scope: Scope, status: ListStatus = 'quero_ver') =>
    actions.add.mutate(
      { item, scope, status },
      {
        onSuccess: () => {
          toast.success(scope === 'couple' ? 'Adicionado à lista do casal 💑' : 'Adicionado à sua lista')
          if (status === 'ja_vi') onWatched?.(scope)
        },
        onError: toast.error,
      },
    )

  const setStatus = (id: string, status: ListStatus, scope: Scope) =>
    actions.update.mutate({ id, status }, { onSuccess: () => status === 'ja_vi' && onWatched?.(scope), onError: toast.error })

  const renderRow = (scope: Scope) => {
    const entry = scope === 'me' ? mine : ours
    const other = scope === 'me' ? ours : mine
    const disabled = scope === 'couple' && !me.couple
    return (
      <div className={cn('rounded-card border p-4 transition-colors', entry ? 'border-line-strong bg-surface-3' : 'border-line bg-surface')}>
        <div className="flex items-center gap-3">
          {scope === 'me' ? <Avatar src={me.profile.avatar_url} name={me.profile.display_name} color={me.profile.color} size={34} /> : <PeopleStack people={[me.profile, me.partner]} size={30} />}
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{scope === 'me' ? 'Minha lista' : 'Lista do casal'}</p>
            <p className="text-xs text-muted">{disabled ? 'Crie ou entre num casal nas Configurações' : entry ? STATUS_LABEL[entry.status] : 'Ainda não está aqui'}</p>
          </div>
          {!entry ? (
            <Button size="sm" variant={scope === 'couple' ? 'accent' : 'primary'} disabled={disabled || actions.add.isPending} onClick={() => add(scope)}>
              Adicionar
            </Button>
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-success/15 text-success">
              <Check size={18} />
            </span>
          )}
        </div>
        {entry && (
          <div className="mt-4 space-y-3">
            <Segmented value={entry.status} onChange={(s) => setStatus(entry.id, s, scope)} options={statuses.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
            <div className="flex gap-2">
              {!other && !(scope === 'me' && !me.couple) && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1"
                  onClick={() =>
                    actions.update.mutate(
                      { id: entry.id, scope: scope === 'me' ? 'couple' : 'me' },
                      { onSuccess: () => toast.success(scope === 'me' ? 'Movido para a lista do casal' : 'Movido para a sua lista'), onError: toast.error },
                    )
                  }
                >
                  <ArrowLeftRight size={15} /> Mover para {scope === 'me' ? 'o casal' : 'a minha'}
                </Button>
              )}
              <Button
                size="sm"
                variant="danger"
                className={other || (scope === 'me' && !me.couple) ? 'flex-1' : ''}
                onClick={() => actions.remove.mutate(entry.id, { onSuccess: () => toast.success('Removido'), onError: toast.error })}
              >
                <Trash2 size={15} /> Remover
              </Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  const customLists = lib.customLists.filter((l) => l.user_id === me.userId || l.couple_id)

  return (
    <Sheet open={open} onClose={onClose} title={item.title}>
      <div className="space-y-3">
        {renderRow('couple')}
        {renderRow('me')}
      </div>
      {customLists.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Listas personalizadas</p>
          <div className="flex flex-wrap gap-2">
            {customLists.map((l) => {
              const on = l.items.some((i) => i.title_id === item.id)
              return (
                <button
                  key={l.id}
                  onClick={() => actions.toggleInList.mutate({ listId: l.id, item, on: !on }, { onError: toast.error })}
                  className={cn('flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors', on ? 'border-transparent text-bg' : 'border-line bg-surface text-muted')}
                  style={on ? { background: l.color } : undefined}
                >
                  <span>{l.emoji}</span> {l.name} {on && <Check size={14} />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </Sheet>
  )
}
