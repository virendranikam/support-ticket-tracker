import { QueryClient } from '@tanstack/react-query'
import { isRejectedRequest, isServiceUnavailable } from './httpClient.ts'

const RECONNECT_INTERVAL_MS = 5000

export function createQueryClient(maxRetryCount: number): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // The default pauses requests while offline, which looks like endless loading.
        networkMode: 'always',
        retry: (failureCount, error) => failureCount < maxRetryCount && !isRejectedRequest(error),
        refetchInterval: (query) => (isServiceUnavailable(query.state.error) ? RECONNECT_INTERVAL_MS : false),
      },
      mutations: {
        networkMode: 'always',
      },
    },
  })
}
