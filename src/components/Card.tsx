import type { CardData } from '../types'
import { Avatar, PriorityBadge } from '../ui'

interface Props {
  card: CardData
  onOpen: (card: CardData) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDropOnCard: (targetId: string) => void
  dragging: boolean
}

function formatDate(iso: string) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function Card({ card, onOpen, onDragStart, onDragEnd, onDropOnCard, dragging }: Props) {
  return (
    <article
      className={`kanban-card${dragging ? ' dragging' : ''}`}
      draggable
      tabIndex={0}
      aria-label={`Edit ${card.title}`}
      onClick={() => onOpen(card)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(card)}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', card.id)
        onDragStart(card.id)
      }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onDropOnCard(card.id)
      }}
    >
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
    </article>
  )
}
