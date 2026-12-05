import { createContext } from 'react'
import type { ToastAction } from './toastReducer'

export interface ToastOptions {
  key?: string
  duration?: number
  action?: ToastAction
}

export interface ToastApi {
  /** Small green confirmation; auto-dismisses after 5 s. */
  success: (message: string, options?: ToastOptions) => string
  /** Neutral toast with an Undo button (also Ctrl/⌘+Z); auto-dismisses after 10 s. */
  undo: (message: string, options: { onUndo: () => void; duration?: number; key?: string }) => string
  /** Red toast that stays until dismissed (optionally with a Retry-style action). */
  error: (message: string, options?: ToastOptions) => string
  dismiss: (id: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)
