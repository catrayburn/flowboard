import { useState } from 'react'
import Card from './Card'
import type { CardData, Status } from '../types'
import { Button, CountBadge, Icon } from '../ui'

/** Mobile accordion defaults: Backlog and Done closed, In Progress and In Review open. */
const DEFAULT_OPEN: Record<Status, boolean> = {
  backlog: false,
  'in-progress': true,
  'in-review': true,
  done: false,
}

interface Props {
  id: Status
  label: string
  cards: CardData[]
  draggingId: string | null
  onOpen: (card: CardData) => void
  onAdd: (status: Status) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDrop: (status: Status, beforeId?: string) => void
}

export default function Column({ id, label, cards, draggingId, onOpen, onAdd, onDragStart, onDragEnd, onDrop }: Props) {
  const [over, setOver] = useState(false)
  // Only collapses in the mobile layout; on desktop the CSS keeps every column open.
  const [open, setOpen] = useState(DEFAULT_OPEN[id])

  return (
    <section
      className={`column${over ? ' over' : ''}${open ? '' : ' collapsed'}`}
      aria-label={label}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setOver(true)
        setOpen(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onDrop(id)
      }}
    >
      <h2 className="column-header text-column-name">
        <button
          type="button"
          className="column-toggle"
          aria-expanded={open}
          aria-controls={`column-${id}`}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="column-name">{label}</span>
          <CountBadge count={cards.length} />
          <span className={`column-chevron${open ? ' open' : ''}`}>
            <Icon name="chevron" />
          </span>
        </button>
      </h2>

      <div className="column-content" id={`column-${id}`}>
        {cards.length === 0 ? (
          <div className="drop-zone">
            <Icon name="upload" />
            <p className="text-card-title muted">Drop a card here or add one below</p>
          </div>
        ) : (
          <div className="card-list">
            {cards.map((card) => (
              <Card
                key={card.id}
                card={card}
                dragging={draggingId === card.id}
                onOpen={onOpen}
                onDragStart={onDragStart}
                onDragEnd={() => {
                  setOver(false)
                  onDragEnd()
                }}
                onDropOnCard={(targetId) => {
                  setOver(false)
                  onDrop(id, targetId)
                }}
              />
            ))}
          </div>
        )}

        <Button variant="ghost-muted" icon="plus" onClick={() => onAdd(id)}>
          Add card
        </Button>
      </div>
    </section>
  )
}
