/**
 * Core behavior: creating, editing, moving and deleting cards on a board, driven through the UI
 * the way a person would use it. Supabase is the in-memory fake from src/test/fakeSupabase.ts.
 */
import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { supabase } from '../supabase'
import { db, failNext, queries } from '../test/fakeSupabase'
import { renderBoard, seedBoard } from '../test/render'

const column = (name: string) => screen.getByRole('region', { name })
const cardIn = (columnName: string, title: string) => within(column(columnName)).queryByRole('button', { name: new RegExp(title) })

async function openBoard() {
  const utils = renderBoard()
  await screen.findByRole('textbox', { name: 'Board name' })
  return utils
}

beforeEach(seedBoard)

it('uses the in-memory fake, never the real Supabase client', () => {
  expect('__isFake' in supabase && supabase.__isFake).toBe(true)
})

describe('viewing a board', () => {
  it('shows each card in its column, in position order', async () => {
    await openBoard()
    expect(cardIn('Backlog', 'Write spec')).toBeInTheDocument()
    const inProgress = within(column('In Progress')).getAllByRole('button', { name: /Fix login|Ship it/ })
    expect(inProgress.map((c) => c.textContent)).toEqual([expect.stringMatching(/^Fix login/), expect.stringMatching(/^Ship it/)])
    expect(within(column('Done')).getByText('Drop a card here or add one below')).toBeInTheDocument()
  })
})

describe('creating a card', () => {
  it('adds a card to the column it was created from and saves it', async () => {
    const { user } = await openBoard()
    await user.click(within(column('In Review')).getByRole('button', { name: 'Add card' }))

    const dialog = screen.getByRole('dialog', { name: 'Card' })
    await user.type(within(dialog).getByRole('textbox', { name: /^name/i }), 'Draft release notes')
    await user.type(within(dialog).getByRole('textbox', { name: /^assignee/i }), 'Grace')
    await user.selectOptions(within(dialog).getByRole('combobox', { name: /^priority/i }), 'High')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(cardIn('In Review', 'Draft release notes')).toBeInTheDocument()
    // Look in the visible notifications; the same text is also in the hidden screen-reader announcer.
    expect(await within(screen.getByRole('region', { name: 'Notifications' })).findByText('Card added to In Review')).toBeInTheDocument()
    expect(db.cards).toContainEqual(
      expect.objectContaining({ board_id: 'b1', title: 'Draft release notes', assignee: 'Grace', priority: 'High', status: 'in-review' }),
    )
  })

  it('places a new card after the existing cards', async () => {
    const { user } = await openBoard()
    await user.click(within(column('In Progress')).getByRole('button', { name: 'Add card' }))
    await user.type(screen.getByRole('textbox', { name: /^name/i }), 'Write docs')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const titles = within(column('In Progress')).getAllByRole('button', { name: /Fix login|Ship it|Write docs/ })
    expect(titles.at(-1)).toHaveTextContent('Write docs')
    await waitFor(() => expect(db.cards.find((c) => c.title === 'Write docs')?.position).toBe(3))
  })

  it('does not add anything when the dialog is cancelled', async () => {
    const { user } = await openBoard()
    await user.click(within(column('Backlog')).getByRole('button', { name: 'Add card' }))
    await user.type(screen.getByRole('textbox', { name: /^name/i }), 'Never mind')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByText('Never mind')).not.toBeInTheDocument()
    expect(queries.filter((q) => q.op === 'insert')).toHaveLength(0)
  })
})

describe('editing a card', () => {
  it('opens the card with its current values and saves changes', async () => {
    const { user } = await openBoard()
    await user.click(cardIn('In Progress', 'Ship it')!)

    const dialog = screen.getByRole('dialog', { name: 'Card' })
    const name = within(dialog).getByRole('textbox', { name: /^name/i })
    expect(name).toHaveValue('Ship it')
    expect(within(dialog).getByRole('textbox', { name: /^assignee/i })).toHaveValue('Ada')
    expect(within(dialog).getByRole('combobox', { name: /^priority/i })).toHaveValue('Low')

    await user.clear(name)
    await user.type(name, 'Ship v1.0')
    await user.type(within(dialog).getByRole('textbox', { name: /^description/i }), 'Tag and publish')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(cardIn('In Progress', 'Ship v1.0')).toBeInTheDocument()
    expect(screen.queryByText('Ship it')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(db.cards.find((c) => c.id === 'c3')).toMatchObject({ title: 'Ship v1.0', description: 'Tag and publish', assignee: 'Ada' }),
    )
  })

  it('shows an error with Retry and restores the saved version when a save fails', async () => {
    const { user } = await openBoard()
    failNext('cards', 'update')
    await user.click(cardIn('Backlog', 'Write spec')!)
    const name = screen.getByRole('textbox', { name: /^name/i })
    await user.clear(name)
    await user.type(name, 'Lost edit')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText("Couldn't save your changes")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    await waitFor(() => expect(cardIn('Backlog', 'Write spec')).toBeInTheDocument())
    expect(db.cards.find((c) => c.id === 'c1')?.title).toBe('Write spec')
  })
})

describe('moving a card', () => {
  it('moves a card to another column from the card dialog (no dragging needed)', async () => {
    const { user } = await openBoard()
    await user.click(cardIn('Backlog', 'Write spec')!)
    await user.selectOptions(screen.getByRole('combobox', { name: /^column/i }), 'done')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(cardIn('Done', 'Write spec')).toBeInTheDocument()
    expect(cardIn('Backlog', 'Write spec')).not.toBeInTheDocument()
    expect(within(column('Backlog')).getByText('Drop a card here or add one below')).toBeInTheDocument()
    await waitFor(() => expect(db.cards.find((c) => c.id === 'c1')?.status).toBe('done'))
  })
})

describe('deleting a card', () => {
  it('removes the card, then Undo puts it back exactly where it was', async () => {
    const { user } = await openBoard()
    await user.click(cardIn('In Progress', 'Fix login')!)
    await user.click(screen.getByRole('button', { name: 'Delete card' }))

    expect(cardIn('In Progress', 'Fix login')).not.toBeInTheDocument()
    await waitFor(() => expect(db.cards.some((c) => c.id === 'c2')).toBe(false))

    expect(await screen.findByText('Card deleted')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Undo' }))

    const titles = within(column('In Progress')).getAllByRole('button', { name: /Fix login|Ship it/ })
    expect(titles[0]).toHaveTextContent('Fix login')
    await waitFor(() => expect(db.cards.find((c) => c.id === 'c2')).toMatchObject({ status: 'in-progress', position: 1 }))
  })

  it('keeps the card on screen when the delete fails', async () => {
    const { user } = await openBoard()
    failNext('cards', 'delete')
    await user.click(cardIn('Backlog', 'Write spec')!)
    await user.click(screen.getByRole('button', { name: 'Delete card' }))

    expect(await screen.findByText("Couldn't save your changes")).toBeInTheDocument()
    await waitFor(() => expect(cardIn('Backlog', 'Write spec')).toBeInTheDocument())
    expect(screen.queryByText('Card deleted')).not.toBeInTheDocument()
  })
})
