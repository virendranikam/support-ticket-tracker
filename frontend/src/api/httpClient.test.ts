import { describe, expect, it, vi } from 'vitest'
import { ApiError, getJson } from './httpClient.ts'

function stubFetch(response: Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => Promise.resolve(response)),
  )
}

function stubFetchFailure(error: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => Promise.reject(error)),
  )
}

function problemResponse(status: number, problem: object): Response {
  return new Response(JSON.stringify(problem), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

async function captureError(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action()
  } catch (error) {
    return error
  }
  throw new Error('Expected the action to fail.')
}

describe('getJson', () => {
  it('returns the parsed body of a successful response', async () => {
    stubFetch(new Response(JSON.stringify({ total: 3 }), { status: 200 }))

    await expect(getJson<{ total: number }>('/api/tickets/summary')).resolves.toEqual({ total: 3 })
  })

  it('uses the detail of a ProblemDetails error as the message', async () => {
    stubFetch(
      problemResponse(404, {
        title: 'Ticket not found',
        detail: 'No ticket with id 7 exists.',
        status: 404,
      }),
    )

    const error = await captureError(() => getJson('/api/tickets/7'))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ message: 'No ticket with id 7 exists.', status: 404 })
  })

  it('uses the first validation message when the API rejects the input', async () => {
    stubFetch(
      problemResponse(400, {
        title: 'One or more validation errors occurred.',
        status: 400,
        errors: { title: ['Title is required.'] },
      }),
    )

    const error = await captureError(() => getJson('/api/tickets'))

    expect(error).toMatchObject({ message: 'Title is required.', status: 400 })
  })

  it('falls back to a generic message when the error body is not JSON', async () => {
    stubFetch(new Response('<html>Internal Server Error</html>', { status: 500 }))

    const error = await captureError(() => getJson('/api/tickets'))

    expect(error).toMatchObject({
      message: 'The server could not process the request. Please try again.',
      status: 500,
      isServiceUnreachable: false,
    })
  })

  it.each([502, 503, 504])('recognises HTTP %i as an unreachable service', async (status) => {
    stubFetch(new Response(null, { status }))

    const error = await captureError(() => getJson('/api/tickets'))

    expect(error).toMatchObject({
      message: 'The ticket service is not responding. Please try again.',
      isServiceUnreachable: true,
    })
  })

  it('reports a network failure in plain language', async () => {
    stubFetchFailure(new TypeError('Failed to fetch'))

    const error = await captureError(() => getJson('/api/tickets'))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      message: 'Could not reach the server. Check your connection and try again.',
      isServiceUnreachable: true,
    })
  })

  it('lets a cancelled request surface as an abort, not as an API error', async () => {
    const abortError = new DOMException('The operation was aborted.', 'AbortError')
    stubFetchFailure(abortError)
    const controller = new AbortController()
    controller.abort()

    const error = await captureError(() => getJson('/api/tickets', controller.signal))

    expect(error).toBe(abortError)
  })
})
