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
import type {
  Announcements,
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  ScreenReaderInstructions,
  UniqueIdentifier,
} from '@dnd-kit/core'
import { Link, useParams } from 'react-router-dom'
import Column from './Column'
import { CardBody } from './Card'
import CardModal from './CardModal'
import { Button } from '../ui'
import { useBoard } from '../useBoard'
import { useToast } from '../toast/useToast'
import { useDocumentTitle } from '../useDocumentTitle'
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

/** Read to screen readers via aria-describedby when a card is focused. */
const screenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    'To move this card, press Space, use the arrow keys to choose a column, then press Space again to drop it, or Escape to cancel. Press Enter to open the card.',
}

export default function Board() {
  const { id = '' } = useParams()
  const { name, setName, saveName, revertName, cards, loading, loadError, retry, addCard, updateCard, deleteCard, restoreCard, moveCard } =
    useBoard(id)
  const toast = useToast()
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<Status | null>(null)
  const justDragged = useRef(false)
  // Set when Escape cancels a rename, so the blur that follows doesn't save the discarded text.
  const cancellingRename = useRef(false)

  useDocumentTitle(
    loadError === 'not-found' ? 'Board not found' : loadError ? "Couldn't load board" : loading ? 'Loading board' : name,
  )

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

  // Drag-and-drop announcements in plain words (dnd-kit's defaults read out raw card ids).
  const titleOf = (cardId: UniqueIdentifier) => cards.find((c) => c.id === String(cardId))?.title ?? 'card'
  const placeOf = (over: DragOverEvent['over']) => {
    const column = COLUMNS.find((c) => c.id === statusOf(over))?.label
    if (!over || !column) return null
    return over.data.current?.type === 'card' ? `${column}, next to ${titleOf(over.id)}` : column
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) => {
      const place = placeOf(over)
      return place ? `${titleOf(active.id)} is over ${place}.` : `${titleOf(active.id)} is not over a column.`
    },
    onDragEnd: ({ active, over }) => {
      const place = placeOf(over)
      return place ? `Dropped ${titleOf(active.id)} in ${place}.` : `Dropped ${titleOf(active.id)}. It was not moved.`
    },
    onDragCancel: ({ active }) => `Cancelled. ${titleOf(active.id)} is back where it started.`,
  }

  const breadcrumb = (
    <>
      <Link to="/" className="breadcrumb text-body-base">
        Boards
      </Link>
      <span className="muted text-body-base">/</span>
    </>
  )

  if (loadError) {
    const notFound = loadError === 'not-found'
    return (
      <div className="board-page">
        <div className="board-header">{breadcrumb}</div>
        <div className="empty-state">
          <h1 className="text-heading-xl">{notFound ? "This board doesn't exist" : "Couldn't load this board"}</h1>
          <p className="text-body-sm muted">
            {notFound
              ? 'It may have been deleted, or the link is wrong.'
              : 'Check your connection and try again.'}
          </p>
          <div className="empty-state-actions">
            {!notFound && <Button onClick={retry}>Try again</Button>}
            <Link to="/" className={`btn ${notFound ? 'btn-primary' : 'btn-secondary'}`}>
              Back to boards
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="board-page" aria-busy={loading || undefined}>
      <div className="board-header">
        {breadcrumb}
        {/* The same <h1> element stays in place while loading, so focus moved here on navigation isn't lost. */}
        <h1 className="board-title">
          {loading ? (
            <>
              <span className="skeleton skeleton-title" />
              <span className="sr-only">Loading board…</span>
            </>
          ) : (
            <input
              className="board-name text-heading-2xl"
              aria-label="Board name"
              title="Click to rename"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (cancellingRename.current) cancellingRename.current = false
                else void saveName(name)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') {
                  cancellingRename.current = true
                  revertName()
                  e.currentTarget.blur()
                }
              }}
            />
          )}
        </h1>
        {!loading && (
          <span className="muted text-body-sm">
            {cards.length} {cards.length === 1 ? 'card' : 'cards'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="board-columns">
          {COLUMNS.map((col, i) => (
            <section key={col.id} className="column" aria-label={col.label}>
              <h2 className="column-header text-column-name">
                <span className="column-toggle">
                  <span className="column-name">{col.label}</span>
                </span>
              </h2>
              <div className="card-list">
                {Array.from({ length: 3 - (i % 2) }, (_, n) => (
                  <div key={n} className="kanban-card skeleton-card" aria-hidden="true">
                    <span className="skeleton skeleton-line" />
                    <span className="skeleton skeleton-line short" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={endDrag}
          accessibility={{ announcements, screenReaderInstructions }}
        >
          <div className="board-columns">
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
          </div>
          <DragOverlay>{draggingCard && <div className="kanban-card overlay"><CardBody card={draggingCard} /></div>}</DragOverlay>
        </DndContext>
      )}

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
