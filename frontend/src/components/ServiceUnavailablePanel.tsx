import { RotateCw, ServerOff } from 'lucide-react'
import { MessagePanel } from './MessagePanel.tsx'

interface ServiceUnavailablePanelProps {
  reason: string
  isRetrying: boolean
  onRetry: () => void
}

export function ServiceUnavailablePanel({ reason, isRetrying, onRetry }: ServiceUnavailablePanelProps) {
  return (
    <MessagePanel icon={ServerOff} title="The ticket service is unavailable" tone="error">
      <p>{reason} This page keeps trying and loads your tickets as soon as it is back.</p>
      <button type="button" className="button" onClick={onRetry}>
        <RotateCw aria-hidden className={isRetrying ? 'is-spinning' : undefined} />
        Try now
      </button>
      {import.meta.env.DEV && (
        <p className="message-panel__hint">
          Running locally? Use <code>npm start</code> in the project folder to start the API and this page together.
        </p>
      )}
    </MessagePanel>
  )
}
