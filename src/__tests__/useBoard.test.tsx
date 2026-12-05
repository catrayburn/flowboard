/**
 * Unit tests for the board data hook: card ordering math for moves (what drag-and-drop calls),
 * and what gets written to the database.
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ToastProvider } from '../toast/ToastProvider'
import { useBoard } from '../useBoard'
import { db, queries } from '../test/fakeSupabase'
import { seedBoard } from '../test/render'

const wrapper = ({ children }: { children: ReactNode }) => <ToastProvider>{children}</ToastProvider>

async function loadBoard() {
  const hook = renderHook(() => useBoard('b1'), { wrapper })
  await waitFor(() => expect(hook.result.current.loading).toBe(false))
  return hook
}

const order = (cards: { title: string; status: string }[], status: string) => cards.filter((c) => c.status === status).map((c) => c.title)

beforeEach(seedBoard)

describe('moveCard', () => {
  it('moves a card to the end of another column', async () => {
    const { result } = await loadBoard()
    act(() => result.current.moveCard('c1', 'in-progress'))

    expect(order(result.current.cards, 'in-progress')).toEqual(['Fix login', 'Ship it', 'Write spec'])
    expect(order(result.current.cards, 'backlog')).toEqual([])
    await waitFor(() => expect(db.cards.find((c) => c.id === 'c1')).toMatchObject({ status: 'in-progress', position: 3 }))
  })

  it('places a card before the first card of a column', async () => {
    const { result } = await loadBoard()
    act(() => result.current.moveCard('c1', 'in-progress', 'c2'))

    expect(order(result.current.cards, 'in-progress')).toEqual(['Write spec', 'Fix login', 'Ship it'])
    await waitFor(() => expect(db.cards.find((c) => c.id === 'c1')?.position).toBeLessThan(1))
  })

  it('places a card between two cards', async () => {
    const { result } = await loadBoard()
    act(() => result.current.moveCard('c1', 'in-progress', 'c3'))

    expect(order(result.current.cards, 'in-progress')).toEqual(['Fix login', 'Write spec', 'Ship it'])
    await waitFor(() => expect(db.cards.find((c) => c.id === 'c1')?.position).toBe(1.5))
  })

  it('reorders within the same column', async () => {
    const { result } = await loadBoard()
    act(() => result.current.moveCard('c3', 'in-progress', 'c2'))
    expect(order(result.current.cards, 'in-progress')).toEqual(['Ship it', 'Fix login'])
  })

  it('does nothing when a card is dropped on itself', async () => {
    const { result } = await loadBoard()
    const before = queries.length
    act(() => result.current.moveCard('c2', 'in-progress', 'c2'))
    expect(queries.length).toBe(before)
  })

  it('only sends status and position to the database', async () => {
    const { result } = await loadBoard()
    act(() => result.current.moveCard('c1', 'done'))
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ table: 'cards', op: 'update', filters: [['id', 'c1']] }))
    expect(Object.keys(queries.at(-1)!.payload as object).sort()).toEqual(['position', 'status'])
  })
})

describe('addCard / deleteCard / restoreCard', () => {
  it('restores a deleted card with its original id, column and position', async () => {
    const { result } = await loadBoard()
    let removed: Awaited<ReturnType<typeof result.current.deleteCard>> = null
    await act(async () => {
      removed = await result.current.deleteCard('c3')
    })
    expect(removed).toMatchObject({ id: 'c3', status: 'in-progress', position: 2 })
    expect(db.cards.some((c) => c.id === 'c3')).toBe(false)

    await act(async () => {
      await result.current.restoreCard(removed!)
    })
    expect(db.cards.find((c) => c.id === 'c3')).toMatchObject({ title: 'Ship it', status: 'in-progress', position: 2, board_id: 'b1' })
  })

  it('adds a card with a fresh id at the end of the board', async () => {
    const { result } = await loadBoard()
    await act(async () => {
      await result.current.addCard({ title: 'New', description: '', assignee: '', priority: 'Low', dueDate: '', status: 'backlog' })
    })
    expect(db.cards.find((c) => c.title === 'New')).toMatchObject({ board_id: 'b1', status: 'backlog', position: 3, due_date: null })
  })
})
