import { RotateCw, ServerOff } from 'lucide-react'
import { MessagePanel } from './MessagePanel.tsx'

interface ServiceUnavailablePanelProps {
  isRetrying: boolean
  onRetry: () => void
}

export function ServiceUnavailablePanel({ isRetrying, onRetry }: ServiceUnavailablePanelProps) {
  return (
    <MessagePanel icon={ServerOff} title="Can't reach the ticket service" tone="danger">
      <p>The server is not responding. This page keeps trying and loads your tickets as soon as it is back.</p>
      <button type="button" className="button" disabled={isRetrying} onClick={onRetry}>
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
