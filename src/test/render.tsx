import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Board from '../components/Board'
import Dashboard from '../components/Dashboard'
import { ToastProvider } from '../toast/ToastProvider'
import { resetFake } from './fakeSupabase'

export const OWNER = 'user-1'

const card = (id: string, title: string, status: string, position: number, extra: Record<string, unknown> = {}) => ({
  id,
  board_id: 'b1',
  title,
  description: '',
  assignee: '',
  priority: 'Medium',
  due_date: null,
  status,
  position,
  ...extra,
})

/** One board ("Launch plan") with three cards across two columns. */
export function seedBoard() {
  resetFake({
    boards: [{ id: 'b1', owner_id: OWNER, name: 'Launch plan', created_at: '2026-12-01T10:00:00Z' }],
    cards: [
      card('c1', 'Write spec', 'backlog', 1, { priority: 'High' }),
      card('c2', 'Fix login', 'in-progress', 1),
      card('c3', 'Ship it', 'in-progress', 2, { priority: 'Low', assignee: 'Ada', due_date: '2026-12-20' }),
    ],
  })
}

/** Render a UI with the router and toast providers the app relies on. */
export function renderWithProviders(ui: ReactElement, { route = '/' } = {}) {
  const user = userEvent.setup()
  const utils = render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>,
  )
  return { user, ...utils }
}

/** Render the board page at /boards/:id (plus a stub home page for "Back to boards" links). */
export function renderBoard(boardId = 'b1') {
  return renderWithProviders(
    <Routes>
      <Route path="/boards/:id" element={<Board />} />
      <Route path="/" element={<h1>Home page</h1>} />
    </Routes>,
    { route: `/boards/${boardId}` },
  )
}

/** Render the dashboard (My Boards) for the seeded owner. */
export function renderDashboard() {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<Dashboard userId={OWNER} />} />
      <Route path="/boards/:id" element={<h1>Board page</h1>} />
    </Routes>,
  )
}
