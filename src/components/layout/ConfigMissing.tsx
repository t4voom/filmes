export function ConfigMissing() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-8 pt-safe text-center">
      <img src={`${import.meta.env.BASE_URL}pwa-192.png`} alt="" className="mx-auto h-20 w-20" />
      <h1 className="mt-6 text-title">Quase lá!</h1>
      <p className="mt-3 text-muted">
        O Pipoca ainda não está ligado ao Supabase. Configure <code className="rounded bg-surface-2 px-1.5 py-0.5 text-fg">VITE_SUPABASE_URL</code> e{' '}
        <code className="rounded bg-surface-2 px-1.5 py-0.5 text-fg">VITE_SUPABASE_ANON_KEY</code> seguindo o guia.
      </p>
      <a className="mt-8 font-semibold text-accent underline-offset-4 hover:underline" href="https://github.com/t4voom/filmes/blob/main/SETUP-SUPABASE.md" target="_blank" rel="noreferrer">
        Abrir SETUP-SUPABASE.md →
      </a>
    </main>
  )
}
