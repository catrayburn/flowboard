import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { CardData } from '../types'
import { Avatar, PriorityBadge } from '../ui'

function formatDate(iso: string) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** Presentational card contents, shared by the in-column card and the drag overlay. */
export function CardBody({ card }: { card: CardData }) {
  return (
    <>
      <p className="kanban-card-title text-card-title">{card.title}</p>
      <div className="kanban-card-meta">
        <PriorityBadge priority={card.priority} />
        {card.dueDate && <span className="text-caption-xs muted">{formatDate(card.dueDate)}</span>}
      </div>
      {card.assignee && (
        <div className="kanban-card-assignee">
          <Avatar name={card.assignee} />
          <span className="text-caption-xs muted">{card.assignee}</span>
        </div>
      )}
    </>
  )
}

interface Props {
  card: CardData
  onOpen: (card: CardData) => void
}

export default function Card({ card, onOpen }: Props) {
  const drag = useDraggable({ id: card.id, data: { type: 'card' } })
  // Each card is also a drop target so a dragged card can be placed before/after it.
  const drop = useDroppable({ id: card.id, data: { type: 'card', status: card.status }, disabled: drag.isDragging })

  return (
    // dnd-kit's attributes make this a focusable role="button" with aria-describedby pointing at the
    // keyboard instructions (see screenReaderInstructions in Board). No aria-label: the visible title,
    // priority, due date and assignee are the button's name. (A native <button> isn't used because
    // Space must pick the card up, not click it.)
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      ref={(node) => {
        drag.setNodeRef(node)
        drop.setNodeRef(node)
      }}
      className={`kanban-card${drag.isDragging ? ' dragging' : ''}`}
      {...drag.attributes}
      {...drag.listeners}
      onClick={() => onOpen(card)}
      onKeyDown={(e) => {
        drag.listeners?.onKeyDown?.(e)
        if (e.key === 'Enter') onOpen(card)
      }}
    >
      <CardBody card={card} />
    </div>
  )
}
