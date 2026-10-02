import { HttpError } from '../../utils/http-error.js'
import { logger } from '../../utils/logger.js'
import { ExternalApiError } from './external-client.js'

/**
 * Runs a provider call and maps expected external failures to a friendly 502.
 * A provider being down must never crash the backend.
 */
export async function runProvider<T>(providerName: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof HttpError) {
      throw error
    }
    if (error instanceof ExternalApiError) {
      logger.error(`${providerName} provider failed`, {
        code: error.code,
        status: error.status ?? null,
        message: error.message,
      })
      throw new HttpError(502, `The ${providerName} provider is unavailable. Please try again later.`)
    }
    throw error
  }
}