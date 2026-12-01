import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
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
  const nextId = useRef(1)
  const toastRegionRef = useRef<HTMLDivElement>(null)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = nextId.current
      nextId.current += 1
      setToasts((current) => [...current, { id, message, tone }].slice(-MAX_VISIBLE_TOASTS))
      window.setTimeout(() => {
        dismiss(id)
      }, TOAST_DURATION_MS[tone])
    },
    [dismiss],
  )

  // Reopening the popover puts it above a dialog that was opened after it.
  useEffect(() => {
    const region = toastRegionRef.current
    if (toasts.length === 0 || !region) {
      return
    }
    region.hidePopover()
    region.showPopover()
  }, [toasts])

  return (
    <ToastContext value={showToast}>
      {children}
      <div ref={toastRegionRef} className="toasts" popover="manual" role="status">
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
                dismiss(toast.id)
              }}
            >
              <X aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
