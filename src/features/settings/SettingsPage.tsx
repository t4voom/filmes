import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, ChevronRight, Download, KeyRound, LogOut, Sparkles, UserMinus } from 'lucide-react'
import { Page, PageHeader } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { toast } from '@/components/ui/toast'
import { emptyLibrary, useLibrary } from '@/data/library'
import { useCoupleActions, useMeData, useUpdateProfile } from '@/data/me'
import { useAuth } from '@/features/auth/AuthProvider'
import { CoupleSetup } from '@/features/couple/CoupleSetup'
import { InviteCard } from '@/features/couple/InviteCard'
import { downloadText, libraryCsv } from '@/lib/csv'
import { errorMessage } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import { COMMON_PROVIDERS, img, tmdb, type ProviderInfo } from '@/lib/tmdb'
import { cn } from '@/lib/utils'
import { ColorPicker, EmojiPicker, TextField } from './ProfileFields'

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-surface p-5">
      <h2 className="text-heading">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Row({ icon, label, to, onClick, danger }: { icon: ReactNode; label: string; to?: string; onClick?: () => void; danger?: boolean }) {
  const cls = cn('flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-[15px] font-medium transition-colors hover:bg-white/[0.04]', danger && 'text-danger')
  const inner = (
    <>
      <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2', danger ? 'text-danger' : 'text-muted')}>{icon}</span>
      <span className="flex-1">{label}</span>
      {to && <ChevronRight size={18} className="text-subtle" />}
    </>
  )
  return to ? <Link to={to} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>
}

function ProfileSection() {
  const me = useMeData()
  const update = useUpdateProfile()
  const [name, setName] = useState(me.profile.display_name ?? '')
  const save = (patch: Parameters<typeof update.mutate>[0]) => update.mutate(patch, { onError: toast.error })
  const commitName = () => {
    const v = name.trim()
    if (v && v !== me.profile.display_name) save({ display_name: v.slice(0, 40) })
  }
  return (
    <Section title="Seu perfil" description="Sua cor aparece nas notas, no feed e nas estatísticas.">
      <div className="mb-5 flex items-center gap-4">
        <Avatar src={me.profile.avatar_url} name={me.profile.display_name} color={me.profile.color} emoji={me.profile.emoji} size={64} />
        <div className="min-w-0 flex-1">
          <TextField label="Nome" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={commitName} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
        </div>
      </div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Cor</p>
      <ColorPicker value={me.profile.color} onChange={(color) => save({ color })} disabledColor={me.partner?.color} />
      <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-subtle">Emoji</p>
      <EmojiPicker value={me.profile.emoji ?? ''} onChange={(emoji) => save({ emoji })} />
    </Section>
  )
}

function CoupleSection() {
  const me = useMeData()
  const { leave } = useCoupleActions()
  const [confirm, setConfirm] = useState(false)

  if (!me.couple) {
    return (
      <Section title="Casal" description="Crie um casal e mande o código, ou entre com o código que recebeu.">
        <CoupleSetup />
      </Section>
    )
  }

  return (
    <Section title="Casal">
      {me.partner ? (
        <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
          <div className="flex -space-x-2">
            <Avatar src={me.profile.avatar_url} name={me.profile.display_name} color={me.profile.color} size={40} />
            <Avatar src={me.partner.avatar_url} name={me.partner.display_name} color={me.partner.color} emoji={me.partner.emoji} size={40} />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold">Você & {me.partner.display_name}</p>
            <p className="text-xs text-muted">Juntos no Pipoca desde {new Date(me.couple.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</p>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">Seu par ainda não entrou. Mande o código ou o link:</p>
          <InviteCard code={me.couple.invite_code} canRegenerate />
        </>
      )}
      <button type="button" onClick={() => setConfirm(true)} className="mt-4 flex items-center gap-2 text-sm font-medium text-danger hover:underline">
        <UserMinus size={16} /> Sair do casal
      </button>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Sair do casal?">
        <div className="space-y-3 text-sm text-muted">
          <p>Você deixa de ver as listas, o progresso e o feed do casal{me.partner ? `, e ${me.partner.display_name} deixa de ver suas listas pessoais e notas` : ''}.</p>
          <p>Suas listas pessoais e notas continuam com você. {me.partner ? 'As listas do casal ficam com quem continuar.' : 'Como ninguém mais está no casal, as listas do casal serão apagadas.'}</p>
          <p>Dá para formar um casal de novo depois, com um código novo.</p>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <Button
            variant="danger"
            size="lg"
            disabled={leave.isPending}
            onClick={() =>
              leave.mutate(undefined, {
                onSuccess: () => {
                  setConfirm(false)
                  toast.info('Você saiu do casal.')
                },
                onError: toast.error,
              })
            }
          >
            Sim, sair do casal
          </Button>
          <Button variant="ghost" onClick={() => setConfirm(false)}>Cancelar</Button>
        </div>
      </Sheet>
    </Section>
  )
}

function ProvidersSection() {
  const me = useMeData()
  const update = useUpdateProfile()
  const [all, setAll] = useState(false)
  const { data } = useQuery({ queryKey: ['tmdb', 'providers', 'movie'], queryFn: () => tmdb.providers('movie'), staleTime: 7 * 24 * 3600_000 })
  const mine = me.profile.providers ?? []
  const list: ProviderInfo[] = data?.length ? data : COMMON_PROVIDERS
  const common = new Set(COMMON_PROVIDERS.map((p) => p.provider_id))
  const sorted = [...list].sort((a, b) => Number(mine.includes(b.provider_id)) - Number(mine.includes(a.provider_id)) || Number(common.has(b.provider_id)) - Number(common.has(a.provider_id)))
  const shown = all ? sorted : sorted.filter((p) => common.has(p.provider_id) || mine.includes(p.provider_id)).slice(0, 14)
  const toggle = (id: number) => {
    const next = mine.includes(id) ? mine.filter((x) => x !== id) : [...mine, id]
    update.mutate({ providers: next }, { onError: toast.error })
  }
  return (
    <Section title="Streamings que vocês assinam" description="Aparecem destacados em “onde assistir” e no filtro do sorteio.">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shown.map((p) => {
          const on = mine.includes(p.provider_id)
          return (
            <button
              key={p.provider_id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(p.provider_id)}
              className={cn('flex items-center gap-2.5 rounded-2xl border p-2 text-left text-sm font-medium transition-colors', on ? 'border-success/50 bg-success/10' : 'border-line bg-surface-2 hover:border-line-strong')}
            >
              {p.logo_path ? (
                <img src={img(p.logo_path, 'w92')!} alt="" className="h-8 w-8 rounded-lg" loading="lazy" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-3 text-xs font-bold">{p.provider_name[0]}</span>
              )}
              <span className="min-w-0 flex-1 truncate">{p.provider_name}</span>
              {on && <span className="text-success" aria-hidden>✓</span>}
            </button>
          )
        })}
      </div>
      {list.length > shown.length && (
        <button type="button" className="mt-3 text-sm font-medium text-muted hover:text-fg" onClick={() => setAll(true)}>
          Ver todas ({list.length})
        </button>
      )}
    </Section>
  )
}

function PasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pass, setPass] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const close = () => {
    setPass('')
    setAgain('')
    setError(null)
    onClose()
  }
  const save = async () => {
    if (pass.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.')
    if (pass !== again) return setError('As duas senhas não são iguais.')
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.updateUser({ password: pass })
    setBusy(false)
    if (err) return setError(/same|different from the old/i.test(err.message) ? 'A senha nova precisa ser diferente da atual.' : errorMessage(err))
    toast.success('Senha trocada! 🔑')
    close()
  }
  return (
    <Sheet open={open} onClose={close} title="Trocar senha">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <TextField label="Senha nova" type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
        <TextField label="Repita a senha nova" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
        {error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" variant="accent" size="lg" className="mt-2" disabled={busy}>Salvar senha</Button>
      </form>
    </Sheet>
  )
}

export default function SettingsPage() {
  const me = useMeData()
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const { data: lib = emptyLibrary } = useLibrary()
  const [passOpen, setPassOpen] = useState(false)

  const exportCsv = () => {
    const csv = libraryCsv({ meId: me.userId, partnerId: me.partner?.id ?? null, partnerName: me.partner?.display_name ?? null, ...lib })
    downloadText(csv, `pipoca-${new Date().toISOString().slice(0, 10)}.csv`)
    toast.success('Planilha baixada! 📄')
  }

  return (
    <Page>
      <PageHeader title="Configurações" back />
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-5">
        <ProfileSection />
        <CoupleSection />
        <ProvidersSection />
        <section className="rounded-card border border-line bg-surface p-2">
          <Row icon={<BarChart3 size={18} />} label="Estatísticas" to="/estatisticas" />
          <Row icon={<Sparkles size={18} />} label="Retrospectiva" to="/retrospectiva" />
          <Row icon={<Download size={18} />} label="Exportar tudo em planilha (CSV)" onClick={exportCsv} />
          <Row icon={<KeyRound size={18} />} label="Trocar senha" onClick={() => setPassOpen(true)} />
          <Row
            icon={<LogOut size={18} />}
            label="Sair da conta"
            danger
            onClick={async () => {
              await signOut()
              navigate('/', { replace: true })
            }}
          />
        </section>
        <PasswordSheet open={passOpen} onClose={() => setPassOpen(false)} />
        <footer className="px-2 pb-4 pt-2 text-center text-xs leading-relaxed text-subtle">
          <p>Pipoca 🍿 · feito para assistir a dois</p>
          <p className="mt-1">Dados de filmes e séries: TMDB. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
        </footer>
      </div>
    </Page>
  )
}
