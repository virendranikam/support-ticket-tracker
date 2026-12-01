import { describe, expect, it, vi } from 'vitest'
import { ApiError } from './httpClient.ts'
import { createQueryClient } from './queryClient.ts'

describe('createQueryClient', () => {
  it.each([
    [400, 1],
    [404, 1],
    [500, 2],
    [503, 2],
  ])('calls the API for HTTP %i in total %i time(s)', async (status, expectedCalls) => {
    const queryFn = vi.fn(() => Promise.reject(new ApiError('Failed.', status)))
    const queryClient = createQueryClient(1)

    const query = queryClient.fetchQuery({ queryKey: ['tickets'], queryFn, retryDelay: 0 })

    await expect(query).rejects.toThrow('Failed.')
    expect(queryFn).toHaveBeenCalledTimes(expectedCalls)
  })
})
