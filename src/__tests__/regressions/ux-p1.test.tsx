/**
 * Regression tests for the usability audit (P1, Dec 5 2026): loading, empty and not-found states,
 * and board-name editing. If one of these fails, a fixed confusing state has come back.
 */
import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { failNext, queries, resetFake } from '../../test/fakeSupabase'
import { renderBoard, renderDashboard, seedBoard } from '../../test/render'

const boardUpdates = () => queries.filter((q) => q.table === 'boards' && q.op === 'update')

describe('board page loading (P1 #2)', () => {
  beforeEach(seedBoard)

  it('shows a loading skeleton, never an empty board named "Flowboard"', async () => {
    const { container } = renderBoard()
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument()
    expect(screen.getByText('Loading board…')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Board name' })).not.toBeInTheDocument()
    expect(screen.queryByDisplayValue('Flowboard')).not.toBeInTheDocument()
    expect(screen.queryByText('Drop a card here or add one below')).not.toBeInTheDocument()

    expect(await screen.findByDisplayValue('Launch plan')).toBeInTheDocument()
    expect(container.querySelector('[aria-busy="true"]')).not.toBeInTheDocument()
  })
})

describe('missing or failed boards (P1 #3)', () => {
  it('shows "This board doesn\'t exist" with a way back, and nothing editable', async () => {
    resetFake()
    const { user } = renderBoard('no-such-board')
    expect(await screen.findByRole('heading', { name: "This board doesn't exist" })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Board name' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add card' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Back to boards' }))
    expect(screen.getByRole('heading', { name: 'Home page' })).toBeInTheDocument()
  })

  it('offers Try again when loading fails, and recovers', async () => {
    seedBoard()
    failNext('boards', 'select')
    const { user } = renderBoard()
    expect(await screen.findByRole('heading', { name: "Couldn't load this board" })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByDisplayValue('Launch plan')).toBeInTheDocument()
  })
})

describe('board name editing (P1 #5)', () => {
  beforeEach(seedBoard)

  it('reverts an emptied name to the last saved name, not "Flowboard", and saves nothing', async () => {
    const { user } = renderBoard()
    const name = await screen.findByRole('textbox', { name: 'Board name' })
    await user.clear(name)
    await user.tab()
    expect(name).toHaveValue('Launch plan')
    expect(boardUpdates()).toHaveLength(0)
  })

  it('Escape cancels a rename without saving', async () => {
    const { user } = renderBoard()
    const name = await screen.findByRole('textbox', { name: 'Board name' })
    await user.clear(name)
    await user.type(name, 'Typo{Escape}')
    expect(name).toHaveValue('Launch plan')
    expect(name).not.toHaveFocus()
    expect(boardUpdates()).toHaveLength(0)
  })

  it('Enter saves a real rename', async () => {
    const { user } = renderBoard()
    const name = await screen.findByRole('textbox', { name: 'Board name' })
    await user.clear(name)
    await user.type(name, 'Q1 launch{Enter}')
    await waitFor(() => expect(boardUpdates()).toHaveLength(1))
    expect(boardUpdates()[0].payload).toEqual({ name: 'Q1 launch' })
  })
})

describe('dashboard states (P1 #4)', () => {
  it('shows placeholder tiles while loading', () => {
    seedBoard()
    renderDashboard()
    expect(screen.getByText('Loading your boards…')).toBeInTheDocument()
  })

  it('shows an empty state with a "Create your first board" button', async () => {
    resetFake()
    const { user } = renderDashboard()
    expect(await screen.findByRole('heading', { name: 'No boards yet' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create your first board' }))
    expect(screen.getByRole('dialog', { name: 'Create board' })).toBeInTheDocument()
  })

  it('lists boards once loaded', async () => {
    seedBoard()
    renderDashboard()
    const tile = await screen.findByRole('link', { name: /Launch plan/ })
    expect(tile).toHaveAttribute('href', '/boards/b1')
    expect(within(tile).getByText('Dec 1, 2026')).toBeInTheDocument()
  })
})
