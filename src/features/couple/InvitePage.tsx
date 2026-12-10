import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Page, PageHeader } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { useMeData } from '@/data/me'
import { CoupleSetup } from './CoupleSetup'

export default function InvitePage() {
  const { code = '' } = useParams()
  const me = useMeData()
  const navigate = useNavigate()
  const upper = code.toUpperCase()

  useEffect(() => {
    if (me.couple) localStorage.removeItem('pipoca-pending-invite')
  }, [me.couple])

  return (
    <Page>
      <PageHeader title="Convite 💌" back />
      <div className="mx-auto max-w-md px-5">
        {me.couple ? (
          <div className="rounded-card border border-line bg-surface p-6 text-center">
            <p className="text-muted">
              {me.couple.invite_code === upper
                ? 'Esse é o convite do seu próprio casal — mande para o seu par!'
                : me.partner
                  ? `Você já está num casal com ${me.partner.display_name}. Para entrar em outro, saia do atual nas Configurações.`
                  : 'Você já criou um casal. Para usar este convite, saia dele nas Configurações.'}
            </p>
            <Button className="mt-6" onClick={() => navigate('/')}>
              Ir para o início
            </Button>
          </div>
        ) : (
          <CoupleSetup initialCode={upper} onJoined={() => navigate('/')} />
        )}
      </div>
    </Page>
  )
}
