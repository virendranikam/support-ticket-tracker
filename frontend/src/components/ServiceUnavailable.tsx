import { RotateCw, ServerOff } from 'lucide-react'
import { Notice } from './Notice.tsx'

interface ServiceUnavailableProps {
  isRetrying: boolean
  onRetry: () => void
}

export function ServiceUnavailable({ isRetrying, onRetry }: ServiceUnavailableProps) {
  return (
    <Notice icon={ServerOff} title="Can't reach the ticket service" tone="danger">
      <p>The server is not responding. This page keeps trying and loads your tickets as soon as it is back.</p>
      <button type="button" className="button" disabled={isRetrying} onClick={onRetry}>
        <RotateCw aria-hidden className={isRetrying ? 'spin' : undefined} />
        Try now
      </button>
      {import.meta.env.DEV && (
        <p className="notice__hint">
          Running locally? Use <code>npm start</code> in the project folder to start the API and this page together.
        </p>
      )}
    </Notice>
  )
}
