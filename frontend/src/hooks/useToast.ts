import { createContext, use } from 'react'

export type ToastTone = 'success' | 'error'
export type ShowToast = (message: string, tone?: ToastTone) => void

interface ToastContextValue {
  showToast: ShowToast
  /** Everything outside an open modal dialog is inert, so the dialog becomes the container. */
  setToastContainer: (container: HTMLElement | null) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const toast = use(ToastContext)
  if (!toast) {
    throw new Error('useToast must be used inside ToastProvider.')
  }
  return toast
}
