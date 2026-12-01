import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, type PointerEvent, type ReactNode, type SyntheticEvent } from 'react'
import { useToast } from '../hooks/useToast.ts'

interface DialogProps {
  title: string
  variant: 'drawer' | 'centered'
  closeOnBackdropClick?: boolean
  onClose: () => void
  children: ReactNode
}

export function Dialog({ title, variant, closeOnBackdropClick = false, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { setToastContainer } = useToast()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    setToastContainer(dialog)
    // Closing before removal lets the browser return focus to where it was.
    return () => {
      setToastContainer(null)
      dialog?.close()
    }
  }, [setToastContainer])

  function handleCancel(event: SyntheticEvent) {
    event.preventDefault()
    onClose()
  }

  function handlePointerDown(event: PointerEvent) {
    if (closeOnBackdropClick && event.target === event.currentTarget) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={`dialog dialog--${variant}`}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
    >
      <div className="dialog__surface">
        <header className="dialog__header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <X aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
