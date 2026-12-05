import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Toast } from '../ui/Toast'
import { ToastContext } from './ToastContext'
import type { ToastApi, ToastOptions } from './ToastContext'
import { toastReducer } from './toastReducer'
import type { ToastKind } from './toastReducer'

const DEFAULT_DURATION = { success: 5000, undo: 10000, error: 0 } as const

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const UNDO_HINT = IS_MAC ? '⌘Z' : 'Ctrl+Z'
const UNDO_SPOKEN = IS_MAC ? 'Command Z' : 'Control Z'

/** True when focus is in a text field, where Ctrl/⌘+Z should keep undoing typing. */
const isEditingText = (el: Element | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

interface Timer {
  handle: number | null
  remaining: number
  startedAt: number
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, [])
  const timers = useRef(new Map<string, Timer>())
  const counter = useRef(0)
  // Screen-reader text for the two always-present live regions below. The visible toasts themselves
  // aren't live regions, so each message is announced exactly once (WCAG 4.1.3).
  const [announcement, setAnnouncement] = useState({ polite: '', assertive: '' })
  const toastsRef = useRef(toasts)
  useEffect(() => {
    toastsRef.current = toasts
  }, [toasts])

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

  // Ctrl/⌘+Z runs the newest Undo while its toast is showing, so keyboard users don't have to
  // tab to the toast before it disappears (WCAG 2.2.1). Text fields keep their own undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return
      if (isEditingText(document.activeElement)) return
      const latest = [...toastsRef.current].reverse().find((t) => t.kind === 'undo')
      if (!latest?.action) return
      e.preventDefault()
      latest.action.onClick()
      dismiss(latest.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dismiss])

  const api = useMemo<ToastApi>(() => {
    const add = (kind: ToastKind, message: string, options: ToastOptions = {}, hint?: string) => {
      const id = `toast-${++counter.current}`
      dispatch({
        type: 'add',
        toast: { id, kind, message, key: options.key, duration: options.duration ?? DEFAULT_DURATION[kind], action: options.action, hint },
      })
      let spoken = message
      if (kind === 'undo') spoken += `. Press ${UNDO_SPOKEN} to undo.`
      else if (options.action) spoken += `. ${options.action.label} button in notifications.`
      // A trailing non-breaking space on alternate messages makes a repeated message still count as new.
      if (counter.current % 2) spoken += ' '
      setAnnouncement((a) => (kind === 'error' ? { ...a, assertive: spoken } : { ...a, polite: spoken }))
      return id
    }
    return {
      success: (message, options) => add('success', message, options),
      error: (message, options) => add('error', message, options),
      undo: (message, { onUndo, duration, key }) =>
        add('undo', message, { duration, key, action: { label: 'Undo', onClick: onUndo } }, UNDO_HINT),
      dismiss,
    }
  }, [dismiss])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement.polite}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {announcement.assertive}
      </div>
      <section className="toast-viewport" aria-label="Notifications">
        {toasts.map((t) => (
          <Toast
            key={t.id}
            kind={t.kind}
            message={t.message}
            action={t.action}
            hint={t.hint}
            onAction={() => {
              t.action?.onClick()
              dismiss(t.id)
            }}
            onDismiss={() => dismiss(t.id)}
            onPause={() => pause(t.id)}
            onResume={() => resume(t.id)}
          />
        ))}
      </section>
    </ToastContext.Provider>
  )
}
