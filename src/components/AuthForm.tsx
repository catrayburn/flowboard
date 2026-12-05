import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../supabase'
import { Button, Field, LogoMark, Tabs, TextInput } from '../ui'

type Mode = 'signin' | 'signup'

export default function AuthForm() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMessage({ text: error.message, error: true })
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setMessage({ text: error.message, error: true })
      else if (!data.session) setMessage({ text: 'Check your email to confirm your account, then sign in.', error: false })
    }
    setBusy(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <LogoMark large />
        <h1 className="auth-title">FlowBoard</h1>
        <p className="text-body-sm muted">Sign in to manage your boards</p>
      </div>
      <form className="auth-card" onSubmit={(e) => void submit(e)}>
        <Tabs
          tabs={[
            { id: 'signin', label: 'Password' },
            { id: 'signup', label: 'Sign up' },
          ]}
          value={mode}
          onChange={(m) => {
            setMode(m)
            setMessage(null)
          }}
        />
        <div className="modal-body">
          <Field label="Email Address">
            <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required autoFocus />
          </Field>
          <Field label="Password">
            <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
              // New accounts need 8+ characters; existing accounts with shorter passwords can still sign in.
              minLength={mode === 'signup' ? 8 : undefined}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              required
            />
          </Field>
          {message && <p className={`notice ${message.error ? 'notice-error' : 'notice-info'}`}>{message.text}</p>}
          <Button type="submit" block disabled={busy}>
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </Button>
        </div>
      </form>
    </div>
  )
}
