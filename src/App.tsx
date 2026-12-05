import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import AppLayout from './components/AppLayout'
import AuthForm from './components/AuthForm'
import Board from './components/Board'
import Dashboard from './components/Dashboard'
import DesignSystem from './components/DesignSystem'
import { LogoMark } from './ui'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // Only the signed-out home page should appear in search results. Every other URL (boards, the
  // design system, or a private link opened while signed out) is marked noindex.
  const { pathname } = useLocation()
  const indexable = !session && pathname === '/'
  useEffect(() => {
    if (!ready) return // Keep the static value from index.html until we know whether someone is signed in.
    const robots = document.querySelector('meta[name="robots"]')
    robots?.setAttribute('content', indexable ? 'index, follow' : 'noindex, nofollow')
  }, [ready, indexable])

  if (!ready)
    return (
      <div className="app-loading" role="status">
        <LogoMark large />
        <span className="spinner" aria-hidden="true" />
        <span className="sr-only">Loading FlowBoard…</span>
      </div>
    )
  if (!session) return <AuthForm />

  const { id, email } = session.user
  return (
    <Routes>
      <Route element={<AppLayout email={email ?? ''} />}>
        <Route path="/" element={<Dashboard key={id} userId={id} />} />
        <Route path="/boards/:id" element={<Board />} />
        <Route path="/design-system" element={<DesignSystem />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
