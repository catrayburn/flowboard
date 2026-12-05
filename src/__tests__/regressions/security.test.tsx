/**
 * Regression tests for the security audit (Dec 5 2026). The database rules themselves live in
 * Supabase; these lock in the client-side limits that mirror them and the migration that set them.
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import migration from '../../../supabase/migrations/20261205120000_harden_permissions.sql?raw'
import AuthForm from '../../components/AuthForm'
import CardModal from '../../components/CardModal'
import { ToastProvider } from '../../toast/ToastProvider'

describe('card text limits match the database constraints', () => {
  it('caps name at 200, assignee at 100 and description at 5,000 characters', () => {
    render(<CardModal card={null} defaultStatus="backlog" onSave={() => {}} onClose={() => {}} />)
    expect(screen.getByRole('textbox', { name: /^name/i })).toHaveAttribute('maxlength', '200')
    expect(screen.getByRole('textbox', { name: /^assignee/i })).toHaveAttribute('maxlength', '100')
    expect(screen.getByRole('textbox', { name: /^description/i })).toHaveAttribute('maxlength', '5000')
  })

  it('the migration defines the same limits', () => {
    expect(migration).toMatch(/char_length\(title\) <= 200/)
    expect(migration).toMatch(/char_length\(assignee\) <= 100/)
    expect(migration).toMatch(/char_length\(description\) <= 5000/)
  })
})

describe('password length', () => {
  const renderAuth = () => {
    render(
      <ToastProvider>
        <AuthForm />
      </ToastProvider>,
    )
    return userEvent.setup()
  }

  it('requires 8+ characters when creating an account', async () => {
    const user = renderAuth()
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '8')
  })

  it('does not block existing users with shorter passwords from signing in', () => {
    renderAuth()
    expect(screen.getByLabelText('Password')).not.toHaveAttribute('minlength')
  })
})

describe('database permission migration', () => {
  it('removes all table access for signed-out visitors', () => {
    expect(migration).toMatch(/revoke all on public\.boards, public\.cards from anon;/)
  })

  it('removes TRUNCATE (which ignores row-level security) from signed-in users', () => {
    expect(migration).toMatch(/revoke truncate, trigger, references on public\.boards, public\.cards from authenticated;/)
  })

  it('limits writes to the columns the app uses', () => {
    expect(migration).toMatch(/grant update \(name\) on public\.boards to authenticated;/)
    expect(migration).toMatch(/grant update \(title, description, assignee, priority, due_date, status, position\)/)
  })
})
