interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

const REQUEST_TIMEOUT_MS = 30_000

const NO_RESPONSE_STATUS = 0
const NOT_FOUND_STATUS = 404
const SERVICE_UNAVAILABLE_STATUSES = [NO_RESPONSE_STATUS, 502, 503, 504]

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function isNotFound(error: Error | null): boolean {
  return error instanceof ApiError && error.status === NOT_FOUND_STATUS
}

export function isRejectedRequest(error: Error | null): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500
}

export function isServiceUnavailable(error: Error | null): boolean {
  return error instanceof ApiError && SERVICE_UNAVAILABLE_STATUSES.includes(error.status)
}

export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await sendRequest(path, { signal })
  return (await response.json()) as T
}

export async function sendJson<T>(method: 'POST' | 'PATCH', path: string, body: unknown): Promise<T> {
  const response = await sendRequest(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return (await response.json()) as T
}

export async function sendRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')

  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const signal = init.signal ? AbortSignal.any([init.signal, timeoutSignal]) : timeoutSignal

  let response: Response
  try {
    response = await fetch(path, { ...init, headers, signal })
  } catch (error) {
    if (init.signal?.aborted) {
      // Cancelled by the caller, so there is no failure to report.
      throw error
    }
    throw new ApiError(
      timeoutSignal.aborted
        ? 'The ticket service took too long to answer.'
        : 'The ticket service could not be reached. Check your connection.',
      NO_RESPONSE_STATUS,
    )
  }

  if (!response.ok) {
    throw await toApiError(response)
  }
  return response
}

async function toApiError(response: Response): Promise<ApiError> {
  const problem = await readProblemDetails(response)
  const firstValidationMessage = Object.values(problem?.errors ?? {})
    .flat()
    .at(0)

  const message =
    problem?.detail ?? firstValidationMessage ?? problem?.title ?? defaultErrorMessage(response.status)

  return new ApiError(message, response.status)
}

async function readProblemDetails(response: Response): Promise<ProblemDetails | undefined> {
  try {
    const body: unknown = await response.json()
    return typeof body === 'object' && body !== null ? (body as ProblemDetails) : undefined
  } catch {
    // Not JSON, for example an error page from a proxy.
    return undefined
  }
}

function defaultErrorMessage(status: number): string {
  if (SERVICE_UNAVAILABLE_STATUSES.includes(status)) {
    return 'The ticket service is not responding.'
  }
  return status >= 500 ? 'The server could not process the request.' : `The request failed (HTTP ${status}).`
}
