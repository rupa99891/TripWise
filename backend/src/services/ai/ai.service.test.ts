import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { createAIService, type AIConfig } from './ai.service.js'
import { AIServiceError, type AICompleteParams } from './ai.types.js'

/**
 * Mocked providers only — these tests never hit the real Gemini or OpenAI
 * APIs. `globalThis.fetch` is stubbed per test and restored afterwards.
 */

const GEMINI_KEY = 'test-gemini-key-123'
const MODEL = 'gemini-3.8-flash'

function geminiConfig(overrides: Partial<AIConfig> = {}): AIConfig {
  return {
    provider: 'gemini',
    model: MODEL,
    apiKey: GEMINI_KEY,
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    timeoutMs: 5000,
    ...overrides,
  }
}

function openaiConfig(overrides: Partial<AIConfig> = {}): AIConfig {
  return {
    provider: 'openai',
    model: 'gpt-4o-mini',
    apiKey: 'test-openai-key-456',
    baseUrl: 'https://api.openai.com/v1',
    timeoutMs: 5000,
    ...overrides,
  }
}

const PARAMS: AICompleteParams = {
  messages: [
    { role: 'system', content: 'You are a trip planner.' },
    { role: 'user', content: 'Plan a 3 day trip.' },
  ],
  temperature: 0.4,
  jsonMode: true,
}

let originalFetch: typeof fetch

function stubFetch(mock: typeof fetch): void {
  originalFetch = globalThis.fetch
  globalThis.fetch = mock
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  if (originalFetch) {
    globalThis.fetch = originalFetch
  }
})

describe('AIService — Gemini provider', () => {
  it('reports configured when a gemini key and model are present', () => {
    const service = createAIService(geminiConfig())
    assert.equal(service.isConfigured(), true)
  })

  it('reports not configured without a gemini key', () => {
    const service = createAIService(geminiConfig({ apiKey: '' }))
    assert.equal(service.isConfigured(), false)
  })

  it('throws not-configured when complete() is called without a key', async () => {
    const service = createAIService(geminiConfig({ apiKey: '' }))
    await assert.rejects(service.complete(PARAMS), (error: unknown) => {
      assert.ok(error instanceof AIServiceError)
      assert.equal(error.code, 'not-configured')
      return true
    })
  })

  it('calls :generateContent with system instruction and user content', async () => {
    let calledUrl = ''
    let calledInit: RequestInit | undefined
    stubFetch(async (input, init) => {
      calledUrl = String(input)
      calledInit = init
      return jsonResponse({
        candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
      })
    })

    const service = createAIService(geminiConfig())
    const result = await service.complete(PARAMS)

    assert.equal(result, '{"ok":true}')
    assert.equal(calledUrl, `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`)
    const headers = new Headers(calledInit?.headers)
    assert.equal(headers.get('content-type'), 'application/json')
    assert.equal(headers.get('x-goog-api-key'), GEMINI_KEY)

    const body = JSON.parse(String(calledInit?.body)) as Record<string, unknown>
    assert.deepEqual(body.systemInstruction, {
      parts: [{ text: 'You are a trip planner.' }],
    })
    assert.deepEqual(body.contents, [
      { role: 'user', parts: [{ text: 'Plan a 3 day trip.' }] },
    ])
    const generationConfig = body.generationConfig as Record<string, unknown>
    assert.equal(generationConfig.temperature, undefined)
    assert.equal(generationConfig.responseMimeType, 'application/json')
  })

  it('maps a non-2xx Gemini error to a sanitized provider error', async () => {
    const leakedKeyBody = GEMINI_KEY
    stubFetch(async () =>
      jsonResponse(
        {
          error: { code: 400, message: `invalid key ${leakedKeyBody}`, status: 'INVALID_ARGUMENT' },
        },
        400,
      ),
    )

    const service = createAIService(geminiConfig())
    await assert.rejects(service.complete(PARAMS), (error: unknown) => {
      assert.ok(error instanceof AIServiceError)
      assert.equal(error.code, 'provider')
      assert.match(error.message, /HTTP 400/)
      assert.ok(!error.message.includes(GEMINI_KEY), 'error message must not leak the key')
      return true
    })
  })

  it('wraps network failures as network errors', async () => {
    stubFetch(async () => {
      throw new TypeError('fetch failed')
    })

    const service = createAIService(geminiConfig())
    await assert.rejects(service.complete(PARAMS), (error: unknown) => {
      assert.ok(error instanceof AIServiceError)
      assert.equal(error.code, 'network')
      return true
    })
  })

  it('wraps aborted requests as timeout errors', async () => {
    stubFetch((_input, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'))
        })
      })
    })

    const service = createAIService(geminiConfig({ timeoutMs: 10 }))
    await assert.rejects(service.complete(PARAMS), (error: unknown) => {
      assert.ok(error instanceof AIServiceError)
      assert.equal(error.code, 'timeout')
      return true
    })
  })

  it('rejects an empty Gemini response body', async () => {
    stubFetch(async () => jsonResponse({ candidates: [{ content: { parts: [] } }] }))

    const service = createAIService(geminiConfig())
    await assert.rejects(service.complete(PARAMS), (error: unknown) => {
      assert.ok(error instanceof AIServiceError)
      assert.equal(error.code, 'provider')
      assert.match(error.message, /empty completion/)
      return true
    })
  })
})

describe('AIService — Gemini transient retries', () => {
  function errorResponse(status: number): Response {
    return jsonResponse({ error: { code: status, message: 'provider error', status: 'UNAVAILABLE' } }, status)
  }

  function successResponse(): Response {
    return jsonResponse({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] })
  }

  it('retries a transient 503 and succeeds on the next attempt', async () => {
    let calls = 0
    stubFetch(async () => {
      calls += 1
      return calls === 1 ? errorResponse(503) : successResponse()
    })

    const service = createAIService(geminiConfig({ geminiRetryBaseDelayMs: 1 }))
    const result = await service.complete(PARAMS)

    assert.equal(result, '{"ok":true}')
    assert.equal(calls, 2)
  })

  it('retries a transient 429 and succeeds on the next attempt', async () => {
    let calls = 0
    stubFetch(async () => {
      calls += 1
      return calls === 1 ? errorResponse(429) : successResponse()
    })

    const service = createAIService(geminiConfig({ geminiRetryBaseDelayMs: 1 }))
    const result = await service.complete(PARAMS)

    assert.equal(result, '{"ok":true}')
    assert.equal(calls, 2)
  })

  it('gives up with a provider error after two extra attempts on a persistent 503', async () => {
    let calls = 0
    stubFetch(async () => {
      calls += 1
      return errorResponse(503)
    })

    const service = createAIService(geminiConfig({ geminiRetryBaseDelayMs: 1 }))
    await assert.rejects(service.complete(PARAMS), (error: unknown) => {
      assert.ok(error instanceof AIServiceError)
      assert.equal(error.code, 'provider')
      assert.match(error.message, /HTTP 503/)
      return true
    })
    assert.equal(calls, 3)
  })

  it('never retries permanent errors (400, 401, 403)', async () => {
    for (const status of [400, 401, 403]) {
      let calls = 0
      stubFetch(async () => {
        calls += 1
        return errorResponse(status)
      })

      const service = createAIService(geminiConfig({ geminiRetryBaseDelayMs: 1 }))
      await assert.rejects(service.complete(PARAMS), (error: unknown) => {
        assert.ok(error instanceof AIServiceError)
        assert.equal(error.code, 'provider')
        assert.match(error.message, new RegExp(`HTTP ${status}`))
        return true
      })
      assert.equal(calls, 1)
    }
  })

  it('backs off exponentially between retries', async () => {
    let calls = 0
    stubFetch(async () => {
      calls += 1
      return errorResponse(503)
    })

    const baseDelayMs = 10
    const service = createAIService(geminiConfig({ geminiRetryBaseDelayMs: baseDelayMs }))
    const started = Date.now()
    await assert.rejects(service.complete(PARAMS), () => true)
    const elapsed = Date.now() - started

    // Two retries wait base + base*2 = 30ms minimum.
    assert.ok(elapsed >= 29, `expected backoff but only waited ${elapsed}ms`)
  })
})

describe('AIService — OpenAI fallback provider', () => {
  it('still calls the chat completions endpoint when provider is openai', async () => {
    let calledUrl = ''
    let calledInit: RequestInit | undefined
    stubFetch(async (input, init) => {
      calledUrl = String(input)
      calledInit = init
      return jsonResponse({
        choices: [{ message: { content: '{"ok":true}' } }],
      })
    })

    const service = createAIService(openaiConfig())
    const result = await service.complete(PARAMS)

    assert.equal(result, '{"ok":true}')
    assert.equal(calledUrl, 'https://api.openai.com/v1/chat/completions')
    const headers = new Headers(calledInit?.headers)
    assert.equal(headers.get('authorization'), 'Bearer test-openai-key-456')

    const body = JSON.parse(String(calledInit?.body)) as Record<string, unknown>
    assert.equal(body.model, 'gpt-4o-mini')
    assert.deepEqual(body.messages, PARAMS.messages)
    assert.deepEqual(body.response_format, { type: 'json_object' })
  })
})