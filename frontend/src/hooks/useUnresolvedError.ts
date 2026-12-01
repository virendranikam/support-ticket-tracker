import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'

/**
 * The last error of a query until it succeeds. A query without data clears its own error each time
 * it retries, which would make an error message flicker.
 */
export function useUnresolvedError(query: UseQueryResult): Error | null {
  const [unresolvedError, setUnresolvedError] = useState<Error | null>(null)
  const hasCurrentData = query.isSuccess && !query.isPlaceholderData

  if (query.error && query.error !== unresolvedError) {
    setUnresolvedError(query.error)
  } else if (hasCurrentData && unresolvedError) {
    setUnresolvedError(null)
  }

  return unresolvedError
}
