import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import type { ReactNode } from 'react'
import { Toast } from '../ui/Toast'
import { ToastContext } from './ToastContext'
import type { ToastApi, ToastOptions } from './ToastContext'
import { toastReducer } from './toastReducer'
import type { ToastKind } from './toastReducer'

const DEFAULT_DURATION = { success: 5000, undo: 7000, error: 0 } as const

interface Timer {
  handle: number | null
  remaining: number
  startedAt: number
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, [])
  const timers = useRef(new Map<string, Timer>())
  const counter = useRef(0)

  const dismiss = useCallback((id: string) => {
    const t = timers.current.get(id)
    if (t?.handle) window.clearTimeout(t.handle)
    timers.current.delete(id)
    dispatch({ type: 'dismiss', id })
  }, [])

  const startTimer = useCallback(
    (id: string, ms: number) => {
      const handle = window.setTimeout(() => dismiss(id), ms)
      timers.current.set(id, { handle, remaining: ms, startedAt: Date.now() })
    },
    [dismiss],
  )

  const pause = useCallback((id: string) => {
    const t = timers.current.get(id)
    if (!t || t.handle === null) return
    window.clearTimeout(t.handle)
    timers.current.set(id, { handle: null, remaining: Math.max(t.remaining - (Date.now() - t.startedAt), 500), startedAt: 0 })
  }, [])

  const resume = useCallback(
    (id: string) => {
      const t = timers.current.get(id)
      if (t && t.handle === null) startTimer(id, t.remaining)
    },
    [startTimer],
  )

  // Start a timer for each new auto-dismissing toast; drop timers of toasts that were replaced or evicted.
  useEffect(() => {
    const ids = new Set(toasts.map((t) => t.id))
    for (const [id, t] of timers.current) {
      if (!ids.has(id)) {
        if (t.handle) window.clearTimeout(t.handle)
        timers.current.delete(id)
      }
    }
    for (const toast of toasts) {
      if (toast.duration > 0 && !timers.current.has(toast.id)) startTimer(toast.id, toast.duration)
    }
  }, [toasts, startTimer])

  useEffect(() => {
    const map = timers.current
    return () => map.forEach((t) => t.handle && window.clearTimeout(t.handle))
  }, [])

  const api = useMemo<ToastApi>(() => {
    const add = (kind: ToastKind, message: string, options: ToastOptions = {}) => {
      const id = `toast-${++counter.current}`
      dispatch({
        type: 'add',
        toast: { id, kind, message, key: options.key, duration: options.duration ?? DEFAULT_DURATION[kind], action: options.action },
      })
      return id
    }
    return {
      success: (message, options) => add('success', message, options),
      error: (message, options) => add('error', message, options),
      undo: (message, { onUndo, duration, key }) =>
        add('undo', message, { duration, key, action: { label: 'Undo', onClick: onUndo } }),
      dismiss,
    }
  }, [dismiss])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-viewport" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => (
          <Toast
            key={t.id}
            kind={t.kind}
            message={t.message}
            action={t.action}
            onAction={() => {
              t.action?.onClick()
              dismiss(t.id)
            }}
            onDismiss={() => dismiss(t.id)}
            onPause={() => pause(t.id)}
            onResume={() => resume(t.id)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  )
}
