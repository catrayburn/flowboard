import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { useToast } from './toast/useToast'
import type { CardData, CardInput, Priority, Status } from './types'

export const DEFAULT_NAME = 'Flowboard'

interface CardRow {
  id: string
  title: string
  description: string
  assignee: string
  priority: Priority
  due_date: string | null
  status: Status
  position: number
}

const fromRow = (r: CardRow): CardData => ({
  id: r.id,
  title: r.title,
  description: r.description,
  assignee: r.assignee,
  priority: r.priority,
  dueDate: r.due_date ?? '',
  status: r.status,
  position: r.position,
})

const byPosition = (a: CardData, b: CardData) => a.position - b.position

const toRow = (boardId: string, card: CardData) => ({
  id: card.id,
  board_id: boardId,
  title: card.title,
  description: card.description,
  assignee: card.assignee,
  priority: card.priority,
  due_date: card.dueDate || null,
  status: card.status,
  position: card.position,
})

type WriteResult = { error: { message: string } | null }

export function useBoard(boardId: string) {
  const toast = useToast()
  const [name, setName] = useState(DEFAULT_NAME)
  const [cards, setCards] = useState<CardData[]>([])
  const [loading, setLoading] = useState(true)
  /** Set when the board itself couldn't be shown: it doesn't exist, or the request failed. */
  const [loadError, setLoadError] = useState<'not-found' | 'failed' | null>(null)
  const cardsRef = useRef(cards)
  const savedName = useRef(DEFAULT_NAME)
  useEffect(() => {
    cardsRef.current = cards
  }, [cards])

  const load = useCallback(async function loadData(): Promise<void> {
    const { data: board, error: bErr } = await supabase
      .from('boards')
      .select('id, name')
      .eq('id', boardId)
      .maybeSingle()
    if (bErr || !board) {
      // The page shows a full-screen message for these, so no toast.
      setLoadError(bErr ? 'failed' : 'not-found')
      setLoading(false)
      return
    }
    setLoadError(null)
    const { data: rows, error: cErr } = await supabase
      .from('cards')
      .select('id, title, description, assignee, priority, due_date, status, position')
      .eq('board_id', boardId)
      .order('position')
    if (cErr) toast.error("Couldn't load cards", { key: 'load-failed', action: { label: 'Retry', onClick: () => void loadData() } })
    savedName.current = board.name
    setName(board.name)
    setCards((rows ?? []).map(fromRow))
    setLoading(false)
  }, [boardId, toast])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  /**
   * Run a write. On failure: show a sticky error toast with Retry and resync from the server.
   * Resolves true if the write succeeded.
   */
  const run = useCallback(
    async (makeOp: () => PromiseLike<WriteResult>): Promise<boolean> => {
      const fail = () =>
        toast.error("Couldn't save your changes", {
          key: 'save-failed',
          action: {
            label: 'Retry',
            onClick: () =>
              void makeOp().then(({ error }) => {
                if (error) fail()
                else void load()
              }),
          },
        })
      const { error } = await makeOp()
      if (error) {
        fail()
        await load()
        return false
      }
      return true
    },
    [load, toast],
  )

  const nextPosition = () => cardsRef.current.reduce((m, c) => Math.max(m, c.position), 0) + 1

  /** Resolves true once the card is saved. */
  const addCard = useCallback(
    (input: CardInput) => {
      const card: CardData = { ...input, id: crypto.randomUUID(), position: nextPosition() }
      setCards((prev) => [...prev, card])
      return run(() => supabase.from('cards').insert(toRow(boardId, card)))
    },
    [boardId, run],
  )

  const updateCard = useCallback(
    (id: string, input: CardInput) => {
      setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...input } : c)))
      void run(() =>
        supabase
          .from('cards')
          .update({
            title: input.title,
            description: input.description,
            assignee: input.assignee,
            priority: input.priority,
            due_date: input.dueDate || null,
            status: input.status,
          })
          .eq('id', id),
      )
    },
    [run],
  )

  /** Deletes a card. Resolves with the removed card (so it can be restored) or null if the delete failed. */
  const deleteCard = useCallback(
    async (id: string): Promise<CardData | null> => {
      const card = cardsRef.current.find((c) => c.id === id)
      if (!card) return null
      setCards((prev) => prev.filter((c) => c.id !== id))
      const ok = await run(() => supabase.from('cards').delete().eq('id', id))
      return ok ? card : null
    },
    [run],
  )

  /** Re-inserts a previously deleted card with its original id, column and position. */
  const restoreCard = useCallback(
    (card: CardData) => {
      setCards((prev) => (prev.some((c) => c.id === card.id) ? prev : [...prev, card]))
      return run(() => supabase.from('cards').insert(toRow(boardId, card)))
    },
    [boardId, run],
  )

  /** Move a card to a column, placed before `beforeId` (or at the end). */
  const moveCard = useCallback(
    (id: string, status: Status, beforeId?: string) => {
      if (id === beforeId) return
      const sorted = [...cardsRef.current].sort(byPosition).filter((c) => c.id !== id)
      const idx = beforeId ? sorted.findIndex((c) => c.id === beforeId) : -1
      let position: number
      if (idx === -1) position = nextPosition()
      else if (idx === 0) position = sorted[0].position - 1
      else position = (sorted[idx - 1].position + sorted[idx].position) / 2
      setCards((prev) => prev.map((c) => (c.id === id ? { ...c, status, position } : c)))
      void run(() => supabase.from('cards').update({ status, position }).eq('id', id))
    },
    [run],
  )

  /** Retry a failed board load, showing the loading state again meanwhile. */
  const retry = useCallback(() => {
    setLoading(true)
    setLoadError(null)
    void load()
  }, [load])

  /** Discard an in-progress name edit. */
  const revertName = useCallback(() => setName(savedName.current), [])

  /** Persist the board name (called when the name field loses focus). Toasts only if it changed. */
  const saveName = useCallback(
    async (value: string) => {
      // An emptied name falls back to the last saved name, not a generic default.
      const next = value.trim() || savedName.current
      setName(next)
      if (next === savedName.current) return
      const ok = await run(() => supabase.from('boards').update({ name: next }).eq('id', boardId))
      if (ok) {
        savedName.current = next
        toast.success('Board renamed')
      }
    },
    [boardId, run, toast],
  )

  useEffect(() => {
    document.title = name
  }, [name])

  return {
    name,
    setName,
    saveName,
    revertName,
    cards: [...cards].sort(byPosition),
    loading,
    loadError,
    retry,
    addCard,
    updateCard,
    deleteCard,
    restoreCard,
    moveCard,
  }
}
