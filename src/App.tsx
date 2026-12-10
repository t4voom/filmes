import { Button } from '@/components/ui/button'

export function App() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 pt-safe pb-safe text-center">
      <img src={`${import.meta.env.BASE_URL}pwa-192.png`} alt="" className="h-24 w-24" />
      <h1 className="text-display">Pipoca</h1>
      <p className="max-w-sm text-muted">Filmes e séries a dois. Em construção…</p>
      <Button variant="accent" size="lg">Em breve</Button>
    </main>
  )
}
