/** The parts of the API's ProblemDetails error body that the UI uses. */
interface ProblemDetails {
  title?: string
  detail?: string
  /** Validation messages keyed by field name. */
  errors?: Record<string, string[]>
}

/** Status used when no HTTP response was received at all. */
const NO_RESPONSE_STATUS = 0

/** An API call that failed. Its message is written for the user and is safe to display. */
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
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

/** Sends a request and returns the response, or throws an {@link ApiError} if it did not succeed. */
export async function sendRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')

  let response: Response
  try {
    response = await fetch(path, { ...init, headers })
  } catch (error) {
    if (init.signal?.aborted) {
      // The caller cancelled the request on purpose, for example because the user typed a new
      // search term. That is not a failure to report, so pass the cancellation through.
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
    problem?.detail ?? firstValidationMessage ?? problem?.title ?? fallbackMessage(response.status)

  return new ApiError(message, response.status)
}

async function readProblemDetails(response: Response): Promise<ProblemDetails | undefined> {
  try {
    const body: unknown = await response.json()
    return typeof body === 'object' && body !== null ? (body as ProblemDetails) : undefined
  } catch {
    // The body is empty or not JSON, for example an error page from a proxy.
    // The caller then falls back to a generic message for the status code.
    return undefined
  }
}

function fallbackMessage(status: number): string {
  return status >= 500
    ? 'The server could not process the request. Please try again.'
    : `The request failed (HTTP ${status}).`
}
