/**
 * Shared HTTP client for external travel providers.
 *
 * Every failure is mapped to a typed ExternalApiError so services can decide
 * how to degrade (fallback provider, friendly 502, ...) without ever leaking
 * request details or api keys.
 */

export type ExternalErrorCode = 'timeout' | 'network' | 'http' | 'invalid'

export class ExternalApiError extends Error {
  readonly code: ExternalErrorCode
  readonly status?: number

  constructor(code: ExternalErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'ExternalApiError'
    this.code = code
    this.status = status
  }
}

export interface ExternalRequestOptions {
  timeoutMs: number
  /** Optional bearer token; only sent via the Authorization header, never logged. */
  apiKey?: string
  headers?: Record<string, string>
}

export async function fetchJson(url: string, options: ExternalRequestOptions): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs)

  try {
    const headers: Record<string, string> = { Accept: 'application/json', ...options.headers }
    if (options.apiKey) {
      headers.Authorization = `Bearer ${options.apiKey}`
    }

    const response = await fetch(url, { method: 'GET', headers, signal: controller.signal })

    if (!response.ok) {
      throw new ExternalApiError(
        'http',
        `External API returned HTTP ${response.status}.`,
        response.status,
      )
    }

    let data: unknown
    try {
      data = await response.json()
    } catch {
      throw new ExternalApiError('invalid', 'External API returned an unparseable response.')
    }
    return data
  } catch (error) {
    if (error instanceof ExternalApiError) {
      throw error
    }
    if (controller.signal.aborted) {
      throw new ExternalApiError(
        'timeout',
        `External API request timed out after ${options.timeoutMs}ms.`,
      )
    }
    throw new ExternalApiError('network', 'Unable to reach the external API.')
  } finally {
    clearTimeout(timer)
  }
}