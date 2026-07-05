/**
 * Security utilities for Kalpa AI Shopping Agent.
 */

import type { ShoppingSession } from '@kapruka/types'

// Pure functions live in core.ts so tests can import them without hitting the
// package-level mock that route.test.ts installs on '@kapruka/security'.
export { sanitiseForPrompt, sanitizeMessagesForApi, isLikelyOffTopic, hasSinhala } from './core'
export type { SanitizableMessage, MessagePart } from './core'

export function sanitizeSessionForApi(session: any): Partial<ShoppingSession> {
  if (!session) return {}

  return {
    ...session,
    last_search_results: (session.last_search_results || []).slice(0, 3).map((p: any) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      in_stock: p.in_stock,
      image_url: null,
    })),
    cart: (session.cart || []).map((item: any) => ({
      ...item,
      product: {
        id: item.product?.id,
        name: item.product?.name,
        summary: item.product?.summary,
        price: item.product?.price,
        in_stock: item.product?.in_stock,
        stock_level: item.product?.stock_level,
        category: item.product?.category,
        image_url: null,
      },
      icing_text: item.icing_text?.slice(0, 100) || null,
    })),
    gift_message: session.gift_message?.slice(0, 300) || null,
    // `recipient.name` and `sender.name` are REQUIRED by SessionSchema
    // whenever those objects are non-null (phone/email are optional on
    // them). If the client-side store ever ends up with a partial object
    // that's missing `name` — e.g. update_session merged in a phone-only
    // recipient before a name was ever collected — sending `{ name:
    // undefined, phone: '...' }` would have `undefined` silently dropped by
    // JSON.stringify, reaching the server as `{ phone: '...' }` with no
    // `name` key at all and failing Zod validation with a 400 (observed:
    // "recipient.name Required"). Checking `.name` truthiness FIRST and
    // falling back to `null` for the whole object guarantees we never send
    // a request that can't pass schema validation, regardless of how the
    // client got into that partial state.
    recipient: session.recipient?.name
      ? {
          name: session.recipient.name.slice(0, 80),
          phone: session.recipient.phone?.slice(0, 20),
        }
      : null,
    delivery: session.delivery
      ? {
          address: session.delivery.address?.slice(0, 200),
          city: session.delivery.city?.slice(0, 80),
          date: session.delivery.date,
          location_type: session.delivery.location_type,
          instructions: session.delivery.instructions?.slice(0, 200),
        }
      : null,
    sender: session.sender?.name
      ? {
          name: session.sender.name.slice(0, 80),
          anonymous: !!session.sender.anonymous,
          email: session.sender.email?.slice(0, 100) || null,
        }
      : null,
  }
}

const rateLimitMap = new Map<string, { count: number; reset: number }>()

export function checkRateLimit(ip: string, limit = 20, windowMs = 60000): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(ip)

  if (!entry || now > entry.reset) {
    rateLimitMap.set(ip, { count: 1, reset: now + windowMs })
    return true
  }

  if (entry.count >= limit) return false
  entry.count++
  return true
}

const DEFLECTIONS = [
  "I'm here to help you find the perfect gifts on Kapruka. I can't help with that, but I can find you a beautiful cake or some fresh flowers!",
  "I'm Kalpa, your Kapruka shopping guide. I'm afraid I only know about cakes, flowers, and gifts. Would you like to see our latest hampers?",
  "That sounds interesting, but my roots are firmly planted in Kapruka's wishing tree. I'm here to help you shop — what can I find for you today?",
  "I'm specialized in helping you shop on Kapruka. I don't have information on that topic, but I can help you track an order or find a birthday gift!",
]

export function getDeflectionMessage(): string {
  return DEFLECTIONS[Math.floor(Math.random() * DEFLECTIONS.length)]
}
