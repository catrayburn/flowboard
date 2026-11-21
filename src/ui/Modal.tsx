import { useEffect, useRef } from 'react'
import type { FormEventHandler, ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  title: string
  onClose: () => void
  /** When set the shell renders as a <form> so Enter submits. */
  onSubmit?: FormEventHandler<HTMLFormElement>
  small?: boolean
  children: ReactNode
}

export function Modal({ title, onClose, onSubmit, small, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input, textarea, select')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const className = `modal${small ? ' modal-sm' : ''}`
  const inner = (
    <>
      <div className="modal-header">
        <h2 className="modal-title text-heading-xl">{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </>
  )

  return (
    <div className="modal-overlay" ref={ref} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {onSubmit ? (
        <form className={className} role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit}>
          {inner}
        </form>
      ) : (
        <div className={className} role="dialog" aria-modal="true" aria-label={title}>
          {inner}
        </div>
      )}
    </div>
  )
}
