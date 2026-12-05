/**
 * Regression tests for the accessibility audit (WCAG 2.2 AA, Dec 5 2026). Each test names the
 * success criterion it protects.
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import AppLayout from '../../components/AppLayout'
import AuthForm from '../../components/AuthForm'
import Column from '../../components/Column'
import { ToastProvider } from '../../toast/ToastProvider'
import { useToast } from '../../toast/useToast'
import { Modal, Tabs } from '../../ui'
import { db, supabase } from '../../test/fakeSupabase'
import { renderBoard, renderDashboard, seedBoard } from '../../test/render'
import { setViewport } from '../../test/viewport'
import { DndContext } from '@dnd-kit/core'

describe('dialogs (2.4.3 Focus Order, 2.1.2)', () => {
  function Harness() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button onClick={() => setOpen(true)}>Open settings</button>
        {open && (
          <Modal title="Settings" onClose={() => setOpen(false)}>
            <input aria-label="Nickname" />
          </Modal>
        )}
      </>
    )
  }

  it('is a native modal <dialog>, named by its title, with focus on the first field', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open settings' }))
    const dialog = screen.getByRole('dialog', { name: 'Settings' })
    expect(dialog.tagName).toBe('DIALOG')
    expect(dialog).toHaveAttribute('open')
    expect(screen.getByRole('textbox', { name: 'Nickname' })).toHaveFocus()
  })

  it('Escape (the dialog "cancel" event) closes it and returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open settings' })
    await user.click(opener)
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('the Close button returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open settings' })
    await user.click(opener)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(opener).toHaveFocus()
  })
})

describe('column headers (4.1.2 Name, Role, Value)', () => {
  const renderColumn = () =>
    render(
      <DndContext>
        <Column id="backlog" label="Backlog" cards={[]} highlighted={false} onOpen={() => {}} onAdd={() => {}} />
      </DndContext>,
    )

  it('on desktop, is a plain heading with no collapsed/expanded state', () => {
    renderColumn()
    const heading = screen.getByRole('heading', { name: /Backlog/ })
    expect(within(heading).queryByRole('button')).not.toBeInTheDocument()
    expect(document.querySelector('[aria-expanded]')).toBeNull()
    expect(screen.getByText('Drop a card here or add one below')).toBeInTheDocument()
  })

  it('on mobile, is a toggle that reports its state', async () => {
    setViewport('mobile')
    const user = userEvent.setup()
    renderColumn()
    const toggle = screen.getByRole('button', { name: /Backlog/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('sign-in / sign-up toggle (4.1.2)', () => {
  it('is a group of pressed/unpressed buttons, not partial tab markup', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [value, setValue] = useState<'a' | 'b'>('a')
      return <Tabs label="Account" value={value} onChange={setValue} tabs={[{ id: 'a', label: 'Password' }, { id: 'b', label: 'Sign up' }]} />
    }
    render(<Harness />)
    expect(screen.getByRole('group', { name: 'Account' })).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Password' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(screen.getByRole('button', { name: 'Sign up' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Password' })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('board page', () => {
  beforeEach(seedBoard)

  it('cards expose their details, not just the title (1.3.1)', async () => {
    renderBoard()
    const card = await screen.findByRole('button', { name: /Ship it/ })
    expect(card).not.toHaveAttribute('aria-label')
    expect(card).toHaveAccessibleName(expect.stringMatching(/Ship it.*Low.*Ada/))
  })

  it('cards describe how to move them with the keyboard (2.1.1)', async () => {
    renderBoard()
    const card = await screen.findByRole('button', { name: /Write spec/ })
    // dnd-kit renders the hidden instructions one render after the board appears, so wait for them.
    await waitFor(() =>
      expect(card).toHaveAccessibleDescription(expect.stringMatching(/press Space.*arrow keys.*Escape to cancel.*Enter to open/)),
    )
  })

  it('drag-and-drop announcements use card titles, not ids (4.1.3)', async () => {
    const user = userEvent.setup()
    renderBoard()
    const card = await screen.findByRole('button', { name: /Write spec/ })
    card.focus()
    await user.keyboard('[Space]')
    expect(await screen.findByText('Picked up Write spec.')).toBeInTheDocument()
    await user.keyboard('[Escape]')
    expect(await screen.findByText('Cancelled. Write spec is back where it started.')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/Draggable item/)
  })

  it('the board name is inside the page heading (1.3.1, 2.4.6)', async () => {
    renderBoard()
    const name = await screen.findByRole('textbox', { name: 'Board name' })
    expect(name.closest('h1')).not.toBeNull()
  })

  it('sets the page title from the board name (2.4.2)', async () => {
    renderBoard()
    await screen.findByDisplayValue('Launch plan')
    expect(document.title).toBe('Launch plan · FlowBoard')
  })

  it('Ctrl+Z undoes a card delete while the notice is showing (2.2.1)', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(await screen.findByRole('button', { name: /Write spec/ }))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    await screen.findByRole('button', { name: 'Undo' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute('aria-keyshortcuts', 'Control+Z')

    await user.keyboard('{Control>}z{/Control}')
    expect(await screen.findByRole('button', { name: /Write spec/ })).toBeInTheDocument()
    await waitFor(() => expect(db.cards.some((c) => c.id === 'c1')).toBe(true))
  })

  it('Ctrl+Z inside a text field does not trigger the card undo', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(await screen.findByRole('button', { name: /Write spec/ }))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    await screen.findByRole('button', { name: 'Undo' })

    await user.click(screen.getByRole('textbox', { name: 'Board name' }))
    await user.keyboard('{Control>}z{/Control}')
    expect(screen.queryByRole('button', { name: /Write spec/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()
  })
})

describe('notifications (4.1.3 Status Messages, 2.5.8)', () => {
  function Trigger() {
    const toast = useToast()
    return (
      <>
        <button onClick={() => toast.success('Board created')}>Success</button>
        <button onClick={() => toast.error("Couldn't save your changes", { action: { label: 'Retry', onClick: () => {} } })}>Fail</button>
      </>
    )
  }

  it('announces each message once, through dedicated polite and assertive regions', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Success' }))
    await user.click(screen.getByRole('button', { name: 'Fail' }))

    const polite = container.querySelector('[aria-live="polite"]')!
    const assertive = container.querySelector('[aria-live="assertive"]')!
    expect(polite).toHaveTextContent('Board created')
    expect(assertive).toHaveTextContent("Couldn't save your changes. Retry button in notifications.")

    // The visible toasts are not live regions themselves (that caused double announcements).
    const viewport = screen.getByRole('region', { name: 'Notifications' })
    expect(viewport).not.toHaveAttribute('aria-live')
    expect(within(viewport).queryByRole('status')).not.toBeInTheDocument()
    expect(within(viewport).queryByRole('alert')).not.toBeInTheDocument()
    expect(within(viewport).getAllByRole('button', { name: 'Dismiss notification' })).toHaveLength(2)
  })
})

describe('sign-in form', () => {
  const renderAuth = () => {
    render(
      <ToastProvider>
        <AuthForm />
      </ToastProvider>,
    )
    return userEvent.setup()
  }

  it('announces a sign-in error and links it to the fields (4.1.3, 3.3.1)', async () => {
    supabase.auth.signInWithPassword.mockResolvedValueOnce({ data: {}, error: { message: 'Invalid login credentials' } })
    const user = renderAuth()
    await user.type(screen.getByLabelText('Email Address'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    const message = await screen.findByText('Invalid login credentials')
    expect(message.closest('[aria-live="polite"]')).not.toBeNull()
    expect(screen.getByLabelText('Email Address')).toHaveAccessibleDescription('Invalid login credentials')
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
  })

  it('identifies the email field for autofill (1.3.5) and sets the page title (2.4.2)', () => {
    renderAuth()
    expect(screen.getByLabelText('Email Address')).toHaveAttribute('autocomplete', 'email')
    expect(document.title).toBe('Sign in · FlowBoard')
  })
})

describe('app layout (2.4.1, 2.4.3)', () => {
  const renderLayout = () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <Routes>
            <Route element={<AppLayout email="ada@example.com" />}>
              <Route
                path="/"
                element={
                  <>
                    <h1>My Boards</h1>
                    <Link to="/second">Open second page</Link>
                  </>
                }
              />
              <Route path="/second" element={<h1>Second page</h1>} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    )
    return userEvent.setup()
  }

  it('has a skip link to a single main landmark', () => {
    renderLayout()
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content')
    const mains = screen.getAllByRole('main')
    expect(mains).toHaveLength(1)
    expect(mains[0]).toHaveAttribute('id', 'main-content')
  })

  it('moves focus to the new page heading after navigating', async () => {
    const user = renderLayout()
    await user.click(screen.getByRole('link', { name: 'Open second page' }))
    expect(screen.getByRole('heading', { name: 'Second page' })).toHaveFocus()
  })
})

describe('page titles (2.4.2)', () => {
  it('names the dashboard', async () => {
    seedBoard()
    renderDashboard()
    await act(async () => {})
    expect(document.title).toBe('My Boards · FlowBoard')
  })
})
