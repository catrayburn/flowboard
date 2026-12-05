import { useState, useSyncExternalStore } from 'react'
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

const MOBILE_QUERY = '(max-width: 720px)'
const subscribeMobile = (onChange: () => void) => {
  const query = window.matchMedia(MOBILE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const isMobileNow = () => window.matchMedia(MOBILE_QUERY).matches

export default function Column({ id, label, cards, highlighted, onOpen, onAdd }: Props) {
  // Columns only collapse in the mobile layout. On desktop the header is a plain heading,
  // so screen readers aren't told a fully visible column is "collapsed" (WCAG 4.1.2).
  const isMobile = useSyncExternalStore(subscribeMobile, isMobileNow)
  const [open, setOpen] = useState(DEFAULT_OPEN[id])
  const { setNodeRef } = useDroppable({ id: `column:${id}`, data: { type: 'column', status: id } })

  // Dragging over a closed column (mobile accordion) opens it so the card can be dropped inside.
  if (highlighted && !open) setOpen(true)

  const collapsed = isMobile && !open
  const count = (
    <>
      <CountBadge count={cards.length} />
      <span className="sr-only">{cards.length === 1 ? 'card' : 'cards'}</span>
    </>
  )

  return (
    <section
      ref={setNodeRef}
      className={`column${highlighted ? ' over' : ''}${collapsed ? ' collapsed' : ''}`}
      aria-label={label}
    >
      <h2 className="column-header text-column-name">
        {isMobile ? (
          <button
            type="button"
            className="column-toggle"
            aria-expanded={open}
            aria-controls={`column-${id}`}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="column-name">{label}</span>
            {count}
            <span className={`column-chevron${open ? ' open' : ''}`}>
              <Icon name="chevron" />
            </span>
          </button>
        ) : (
          <span className="column-toggle">
            <span className="column-name">{label}</span>
            {count}
          </span>
        )}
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
