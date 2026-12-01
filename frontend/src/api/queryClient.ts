import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './httpClient.ts'

const RECONNECT_INTERVAL_MS = 5000

export function isUnreachable(error: Error | null): boolean {
  return error instanceof ApiError && error.isUnreachable
}

export function createQueryClient(retry: number): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry,
        refetchInterval: (query) => (isUnreachable(query.state.error) ? RECONNECT_INTERVAL_MS : false),
      },
    },
  })
}
