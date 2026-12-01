import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './httpClient.ts'

const RECONNECT_INTERVAL_MS = 5000

export function isServiceUnreachable(error: Error | null): boolean {
  return error instanceof ApiError && error.isServiceUnreachable
}

export function createQueryClient(maxRetryCount: number): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: maxRetryCount,
        refetchInterval: (query) => (isServiceUnreachable(query.state.error) ? RECONNECT_INTERVAL_MS : false),
      },
    },
  })
}
