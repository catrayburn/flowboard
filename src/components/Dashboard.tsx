import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBoards } from '../useBoards'
import { useToast } from '../toast/useToast'
import { useDocumentTitle } from '../useDocumentTitle'
import { Button } from '../ui'
import BoardTile from './BoardTile'
import CreateBoardModal from './CreateBoardModal'

export default function Dashboard({ userId }: { userId: string }) {
  const { boards, loading, createBoard } = useBoards(userId)
  const toast = useToast()
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  useDocumentTitle('My Boards')

  const create = async (name: string) => {
    const id = await createBoard(name)
    if (id) {
      toast.success('Board created')
      navigate(`/boards/${id}`)
    }
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="text-heading-2xl dashboard-title">My Boards</h1>
        <Button variant="accent" icon="plus-white" onClick={() => setCreating(true)}>
          New Board
        </Button>
      </div>
      {loading ? (
        <div className="board-grid" aria-busy="true">
          <span className="sr-only" role="status">Loading your boards…</span>
          {[0, 1, 2].map((n) => (
            <div key={n} className="board-tile board-tile-skeleton">
              <span className="skeleton skeleton-line" />
              <span className="skeleton skeleton-line short" />
            </div>
          ))}
        </div>
      ) : boards.length === 0 ? (
        <div className="empty-state">
          <h2 className="text-heading-xl">No boards yet</h2>
          <p className="text-body-sm muted">A board holds your cards in columns from Backlog to Done. Create one to start organizing your work.</p>
          <div className="empty-state-actions">
            <Button icon="plus-white" onClick={() => setCreating(true)}>
              Create your first board
            </Button>
          </div>
        </div>
      ) : (
        <div className="board-grid">
          {boards.map((b) => (
            <BoardTile key={b.id} board={b} />
          ))}
        </div>
      )}
      {creating && <CreateBoardModal onCreate={create} onClose={() => setCreating(false)} />}
    </div>
  )
}
