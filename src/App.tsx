import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useMatch } from 'react-router-dom'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { MotionConfig } from 'framer-motion'
import { persister, queryClient } from '@/data/queryClient'
import { useMe } from '@/data/me'
import { useRealtimeSync } from '@/data/realtime'
import { supabaseConfigured } from '@/lib/supabase'
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider'
import { LoginPage } from '@/features/auth/LoginPage'
import { OnboardingPage } from '@/features/couple/OnboardingPage'
import { BottomNav } from '@/components/layout/BottomNav'
import { OfflineBanner } from '@/components/layout/OfflineBanner'
import { Splash } from '@/components/layout/Splash'
import { ErrorScreen } from '@/components/layout/ErrorScreen'
import { ConfigMissing } from '@/components/layout/ConfigMissing'
import { Toaster } from '@/components/ui/toast'
import { HomePage } from '@/features/home/HomePage'

const SearchPage = lazy(() => import('@/features/search/SearchPage'))
const TitlePage = lazy(() => import('@/features/title/TitlePage'))
const ListsPage = lazy(() => import('@/features/lists/ListsPage'))
const CustomListPage = lazy(() => import('@/features/lists/CustomListPage'))
const DrawPage = lazy(() => import('@/features/draw/DrawPage'))
const DuelPage = lazy(() => import('@/features/draw/DuelPage'))
const MatchPage = lazy(() => import('@/features/match/MatchPage'))
const FeedPage = lazy(() => import('@/features/feed/FeedPage'))
const StatsPage = lazy(() => import('@/features/stats/StatsPage'))
const WrappedPage = lazy(() => import('@/features/wrapped/WrappedPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))
const InvitePage = lazy(() => import('@/features/couple/InvitePage'))

const PENDING_INVITE = 'pipoca-pending-invite'

function Shell() {
  const { data: me } = useMe()
  useRealtimeSync(me?.userId, me?.couple?.id)
  const { pathname } = useLocation()
  const hideNav = pathname.startsWith('/retrospectiva') || /^\/sortear\/(match|duelo)/.test(pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <Suspense fallback={<Splash />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/buscar" element={<SearchPage />} />
          <Route path="/titulo/:id" element={<TitlePage />} />
          <Route path="/listas" element={<ListsPage />} />
          <Route path="/listas/:id" element={<CustomListPage />} />
          <Route path="/sortear" element={<DrawPage />} />
          <Route path="/sortear/duelo" element={<DuelPage />} />
          <Route path="/sortear/match" element={<MatchPage />} />
          <Route path="/sortear/match/:sessionId" element={<MatchPage />} />
          <Route path="/atividade" element={<FeedPage />} />
          <Route path="/estatisticas" element={<StatsPage />} />
          <Route path="/retrospectiva" element={<WrappedPage />} />
          <Route path="/config" element={<SettingsPage />} />
          <Route path="/convite/:code" element={<InvitePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {!hideNav && <BottomNav />}
    </>
  )
}

function Gate() {
  const { session, loading, signOut } = useAuth()
  const me = useMe()
  const inviteMatch = useMatch('/convite/:code')
  const inviteFromUrl = inviteMatch?.params.code?.toUpperCase() ?? null
  const [storedInvite, setStoredInvite] = useState(() => localStorage.getItem(PENDING_INVITE))
  const [onboarded, setOnboarded] = useState(false)
  const pendingInvite = inviteFromUrl ?? storedInvite

  useEffect(() => {
    if (inviteFromUrl) localStorage.setItem(PENDING_INVITE, inviteFromUrl)
  }, [inviteFromUrl])

  if (!supabaseConfigured) return <ConfigMissing />
  if (loading) return <Splash />
  if (!session) return <LoginPage inviteCode={inviteFromUrl ?? pendingInvite} />
  if (me.isPending) return <Splash />
  if (me.isError && !me.data) return <ErrorScreen error={me.error} onRetry={() => me.refetch()} onSignOut={signOut} />

  const data = me.data!
  const doneKey = `pipoca-onboarded-${data.userId}`
  const needsOnboarding = !onboarded && !localStorage.getItem(doneKey) && !data.partner
  if (needsOnboarding || (pendingInvite && !data.couple)) {
    return (
      <OnboardingPage
        inviteCode={pendingInvite}
        onDone={() => {
          localStorage.setItem(doneKey, '1')
          localStorage.removeItem(PENDING_INVITE)
          setStoredInvite(null)
          setOnboarded(true)
        }}
      />
    )
  }
  return <Shell />
}

export function App() {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 * 7, buster: 'v1' }}>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <HashRouter>
            <OfflineBanner />
            <Gate />
            <Toaster />
          </HashRouter>
        </AuthProvider>
      </MotionConfig>
    </PersistQueryClientProvider>
  )
}
