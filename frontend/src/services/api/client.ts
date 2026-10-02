import { API_BASE_URL } from '../../utils/constants'

/** Error thrown when an API request fails. */
export class ApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Reads a backend `{ error }` message when present, else the fallback. */
async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
      return body.error
    }
  } catch {
    // Non-JSON body — keep the generic fallback.
  }
  return fallback
}

/** Thin fetch wrapper shared by all service modules. */
export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    })
  } catch {
    throw new ApiError(
      `Unable to reach the TripWise backend at ${API_BASE_URL}. Is it running?`,
    )
  }

  if (!response.ok) {
    const message = await readErrorMessage(
      response,
      `Request to ${path} failed with status ${response.status}.`,
    )
    throw new ApiError(message, response.status)
  }

  return (await response.json()) as T
}