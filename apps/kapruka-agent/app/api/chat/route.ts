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
import {
  checkRateLimit,
  sanitizeMessagesForApi,
  sanitizeSessionForApi,
  type SanitizableMessage,
  type MessagePart,
} from '@kapruka/security'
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

  // 1. Basic rate limiting
  const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? 'unknown'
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
    let messages: SanitizableMessage[]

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
    const CART_PREFIX = '__cart__:'
    const userMessages = messages.filter((m: SanitizableMessage) => m.role === 'user')
    const lastUserMessage = userMessages[userMessages.length - 1] ?? null

    let lastUserText = ''
    if (lastUserMessage) {
      if (Array.isArray(lastUserMessage.parts)) {
        lastUserText = lastUserMessage.parts
          .filter((p: MessagePart) => p.type === 'text')
          .map((p: MessagePart) => p.text ?? '')
          .join('')
      } else if (typeof lastUserMessage.content === 'string') {
        lastUserText = lastUserMessage.content
      }
    }

    // Strip the silent cart-notification prefix. The AI sees the clean
    // message text; the prefix is only used to hide the bubble in the UI.
    const isCartNotification = lastUserText.startsWith(CART_PREFIX)
    if (isCartNotification) {
      lastUserText = lastUserText.slice(CART_PREFIX.length)
    }

    // 4. Defensive message mapping (AI SDK v6: convertToModelMessages needs `parts` array)
    // Filter out local-only assistant bubbles (__CART_ADDED__:) before reaching the model.
    // Also strip __cart__: prefix from user message parts so the AI never sees it.
    const standardMessages = messages
      .filter((m: SanitizableMessage) => {
        if (m.role !== 'assistant') return true
        const text = Array.isArray(m.parts)
          ? m.parts
              .filter((p: MessagePart) => p.type === 'text')
              .map((p: MessagePart) => p.text ?? '')
              .join('')
          : (m.content ?? '')
        return !text.startsWith('__CART_ADDED__:')
      })
      .map((m: SanitizableMessage, index: number, arr: SanitizableMessage[]) => {
        const isLast = index === arr.length - 1
        const cartCount = session.cart
          ? session.cart.reduce(
              (n: number, c: import('@kapruka/types').CartItem) => n + (c.quantity || 0),
              0,
            )
          : 0
        const cartContext =
          isLast && m.role === 'user'
            ? `\n\n[System Note: The current cart contains ${cartCount} item(s).]`
            : ''

        // Strip __cart__: prefix from text parts so the AI sees clean text.
        const parts = (
          Array.isArray(m.parts) ? m.parts : [{ type: 'text', text: m.content || '' }]
        ).map((p: MessagePart) => {
          if (p.type === 'text' && typeof p.text === 'string') {
            let text = p.text.startsWith(CART_PREFIX) ? p.text.slice(CART_PREFIX.length) : p.text
            if (isLast && m.role === 'user') {
              text += cartContext
            }
            return { ...p, text }
          }
          return p
        })

        return {
          id: m.id,
          role: m.role,
          content: (m.content || '').replace(CART_PREFIX, '') + cartContext,
          parts,
          ...(m.toolInvocations ? { toolInvocations: m.toolInvocations } : {}),
        }
      })

    // 5. Delegate to orchestrator
    return await handleTurn({
      session,
      messages,
      lastUserText,
      standardMessages,
      requestId,
      turnStartMs,
      registry,
      isCartNotification,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    const stack = error instanceof Error ? error.stack : ''
    console.error('Chat error:', message, stack)
    // 500 status triggers useChat's onError callback on the client,
    // which injects a friendly error bubble into the chat.
    return new Response('Internal server error', { status: 500 })
  }
}
