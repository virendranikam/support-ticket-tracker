interface ErrorMessageProps {
  message: string
  /** When given, a "Try again" button is shown that calls this. */
  onRetry?: () => void
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className="alert alert--error" role="alert">
      <p className="alert__text">{message}</p>
      {onRetry && (
        <button type="button" className="button button--small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
