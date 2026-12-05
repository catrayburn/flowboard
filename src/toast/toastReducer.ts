export type ToastKind = 'success' | 'undo' | 'error'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastItem {
  id: string
  /** Toasts with the same key replace each other instead of stacking. */
  key?: string
  kind: ToastKind
  message: string
  /** Auto-dismiss delay in ms; 0 = stays until dismissed. */
  duration: number
  action?: ToastAction
  /** Keyboard shortcut shown next to the action, e.g. "⌘Z". */
  hint?: string
}

export type ToastAddAction = { type: 'add'; toast: ToastItem }
export type ToastDismissAction = { type: 'dismiss'; id: string }
export type ToastReducerAction = ToastAddAction | ToastDismissAction

export const MAX_VISIBLE = 4

/** Oldest first; the newest toast is last (rendered nearest the screen edge). */
export function toastReducer(state: ToastItem[], action: ToastReducerAction): ToastItem[] {
  switch (action.type) {
    case 'add': {
      const { toast } = action
      if (toast.key) {
        const idx = state.findIndex((t) => t.key === toast.key)
        if (idx !== -1) return state.map((t, i) => (i === idx ? toast : t))
      }
      const next = [...state, toast]
      while (next.length > MAX_VISIBLE) {
        // Evict the oldest toast, but keep errors if anything else can go.
        const evict = next.findIndex((t) => t.kind !== 'error')
        next.splice(evict === -1 ? 0 : evict, 1)
      }
      return next
    }
    case 'dismiss':
      return state.filter((t) => t.id !== action.id)
  }
}
