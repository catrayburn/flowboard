import { useEffect, useId, useRef } from 'react'
import type { FormEventHandler, ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  title: string
  onClose: () => void
  /** When set the panel renders as a <form> so Enter submits. */
  onSubmit?: FormEventHandler<HTMLFormElement>
  small?: boolean
  children: ReactNode
}

/**
 * Modal built on the native <dialog> opened with showModal(), so the browser keeps keyboard focus
 * inside it and makes the page behind inert. On close, focus returns to whatever opened it.
 */
export function Modal({ title, onClose, onSubmit, small, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // Kept in a ref so the open/close effect runs once, not every time the parent re-renders.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    dialog.querySelector<HTMLElement>('input, textarea, select')?.focus()
    return () => {
      if (dialog.open) dialog.close()
      // Return focus to the control that opened the dialog, if it's still on the page.
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  const className = `modal${small ? ' modal-sm' : ''}`
  const inner = (
    <>
      <div className="modal-header">
        <h2 id={titleId} className="modal-title text-heading-xl">
          {title}
        </h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </>
  )

  return (
    // Mouse convenience only: a click on the backdrop closes. Keyboard users have Escape and the Close button.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className={`modal-dialog${small ? ' modal-dialog-sm' : ''}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Escape: let React unmount the dialog instead of the browser closing it.
        e.preventDefault()
        onCloseRef.current()
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      {onSubmit ? (
        <form className={className} onSubmit={onSubmit}>
          {inner}
        </form>
      ) : (
        <div className={className}>{inner}</div>
      )}
    </dialog>
  )
}
