import { useState } from 'react'
import { Sheet } from '@/components/ui/sheet'
import { Segmented } from '@/components/ui/segmented'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useMeData } from '@/data/me'
import { useLibraryActions, type CustomList, type Scope } from '@/data/library'
import { ColorPicker, EmojiPicker, TextField } from '@/features/settings/ProfileFields'
import { personColors } from '@/styles/tokens'

export function CreateListSheet({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: CustomList | null }) {
  const me = useMeData()
  const { createList, updateList } = useLibraryActions()
  const [name, setName] = useState(editing?.name ?? '')
  const [emoji, setEmoji] = useState(editing?.emoji ?? '🎬')
  const [color, setColor] = useState(editing?.color ?? personColors[2].hex)
  const [scope, setScope] = useState<Scope>(me.couple ? 'couple' : 'me')
  const pending = createList.isPending || updateList.isPending

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'Editar lista' : 'Nova lista'}>
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-card p-4" style={{ background: `${color}22`, border: `1px solid ${color}55` }}>
          <span className="text-3xl">{emoji}</span>
          <span className="text-heading">{name || 'Nome da lista'}</span>
        </div>
        <TextField label="Nome" value={name} maxLength={40} placeholder="Ex.: Noite de terror" onChange={(e) => setName(e.target.value)} />
        {!editing && me.couple && (
          <Segmented value={scope} onChange={setScope} options={[{ value: 'couple', label: 'Do casal' }, { value: 'me', label: 'Só minha' }]} />
        )}
        <EmojiPicker value={emoji} onChange={setEmoji} />
        <ColorPicker value={color} onChange={setColor} />
        <Button
          size="lg"
          className="w-full"
          disabled={!name.trim() || pending}
          onClick={() => {
            const done = { onSuccess: () => { toast.success(editing ? 'Lista atualizada' : 'Lista criada'); onClose() }, onError: toast.error }
            if (editing) updateList.mutate({ id: editing.id, name: name.trim(), emoji, color }, done)
            else createList.mutate({ name: name.trim(), emoji, color, scope }, done)
          }}
        >
          {editing ? 'Salvar' : 'Criar lista'}
        </Button>
      </div>
    </Sheet>
  )
}
