import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Column from './Column'
import CardModal from './CardModal'
import { useBoard } from '../useBoard'
import { COLUMNS } from '../types'
import type { CardData, CardInput, Status } from '../types'

type ModalState = { mode: 'closed' } | { mode: 'create'; status: Status } | { mode: 'edit'; card: CardData }

export default function Board() {
  const { id = '' } = useParams()
  const { name, setName, saveName, cards, loading, error, clearError, addCard, updateCard, deleteCard, moveCard } = useBoard(id)
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const close = () => setModal({ mode: 'closed' })

  const save = (input: CardInput) => {
    if (modal.mode === 'edit') updateCard(modal.card.id, input)
    else addCard(input)
    close()
  }

  const remove = () => {
    if (modal.mode === 'edit') deleteCard(modal.card.id)
    close()
  }

  const drop = (status: Status, beforeId?: string) => {
    if (draggingId) moveCard(draggingId, status, beforeId)
    setDraggingId(null)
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
          onBlur={() => saveName(name)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <span className="muted text-body-sm">
          {cards.length} {cards.length === 1 ? 'card' : 'cards'}
        </span>
      </div>

      {error && (
        <div className="notice notice-error board-error" role="alert">
          {error}{' '}
          <button type="button" className="link" onClick={clearError}>
            Dismiss
          </button>
        </div>
      )}

      <main className="board-columns">
        {COLUMNS.map((col) => (
          <Column
            key={col.id}
            id={col.id}
            label={col.label}
            cards={cards.filter((c) => c.status === col.id)}
            draggingId={draggingId}
            onOpen={(card) => setModal({ mode: 'edit', card })}
            onAdd={(status) => setModal({ mode: 'create', status })}
            onDragStart={setDraggingId}
            onDragEnd={() => setDraggingId(null)}
            onDrop={drop}
          />
        ))}
      </main>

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
