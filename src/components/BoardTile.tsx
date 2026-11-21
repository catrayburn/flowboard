import { Link } from 'react-router-dom'
import type { BoardSummary } from '../types'

export default function BoardTile({ board }: { board: BoardSummary }) {
  const created = new Date(board.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <Link to={`/boards/${board.id}`} className="board-tile">
      <span className="text-title-board-tile board-tile-name">{board.name}</span>
      <span className="text-body-sm board-tile-date">{created}</span>
    </Link>
  )
}
