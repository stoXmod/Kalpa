import {
  type ShoppingSession,
  type CartItem,
  SessionSchema,
  createEmptySession,
} from '@kapruka/types'
import { sanitiseForPrompt } from '@kapruka/security'

// ── Session Utilities ─────────────────────────────────────────────────────────

export const cartTotal = (cart: CartItem[]): number =>
  cart.reduce((sum, item) => sum + item.product.price.amount * item.quantity, 0)

export const cartSummaryForPrompt = (session: ShoppingSession): string => {
  if (session.cart.length === 0) return 'Cart is empty.'

  const lines = session.cart.map((item) => {
    const name = sanitiseForPrompt(item.product.name)
    const price = `LKR ${item.product.price.amount.toLocaleString()}`
    const icing = item.icing_text
      ? ` | <icing_text>${sanitiseForPrompt(item.icing_text)}</icing_text>`
      : ''
    const delivery = item.delivery_confirmed ? ' ✓ delivery confirmed' : ' ⚠ delivery not checked'
    return `- ${name} × ${item.quantity} @ ${price}${icing}${delivery}`
  })

  const total = `LKR ${cartTotal(session.cart).toLocaleString()}`
  return lines.join('\n') + `\nSubtotal: ${total}`
}

export const buildOrderPayload = (session: ShoppingSession) => {
  if (!session.recipient) throw new Error('Missing recipient details')
  if (!session.delivery) throw new Error('Missing delivery details')
  if (!session.delivery.address) throw new Error('Missing delivery address')
  if (!session.sender) throw new Error('Missing sender details')
  if (session.cart.length === 0) throw new Error('Cart is empty')

  for (const item of session.cart) {
    if (!item.delivery_confirmed) {
      throw new Error(`Delivery not confirmed for: ${item.product.name}`)
    }
    if (!item.product.id || item.product.id.length < 3) {
      throw new Error(`Invalid product_id in cart: ${item.product.id}`)
    }
  }

  return {
    cart: session.cart.map((item) => ({
      product_id: item.product.id,
      quantity: item.quantity,
      ...(item.icing_text ? { icing_text: item.icing_text } : {}),
    })),
    recipient: {
      name: session.recipient.name,
      phone: session.recipient.phone,
    },
    delivery: {
      address: session.delivery.address,
      city: session.delivery.city,
      date: session.delivery.date,
      location_type: session.delivery.location_type ?? 'house',
      ...(session.delivery.instructions ? { instructions: session.delivery.instructions } : {}),
    },
    sender: {
      name: session.sender.name,
      anonymous: session.sender.anonymous,
    },
    ...(session.gift_message ? { gift_message: session.gift_message } : {}),
    currency: 'LKR',
    response_format: 'json',
  }
}

export const stripImagesFromSession = (session: ShoppingSession): ShoppingSession => ({
  ...session,
  last_search_results: session.last_search_results.map((p) => ({
    ...p,
    image_url: null,
  })),
})

// ── Session Storage (Client-side) ───────────────────────────────────────────

const STORAGE_KEYS = {
  session: 'kavi-session',
  messages: 'kavi-messages',
} as const

const isClient = typeof window !== 'undefined'

export const saveSession = (session: ShoppingSession): void => {
  if (!isClient) return
  try {
    sessionStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session))
  } catch {}
}

export const loadSession = (): ShoppingSession => {
  if (!isClient) return createEmptySession()
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.session)
    if (!raw) return createEmptySession()
    const parsed = JSON.parse(raw)
    const result = SessionSchema.safeParse(parsed)
    if (result.success) return result.data as ShoppingSession
    return createEmptySession()
  } catch {
    return createEmptySession()
  }
}

export const saveMessages = (messages: any[]): void => {
  if (!isClient) return
  try {
    sessionStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages))
  } catch {}
}

export const loadMessages = <T>(fallback: T[]): T[] => {
  if (!isClient) return fallback
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.messages)
    return raw ? (JSON.parse(raw) as T[]) : fallback
  } catch {
    return fallback
  }
}

export const clearSession = (): void => {
  if (!isClient) return
  try {
    sessionStorage.removeItem(STORAGE_KEYS.session)
    sessionStorage.removeItem(STORAGE_KEYS.messages)
  } catch {}
}
