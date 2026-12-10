import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Pencil, Trash2, X } from 'lucide-react'
import { Page, PageHeader } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Sheet } from '@/components/ui/sheet'
import { toast } from '@/components/ui/toast'
import { useMeData } from '@/data/me'
import { emptyLibrary, useLibrary, useLibraryActions } from '@/data/library'
import { CreateListSheet } from './CreateListSheet'
import { TitleCollection } from './TitleCollection'

export default function CustomListPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const me = useMeData()
  const { data: lib = emptyLibrary, isPending } = useLibrary()
  const actions = useLibraryActions()
  const [edit, setEdit] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const list = lib.customLists.find((l) => l.id === id)

  if (!list) return <Page><PageHeader title="Lista" back />{!isPending && <EmptyState emoji="🗂️" title="Lista não encontrada" />}</Page>

  const canEdit = !!list.couple_id || list.user_id === me.userId
  const titles = list.items.map((i) => lib.titles[i.title_id]).filter(Boolean)

  return (
    <Page>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72" style={{ background: `radial-gradient(100% 100% at 50% 0%, ${list.color}40, transparent)` }} />
      <div className="relative">
        <PageHeader
          back
          title={<span>{list.emoji} {list.name}</span>}
          subtitle={`${list.couple_id ? 'Lista do casal' : list.user_id === me.userId ? 'Lista sua' : `Lista de ${me.partner?.display_name}`} · ${titles.length} títulos`}
          right={
            canEdit && (
              <div className="flex gap-2">
                <Button variant="secondary" size="icon" aria-label="Editar lista" onClick={() => setEdit(true)}><Pencil size={17} /></Button>
                <Button variant="secondary" size="icon" aria-label="Apagar lista" onClick={() => setConfirm(true)}><Trash2 size={17} /></Button>
              </div>
            )
          }
        />
        {titles.length ? (
          <TitleCollection
            titles={titles}
            view="list"
            renderRight={
              canEdit
                ? (t) => (
                    <Button variant="ghost" size="icon" aria-label={`Tirar ${t.title} da lista`} onClick={() => actions.toggleInList.mutate({ listId: list.id, item: t, on: false }, { onError: toast.error })}>
                      <X size={18} />
                    </Button>
                  )
                : undefined
            }
          />
        ) : (
          <EmptyState emoji={list.emoji} title="Lista vazia" text="Abra um título e toque em “Adicionar” para colocá-lo nesta lista." action={<Link to="/buscar"><Button variant="accent">Buscar títulos</Button></Link>} />
        )}
      </div>
      {edit && <CreateListSheet open={edit} onClose={() => setEdit(false)} editing={list} />}
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Apagar esta lista?">
        <p className="text-muted">Os títulos continuam nas outras listas; só “{list.name}” some.</p>
        <div className="mt-6 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirm(false)}>Cancelar</Button>
          <Button variant="danger" className="flex-1" onClick={() => actions.deleteList.mutate(list.id, { onSuccess: () => { toast.success('Lista apagada'); navigate('/listas') }, onError: toast.error })}>Apagar</Button>
        </div>
      </Sheet>
    </Page>
  )
}
