import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { BoardSummary } from './types'

export function useBoards(userId: string) {
  const [boards, setBoards] = useState<BoardSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const { data, error: err } = await supabase
        .from('boards')
        .select('id, name, created_at')
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (err) setError(err.message)
      setBoards((data ?? []).map((b) => ({ id: b.id, name: b.name, createdAt: b.created_at })))
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  /** Creates a board and returns its id (or null on failure). */
  const createBoard = useCallback(
    async (name: string) => {
      const { data, error: err } = await supabase
        .from('boards')
        .insert({ name, owner_id: userId })
        .select('id')
        .single()
      if (err) {
        setError(err.message)
        return null
      }
      return data.id as string
    },
    [userId],
  )

  return { boards, loading, error, createBoard }
}
