interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

const NO_RESPONSE_STATUS = 0
const NOT_FOUND_STATUS = 404
const UNREACHABLE_STATUSES = [NO_RESPONSE_STATUS, 502, 503, 504]

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }

  get isServiceUnreachable(): boolean {
    return UNREACHABLE_STATUSES.includes(this.status)
  }
}

export function isNotFound(error: Error): boolean {
  return error instanceof ApiError && error.status === NOT_FOUND_STATUS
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

  let response: Response
  try {
    response = await fetch(path, { ...init, headers })
  } catch (error) {
    if (init.signal?.aborted) {
      // Cancelled by the caller, so there is no failure to report.
      throw error
    }
    throw new ApiError(
      'Could not reach the server. Check your connection and try again.',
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
  if (UNREACHABLE_STATUSES.includes(status)) {
    return 'The ticket service is not responding. Please try again.'
  }
  return status >= 500
    ? 'The server could not process the request. Please try again.'
    : `The request failed (HTTP ${status}).`
}
