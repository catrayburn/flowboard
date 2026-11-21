import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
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

export function useBoard(boardId: string) {
  const [name, setName] = useState(DEFAULT_NAME)
  const [cards, setCards] = useState<CardData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const cardsRef = useRef(cards)
  useEffect(() => {
    cardsRef.current = cards
  }, [cards])

  const load = useCallback(async () => {
    const { data: board, error: bErr } = await supabase
      .from('boards')
      .select('id, name')
      .eq('id', boardId)
      .maybeSingle()
    if (bErr || !board) {
      setError(bErr?.message ?? 'Board not found')
      setLoading(false)
      return
    }
    const { data: rows, error: cErr } = await supabase
      .from('cards')
      .select('id, title, description, assignee, priority, due_date, status, position')
      .eq('board_id', boardId)
      .order('position')
    if (cErr) setError(cErr.message)
    setName(board.name)
    setCards((rows ?? []).map(fromRow))
    setLoading(false)
  }, [boardId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  /** Run a write; on failure, report it and resync from the server. */
  const run = useCallback(
    async (op: PromiseLike<{ error: { message: string } | null }>) => {
      const { error: err } = await op
      if (err) {
        setError(err.message)
        await load()
      }
    },
    [load],
  )

  const nextPosition = () => cardsRef.current.reduce((m, c) => Math.max(m, c.position), 0) + 1

  const addCard = useCallback(
    (input: CardInput) => {
      const card: CardData = { ...input, id: crypto.randomUUID(), position: nextPosition() }
      setCards((prev) => [...prev, card])
      void run(
        supabase.from('cards').insert({
          id: card.id,
          board_id: boardId,
          title: card.title,
          description: card.description,
          assignee: card.assignee,
          priority: card.priority,
          due_date: card.dueDate || null,
          status: card.status,
          position: card.position,
        }),
      )
    },
    [boardId, run],
  )

  const updateCard = useCallback(
    (id: string, input: CardInput) => {
      setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...input } : c)))
      void run(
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

  const deleteCard = useCallback(
    (id: string) => {
      setCards((prev) => prev.filter((c) => c.id !== id))
      void run(supabase.from('cards').delete().eq('id', id))
    },
    [run],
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
      void run(supabase.from('cards').update({ status, position }).eq('id', id))
    },
    [run],
  )

  /** Persist the current name (called when the name field loses focus). */
  const saveName = useCallback(
    (value: string) => {
      const next = value.trim() || DEFAULT_NAME
      setName(next)
      if (boardId) void run(supabase.from('boards').update({ name: next }).eq('id', boardId))
    },
    [boardId, run],
  )

  useEffect(() => {
    document.title = name
  }, [name])

  return {
    name,
    setName,
    saveName,
    cards: [...cards].sort(byPosition),
    loading,
    error,
    clearError: () => setError(null),
    addCard,
    updateCard,
    deleteCard,
    moveCard,
  }
}
