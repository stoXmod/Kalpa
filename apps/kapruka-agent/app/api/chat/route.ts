/**
 * POST /api/chat
 *
 * Thin Next.js route handler. Responsibilities:
 *   1. Rate limiting
 *   2. Body parsing + Zod validation
 *   3. Extract lastUserText + build defensive standardMessages
 *   4. Delegate to handleTurn (Stage 0–4 pipeline)
 *
 * All routing, retrieval, model selection, and telemetry live in handle-turn.ts.
 */
import { checkRateLimit, sanitizeMessagesForApi, sanitizeSessionForApi } from '@kapruka/security'
import { SessionSchema } from '@kapruka/types'
import { ZodError } from 'zod'
import { randomUUID } from 'node:crypto'
import { getModelRegistry } from '../../../lib/config.server'
import { handleTurn } from '../../../lib/handle-turn'

export const maxDuration = 60

export async function POST(req: Request) {
  // Registry per-request (Cloudflare Workers env binding gotcha)
  const registry = getModelRegistry()
  const requestId = randomUUID()
  const turnStartMs = Date.now()

  // 1. Rate limiting
  const forwarded = req.headers.get('x-forwarded-for') ?? ''
  const ip = forwarded.split(',').at(-1)?.trim() || 'anonymous'
  if (!checkRateLimit(ip)) {
    return new Response('Too many requests', { status: 429 })
  }

  try {
    const body = await req.json()
    if (process.env.NODE_ENV === 'development') {
      console.log('API Request Body:', JSON.stringify(body, null, 2))
    }

    // 2. Validate + sanitize
    let session: import('@kapruka/types').ShoppingSession
    let messages: any[]

    try {
      session = SessionSchema.parse(sanitizeSessionForApi(body.session))
      messages = sanitizeMessagesForApi(body.messages || [])
    } catch (err) {
      if (err instanceof ZodError) {
        if (process.env.NODE_ENV === 'development') {
          console.error('[Validation error]', err.issues)
        }
        return new Response('Invalid request payload', { status: 400 })
      }
      return new Response('Bad request', { status: 400 })
    }

    // 3. Extract last user text
    const userMessages = messages.filter((m: any) => m.role === 'user')
    const lastUserMessage = userMessages[userMessages.length - 1] ?? null

    let lastUserText = ''
    if (lastUserMessage) {
      if (Array.isArray(lastUserMessage.parts)) {
        lastUserText = lastUserMessage.parts
          .filter((p: any) => p.type === 'text')
          .map((p: any) => p.text ?? '')
          .join('')
      } else if (typeof lastUserMessage.content === 'string') {
        lastUserText = lastUserMessage.content
      }
    }

    // 4. Defensive message mapping (AI SDK v6: convertToModelMessages needs `parts` array)
    const standardMessages = messages.map((m: any) => ({
      id: m.id,
      role: m.role,
      content: m.content || '',
      parts: Array.isArray(m.parts) ? m.parts : [{ type: 'text', text: m.content || '' }],
      ...(m.toolInvocations ? { toolInvocations: m.toolInvocations } : {}),
    }))

    // 5. Delegate to orchestrator
    return await handleTurn({
      session,
      messages,
      lastUserText,
      standardMessages,
      requestId,
      turnStartMs,
      registry,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    const stack = error instanceof Error ? error.stack : ''
    console.error('Chat error:', message, stack)
    return new Response('Internal server error', { status: 500 })
  }
}
