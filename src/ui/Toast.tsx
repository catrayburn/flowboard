import type { ToastAction, ToastKind } from '../toast/toastReducer'
import { Icon } from './Icon'

interface Props {
  kind: ToastKind
  message: string
  action?: ToastAction
  onAction: () => void
  onDismiss: () => void
  onPause: () => void
  onResume: () => void
}

export function Toast({ kind, message, action, onAction, onDismiss, onPause, onResume }: Props) {
  return (
    <div
      className={`toast toast-${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
      // Success toasts carry no action, so a click anywhere simply dismisses them.
      onClick={kind === 'success' ? onDismiss : undefined}
    >
      {kind === 'success' && <Icon name="check-success" />}
      {kind === 'error' && <Icon name="alert-danger" />}
      <span className={`toast-message ${kind === 'success' ? 'text-caption-xs' : 'text-label-sm'}`}>{message}</span>
      {action && (
        <button type="button" className="toast-action text-label-sm" onClick={onAction}>
          {action.label}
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
