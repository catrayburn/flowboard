import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useToast } from './toast/useToast'
import type { BoardSummary } from './types'

export function useBoards(userId: string) {
  const toast = useToast()
  const [boards, setBoards] = useState<BoardSummary[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async function loadData(): Promise<void> {
    const { data, error } = await supabase.from('boards').select('id, name, created_at').order('created_at', { ascending: false })
    if (error) {
      toast.error("Couldn't load your boards", { key: 'load-failed', action: { label: 'Retry', onClick: () => void loadData() } })
    }
    setBoards((data ?? []).map((b) => ({ id: b.id, name: b.name, createdAt: b.created_at })))
    setLoading(false)
  }, [toast])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  /** Creates a board and returns its id (or null on failure). */
  const createBoard = useCallback(
    async (name: string) => {
      const { data, error } = await supabase.from('boards').insert({ name, owner_id: userId }).select('id').single()
      if (error) {
        toast.error("Couldn't create the board", { key: 'create-board-failed' })
        return null
      }
      return data.id as string
    },
    [userId, toast],
  )

  return { boards, loading, createBoard }
}
