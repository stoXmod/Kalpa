import { expect, test, describe, mock, beforeAll, afterAll } from 'bun:test'
import type { SanitizableMessage } from '@kapruka/security'
import type { ShoppingSession } from '@kapruka/types'

// Control variables for per-test mock behavior — read by the closures below
let rateLimitEnabled = true
let offTopic = false

// Mocks are set up inside beforeAll (not top-level) so they don't pollute
// the shared module registry when Bun evaluates other test files.
describe('POST /api/chat route', () => {
  let POST: (req: Request) => Promise<Response>

  beforeAll(async () => {
    mock.module('ai', () => ({
      streamText: () => ({
        toUIMessageStreamResponse: () =>
          new Response(
            new ReadableStream({
              start: (c) => {
                c.enqueue(new TextEncoder().encode('0:"hi"\n'))
                c.close()
              },
            }),
            { headers: { 'Content-Type': 'text/event-stream' } },
          ),
      }),
      stepCountIs: (n: number) => ({ type: 'stepCount', value: n }),
      convertToModelMessages: async (msgs: SanitizableMessage[]) => msgs,
    }))

    mock.module('@ai-sdk/groq', () => ({
      groq: () => ({ modelId: 'llama-3.3-70b-versatile' }),
    }))

    mock.module('@kapruka/mcp-client', () => ({
      connectToKaprukaMcp: async () => ({
        tools: async () => ({ kapruka_search_products: {} }),
        close: async () => {},
      }),
    }))

    mock.module('@kapruka/security', () => ({
      checkRateLimit: () => rateLimitEnabled,
      isLikelyOffTopic: () => offTopic,
      getDeflectionMessage: () => 'Please stay on topic.',
      sanitizeMessagesForApi: (msgs: SanitizableMessage[]) => msgs,
      sanitizeSessionForApi: (s: ShoppingSession) => s,
      sanitiseForPrompt: (s: string) => s,
      hasSinhala: () => false,
    }))

    mock.module('@kapruka/agent-persona', () => ({
      buildSystemPrompt: () => 'You are Kalpa.',
      buildStableSystemPrompt: () => 'You are Kalpa.',
      buildVolatileSuffix: () => 'Session state.',
    }))

    mock.module('@kapruka/types', () => ({
      SessionSchema: { parse: (s: unknown) => s },
    }))

    mock.module('./sigil', () => ({
      getSigilClient: () => null,
      AGENT_NAME_DEFLECTION: 'mock-deflection',
      AGENT_NAME_GREETING: 'mock-greeting',
      AGENT_NAME_SHOPPING: 'mock-shopping',
      AGENT_VERSION: '0.0.0',
    }))

    const mod = await import('../app/api/chat/route')
    POST = mod.POST
  })

  afterAll(() => {
    mock.restore()
  })

  const makeRequest = (body: object, ip = '127.0.0.1') =>
    new Request('http://localhost:4137/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    })

  const validBody = {
    session: {
      phase: 'browsing',
      cart: [],
      recipient: null,
      delivery: null,
      sender: null,
      gift_message: null,
      last_search_results: [],
    },
    messages: [{ role: 'user', content: 'I need a birthday cake for my girlfriend', id: 'msg-1' }],
  }

  test('returns 200 with streaming response for valid request', async () => {
    rateLimitEnabled = true
    offTopic = false
    const res = await POST(makeRequest(validBody))
    expect(res.status).toBe(200)
  })

  test('returns 429 when rate limited', async () => {
    rateLimitEnabled = false
    const res = await POST(makeRequest(validBody, '10.0.0.1'))
    expect(res.status).toBe(429)
    rateLimitEnabled = true
  })

  test('returns 500 on malformed JSON body', async () => {
    const req = new Request('http://localhost:4137/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '127.0.0.1' },
      body: 'not json{{{',
    })
    const res = await POST(req)
    expect(res.status).toBe(500)
  })

  test('returns 200 for off-topic message (deflection stream)', async () => {
    rateLimitEnabled = true
    offTopic = true
    const res = await POST(makeRequest(validBody))
    expect(res.status).toBe(200)
    offTopic = false
  })

  test('includes system prompt and tools in streamText call', async () => {
    rateLimitEnabled = true
    offTopic = false
    let capturedOpts: { system?: string; tools?: unknown } | null = null
    mock.module('ai', () => ({
      streamText: (opts: { system?: string; tools?: unknown }) => {
        capturedOpts = opts
        return { toUIMessageStreamResponse: () => new Response('ok') }
      },
      stepCountIs: (n: number) => ({ type: 'stepCount', value: n }),
      convertToModelMessages: async (msgs: SanitizableMessage[]) => msgs,
    }))

    const { POST: POST2 } = await import('../app/api/chat/route')
    await POST2(makeRequest(validBody))
    const opts = capturedOpts as { system?: string; tools?: unknown } | null
    expect(typeof opts?.system).toBe('string')
    expect(opts?.tools).toBeDefined()
  })
})
