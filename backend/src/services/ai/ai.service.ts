import { env } from '../../config/env.js'
import { logger } from '../../utils/logger.js'
import {
  AIServiceError,
  type AICompleteParams,
  type AIService,
  type AICompletionMessage,
} from './ai.types.js'

/**
 * Settings used to reach an AI provider. `provider` selects the transport:
 * "openai" hits an OpenAI-compatible chat completions endpoint and "gemini"
 * hits the Gemini REST `generateContent` endpoint.
 */
export interface AIConfig {
  provider: 'openai' | 'gemini'
  model: string
  apiKey: string
  baseUrl: string
  timeoutMs: number
  /** Transient Gemini retries (429/503). Defaults to 2 additional attempts. */
  geminiMaxRetries?: number
  /** Base backoff delay in ms; it doubles after every attempt. Defaults to 1000. */
  geminiRetryBaseDelayMs?: number
}

function defaultConfigFromEnv(): AIConfig {
  const provider: AIConfig['provider'] = env.geminiApiKey !== '' ? 'gemini' : 'openai'
  return {
    provider,
    model: provider === 'gemini' ? env.geminiModel : env.aiModel,
    apiKey: provider === 'gemini' ? env.geminiApiKey : env.aiApiKey,
    baseUrl: provider === 'gemini' ? env.geminiBaseUrl : env.aiBaseUrl,
    timeoutMs: env.aiTimeoutMs,
  }
}

function isConfigured(config: AIConfig): boolean {
  const provider = config.provider.trim().toLowerCase()
  return (
    (provider === 'openai' || provider === 'gemini') &&
    config.apiKey.trim() !== '' &&
    config.model.trim() !== ''
  )
}

/**
 * Builds the provider service. When the environment is not configured the
 * service still exists, but `isConfigured()` returns false and `complete()`
 * throws a `not-configured` AIServiceError.
 */
export function createAIService(config: AIConfig = defaultConfigFromEnv()): AIService {
  const configured = isConfigured(config)
  return {
    isConfigured: () => configured,
    async complete(params: AICompleteParams): Promise<string> {
      if (!configured) {
        throw new AIServiceError('not-configured', 'AI itinerary generation is not configured.')
      }
      if (config.provider === 'gemini') {
        return completeGemini(config, params)
      }
      return completeOpenAICompatible(config, params)
    },
  }
}

async function completeOpenAICompatible(config: AIConfig, params: AICompleteParams): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), config.timeoutMs)
  try {
    const body: Record<string, unknown> = {
      model: config.model,
      messages: params.messages as AICompletionMessage[],
      temperature: params.temperature ?? 0.4,
    }
    if (params.jsonMode !== false) {
      body.response_format = { type: 'json_object' }
    }

    const response = await fetch(`${config.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    if (!response.ok) {
      const detail = await readProviderError(response, config)
      throw new AIServiceError('provider', `AI provider returned HTTP ${response.status}.${detail}`)
    }

    const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const content = payload.choices?.[0]?.message?.content
    if (typeof content !== 'string' || content.trim() === '') {
      throw new AIServiceError('provider', 'AI provider returned an empty completion.')
    }
    return content.trim()
  } catch (error) {
    if (error instanceof AIServiceError) {
      throw error
    }
    if (controller.signal.aborted) {
      throw new AIServiceError('timeout', `AI provider request timed out after ${config.timeoutMs}ms.`)
    }
    throw new AIServiceError('network', 'Unable to reach the AI provider.')
  } finally {
    clearTimeout(timer)
  }
}

/** Removes any occurrence of the api key from text before it is logged. */
function scrubKey(text: string, config: AIConfig): string {
  return config.apiKey === '' ? text : text.split(config.apiKey).join('[redacted]')
}

/**
 * Calls the Gemini REST `generateContent` endpoint. The itinerary messages
 * keep their existing roles: system messages become the system instruction
 * and user messages become the single user content turn.
 */
async function completeGemini(config: AIConfig, params: AICompleteParams): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), config.timeoutMs)
  try {
    const systemText = params.messages
      .filter((message) => message.role === 'system')
      .map((message) => message.content)
      .join('\n\n')
    const userText = params.messages
      .filter((message) => message.role === 'user')
      .map((message) => message.content)
      .join('\n\n')

    const body: Record<string, unknown> = {
      contents: [{ role: 'user', parts: [{ text: userText }] }],
    }
    if (systemText !== '') {
      body.systemInstruction = { parts: [{ text: systemText }] }
    }
    const generationConfig: Record<string, unknown> = {}
    if (params.jsonMode !== false) {
      generationConfig.responseMimeType = 'application/json'
    }
    body.generationConfig = generationConfig

    const maxRetries = config.geminiMaxRetries ?? 2
    const baseDelayMs = config.geminiRetryBaseDelayMs ?? 1000

    let attempt = 0
    while (true) {
      const response = await fetch(
        `${config.baseUrl.replace(/\/+$/, '')}/models/${encodeURIComponent(config.model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': config.apiKey,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        },
      )

      if (response.ok) {
        const payload = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
        }
        const content = payload.candidates?.[0]?.content?.parts?.[0]?.text
        if (typeof content !== 'string' || content.trim() === '') {
          throw new AIServiceError('provider', 'AI provider returned an empty completion.')
        }
        return content.trim()
      }

      const detail = await readProviderError(response, config)
      const isRetryable = response.status === 429 || response.status === 503
      if (!isRetryable || attempt >= maxRetries) {
        throw new AIServiceError('provider', `AI provider returned HTTP ${response.status}.${detail}`)
      }

      attempt += 1
      await waitWithBackoff(baseDelayMs * 2 ** (attempt - 1), controller.signal)
    }
  } catch (error) {
    if (error instanceof AIServiceError) {
      throw error
    }
    if (controller.signal.aborted) {
      throw new AIServiceError('timeout', `AI provider request timed out after ${config.timeoutMs}ms.`)
    }
    throw new AIServiceError('network', 'Unable to reach the AI provider.')
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Waits for the backoff delay, resolving early if the caller's abort signal
 * fires so the overall provider timeout still wins.
 */
function waitWithBackoff(delayMs: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, delayMs)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('The operation was aborted.', 'AbortError'))
      },
      { once: true },
    )
  })
}

/**
 * Reads the provider error body, logs the HTTP status with sanitized details
 * (message / status / code), and returns a short detail string for the error.
 * Handles both OpenAI-compatible (`type` + `code`) and Gemini (`status` +
 * numeric `code`) error shapes. The api key is never logged and never
 * preserved in the detail.
 */
async function readProviderError(response: Response, config: AIConfig): Promise<string> {
  let bodyText = ''
  try {
    bodyText = await response.text()
  } catch {
    logger.error(`AI provider returned HTTP ${response.status} (body could not be read)`)
    return ' Provider response body could not be read.'
  }

  const safeText = scrubKey(bodyText, config)
  let message = ''
  let type = ''
  let status = ''
  let code = ''
  try {
    const parsed: unknown = JSON.parse(safeText)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'error' in parsed) {
      const errorField = (parsed as Record<string, unknown>).error
      if (errorField && typeof errorField === 'object' && !Array.isArray(errorField)) {
        const record = errorField as Record<string, unknown>
        if (typeof record.message === 'string') message = record.message
        if (typeof record.type === 'string') type = record.type
        if (typeof record.status === 'string') status = record.status
        if (typeof record.code === 'string' || typeof record.code === 'number') {
          code = String(record.code)
        }
      }
    }
  } catch {
    // Body is not JSON — the sanitized raw text is logged below instead.
  }

  logger.error(`AI provider returned HTTP ${response.status}`, {
    providerMessage: message,
    providerType: type,
    providerStatus: status,
    providerCode: code,
    responseBody:
      safeText.length > 500 ? `${safeText.slice(0, 500)}…` : safeText,
  })

  const parts = [message, type, status, code].filter((part) => part !== '')
  return parts.length > 0 ? ` ${parts.join(' | ')}` : ''
}