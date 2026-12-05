import { useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { CollisionDetection, DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core'
import { Link, useParams } from 'react-router-dom'
import Column from './Column'
import { CardBody } from './Card'
import CardModal from './CardModal'
import { useBoard } from '../useBoard'
import { useToast } from '../toast/useToast'
import { COLUMNS } from '../types'
import type { CardData, CardInput, Status } from '../types'

/** Prefer the card under the pointer (to place before/after it), otherwise the column. */
const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  const found = hits.length ? hits : rectIntersection(args)
  const card = found.find((h) => args.droppableContainers.find((c) => c.id === h.id)?.data.current?.type === 'card')
  return card ? [card] : found
}

type ModalState = { mode: 'closed' } | { mode: 'create'; status: Status } | { mode: 'edit'; card: CardData }

export default function Board() {
  const { id = '' } = useParams()
  const { name, setName, saveName, cards, loading, addCard, updateCard, deleteCard, restoreCard, moveCard } = useBoard(id)
  const toast = useToast()
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<Status | null>(null)
  const justDragged = useRef(false)

  const sensors = useSensors(
    // Mouse: start after a small movement so clicks still open the card.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Touch: press and hold briefly so normal scrolling still works.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    // Keyboard: Space picks a card up (Enter is kept for opening it).
    useSensor(KeyboardSensor, { keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] } }),
  )

  const close = () => setModal({ mode: 'closed' })

  const save = (input: CardInput) => {
    if (modal.mode === 'edit') {
      updateCard(modal.card.id, input)
    } else {
      const column = COLUMNS.find((c) => c.id === input.status)?.label ?? 'the board'
      void addCard(input).then((ok) => ok && toast.success(`Card added to ${column}`))
    }
    close()
  }

  const remove = () => {
    if (modal.mode !== 'edit') return
    const { id: cardId } = modal.card
    close()
    void deleteCard(cardId).then((removed) => {
      if (removed) toast.undo('Card deleted', { onUndo: () => void restoreCard(removed) })
    })
  }

  const draggingCard = cards.find((c) => c.id === draggingId) ?? null

  const statusOf = (over: DragOverEvent['over']): Status | null =>
    (over?.data.current?.status as Status | undefined) ?? null

  const onDragStart = (e: DragStartEvent) => setDraggingId(String(e.active.id))
  const onDragOver = (e: DragOverEvent) => setOverStatus(statusOf(e.over))

  const endDrag = () => {
    setDraggingId(null)
    setOverStatus(null)
    // A drag can fire a click on release; ignore it so the card modal doesn't open.
    justDragged.current = true
    setTimeout(() => (justDragged.current = false), 250)
  }

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    const status = statusOf(over)
    if (over && status) {
      const id = String(active.id)
      let beforeId: string | undefined
      if (over.data.current?.type === 'card') {
        const target = String(over.id)
        const column = cards.filter((c) => c.status === status && c.id !== id)
        const idx = column.findIndex((c) => c.id === target)
        const rect = active.rect.current.translated
        const below = rect && rect.top + rect.height / 2 > over.rect.top + over.rect.height / 2
        // Lower half of the target = place after it (before the next card, or at the end).
        beforeId = below ? column[idx + 1]?.id : target
      }
      moveCard(id, status, beforeId)
    }
    endDrag()
  }

  const openCard = (card: CardData) => {
    if (!justDragged.current) setModal({ mode: 'edit', card })
  }

  return (
    <div className="board-page">
      <div className="board-header">
        <Link to="/" className="breadcrumb text-body-base">
          Boards
        </Link>
        <span className="muted text-body-base">/</span>
        <input
          className="board-name text-heading-2xl"
          aria-label="Board name"
          value={name}
          maxLength={60}
          disabled={loading}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => void saveName(name)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <span className="muted text-body-sm">
          {cards.length} {cards.length === 1 ? 'card' : 'cards'}
        </span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={endDrag}
      >
        <main className="board-columns">
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              cards={cards.filter((c) => c.status === col.id)}
              highlighted={overStatus === col.id}
              onOpen={openCard}
              onAdd={(status) => setModal({ mode: 'create', status })}
            />
          ))}
        </main>
        <DragOverlay>{draggingCard && <div className="kanban-card overlay"><CardBody card={draggingCard} /></div>}</DragOverlay>
      </DndContext>

      {modal.mode !== 'closed' && (
        <CardModal
          key={modal.mode === 'edit' ? modal.card.id : `new-${modal.status}`}
          card={modal.mode === 'edit' ? modal.card : null}
          defaultStatus={modal.mode === 'create' ? modal.status : 'backlog'}
          onSave={save}
          onDelete={modal.mode === 'edit' ? remove : undefined}
          onClose={close}
        />
      )}
    </div>
  )
}
