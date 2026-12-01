import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ToastContext, type ToastTone } from '../hooks/useToast.ts'

interface Toast {
  id: number
  message: string
  tone: ToastTone
}

const MAX_VISIBLE_TOASTS = 3
const TOAST_DURATION_MS: Record<ToastTone, number> = { success: 4000, error: 8000 }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [toastContainer, setToastContainer] = useState<HTMLElement | null>(null)
  const nextToastId = useRef(1)

  const dismissToast = useCallback((toastId: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== toastId))
  }, [])

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = nextToastId.current
      nextToastId.current += 1
      setToasts((current) => [...current, { id, message, tone }].slice(-MAX_VISIBLE_TOASTS))
      window.setTimeout(() => {
        dismissToast(id)
      }, TOAST_DURATION_MS[tone])
    },
    [dismissToast],
  )

  const contextValue = useMemo(() => ({ showToast, setToastContainer }), [showToast])

  const toastRegion = (
    <div className="toasts" role="status" aria-atomic="false">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast--${toast.tone}`}
          role={toast.tone === 'error' ? 'alert' : undefined}
        >
          {toast.tone === 'error' ? <CircleAlert aria-hidden /> : <CircleCheck aria-hidden />}
          <p>{toast.message}</p>
          <button
            type="button"
            className="icon-button"
            aria-label="Dismiss"
            onClick={() => {
              dismissToast(toast.id)
            }}
          >
            <X aria-hidden />
          </button>
        </div>
      ))}
    </div>
  )

  return (
    <ToastContext value={contextValue}>
      {children}
      {toastContainer ? createPortal(toastRegion, toastContainer) : toastRegion}
    </ToastContext>
  )
}
