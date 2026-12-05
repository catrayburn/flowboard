import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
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
  /** True while a dragged card is hovering over this column (or a card in it). */
  highlighted: boolean
  onOpen: (card: CardData) => void
  onAdd: (status: Status) => void
}

export default function Column({ id, label, cards, highlighted, onOpen, onAdd }: Props) {
  // Only collapses in the mobile layout; on desktop the CSS keeps every column open.
  const [open, setOpen] = useState(DEFAULT_OPEN[id])
  const { setNodeRef } = useDroppable({ id: `column:${id}`, data: { type: 'column', status: id } })

  // Dragging over a closed column (mobile accordion) opens it so the card can be dropped inside.
  if (highlighted && !open) setOpen(true)

  return (
    <section
      ref={setNodeRef}
      className={`column${highlighted ? ' over' : ''}${open ? '' : ' collapsed'}`}
      aria-label={label}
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
              <Card key={card.id} card={card} onOpen={onOpen} />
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
