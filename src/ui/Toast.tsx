import type { ToastAction, ToastKind } from '../toast/toastReducer'
import { Icon } from './Icon'

interface Props {
  kind: ToastKind
  message: string
  action?: ToastAction
  /** Keyboard shortcut for the action, shown as a hint (e.g. "⌘Z"). */
  hint?: string
  onAction: () => void
  onDismiss: () => void
  onPause: () => void
  onResume: () => void
}

/**
 * One visible notification. Not a live region itself: ToastProvider announces each message
 * once through its own screen-reader regions.
 */
export function Toast({ kind, message, action, hint, onAction, onDismiss, onPause, onResume }: Props) {
  return (
    // Success toasts carry no action, so a click anywhere dismisses them (a mouse convenience;
    // the close button does the same for keyboard users). Focus/hover pause the auto-dismiss timer.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      className={`toast toast-${kind}`}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
      onClick={kind === 'success' ? onDismiss : undefined}
    >
      {kind === 'success' && <Icon name="check-success" />}
      {kind === 'error' && <Icon name="alert-danger" />}
      <span className={`toast-message ${kind === 'success' ? 'text-caption-xs' : 'text-label-sm'}`}>{message}</span>
      {action && (
        <button type="button" className="toast-action text-label-sm" onClick={onAction} aria-keyshortcuts={hint ? toAriaShortcut(hint) : undefined}>
          {action.label}
          {/* Visual hint only; the shortcut is exposed via aria-keyshortcuts and the spoken announcement. */}
          {hint && (
            <kbd className="toast-hint" aria-hidden="true">
              {hint}
            </kbd>
          )}
        </button>
      )}
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss notification"
        onClick={(e) => {
          e.stopPropagation()
          onDismiss()
        }}
      >
        <Icon name="close" size={10} />
      </button>
    </div>
  )
}

/** "⌘Z" → "Meta+Z", "Ctrl+Z" → "Control+Z" (the aria-keyshortcuts format). */
function toAriaShortcut(hint: string) {
  return hint.replace('⌘', 'Meta+').replace('Ctrl', 'Control')
}
