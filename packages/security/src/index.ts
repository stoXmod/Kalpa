/**
 * Security utilities for Kalpa AI Shopping Agent.
 */

import type { ShoppingSession } from '@kapruka/types'

// Pure functions live in core.ts so tests can import them without hitting the
// package-level mock that route.test.ts installs on '@kapruka/security'.
export { sanitiseForPrompt, sanitizeMessagesForApi, isLikelyOffTopic, hasSinhala } from './core'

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
      // CartItemSchema.product is a SearchResult — summary/stock_level/category are
      // required, not just cosmetic fields, so they must survive sanitization.
      product: {
        id: item.product?.id,
        name: item.product?.name,
        summary: item.product?.summary || '',
        price: item.product?.price,
        in_stock: item.product?.in_stock,
        stock_level: item.product?.stock_level || 'medium',
        category: item.product?.category || { id: '', name: '', slug: '' },
        image_url: null,
      },
      icing_text: item.icing_text?.slice(0, 100) || null,
    })),
    gift_message: session.gift_message?.slice(0, 300) || null,
    recipient: session.recipient
      ? {
          name: session.recipient.name?.slice(0, 80),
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
    sender: session.sender
      ? {
          name: session.sender.name?.slice(0, 80),
          anonymous: !!session.sender.anonymous,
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
  "I'm Kavi, your Kapruka shopping guide. I'm afraid I only know about cakes, flowers, and gifts. Would you like to see our latest hampers?",
  "That sounds interesting, but my roots are firmly planted in Kapruka's wishing tree. I'm here to help you shop — what can I find for you today?",
  "I'm specialized in helping you shop on Kapruka. I don't have information on that topic, but I can help you track an order or find a birthday gift!",
]

export function getDeflectionMessage(): string {
  return DEFLECTIONS[Math.floor(Math.random() * DEFLECTIONS.length)]
}
