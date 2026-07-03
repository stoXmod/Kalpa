import type {
  ShoppingSession,
  CartItem,
  KaprukaSearchResult,
  RecipientDetails,
  DeliveryInfo,
  SenderDetails,
} from '@kapruka/types'
import { sanitiseForPrompt } from '@kapruka/security'

// ── Cart total ────────────────────────────────────────────────────────────────
export const cartTotal = (cart: CartItem[]): number =>
  cart.reduce((sum, item) => sum + item.product.price.amount * item.quantity, 0)

// ── Strip image_url before sending session to server ─────────────────────────
// Keeps server-bound payload lean; image_url only needed in UI layer.
export const stripImagesFromSession = (
  session: ShoppingSession | undefined | null,
): ShoppingSession | undefined | null => {
  if (!session) return session
  return {
    ...session,
    last_search_results: (session.last_search_results || []).map(
      (p: KaprukaSearchResult) =>
        ({
          ...p,
          image_url: null,
        }) as KaprukaSearchResult,
    ),
    cart: (session.cart || []).map((item: CartItem) => ({
      ...item,
      product: {
        ...item.product,
        images: [],
      },
    })),
  }
}

/**
 * Validates the session state and builds the payload for kapruka_create_order.
 * This acts as a client-side pre-flight check.
 *
 * Guards:
 * 1. Cart not empty
 * 2. Delivery confirmed (delivery_confirmed: true on all items)
 * 3. All required fields present (recipient, delivery, sender)
 * 4. Delivery address present
 */
export function buildOrderPayload(session: ShoppingSession) {
  const { cart, recipient, delivery, sender } = session

  if (!cart || cart.length === 0) {
    throw new Error('Cart is empty.')
  }

  const unconfirmed = cart.filter((item) => !item.delivery_confirmed)
  if (unconfirmed.length > 0) {
    throw new Error('Delivery not checked for all items.')
  }

  if (!recipient || !recipient.name || !recipient.phone) {
    throw new Error('Recipient details are incomplete.')
  }

  if (!delivery || !delivery.address || !delivery.city || !delivery.date) {
    throw new Error('Delivery information is incomplete.')
  }

  if (!sender || !sender.name) {
    throw new Error('Sender details are incomplete.')
  }

  return {
    cart: cart.map((item) => ({
      product_id: item.product.id,
      quantity: item.quantity,
      icing_text: item.icing_text || null,
    })),
    recipient: {
      name: recipient.name,
      phone: recipient.phone,
    },
    delivery: {
      address: delivery.address,
      city: delivery.city,
      date: delivery.date,
      location_type: delivery.location_type || 'house',
      instructions: delivery.instructions || null,
    },
    sender: {
      name: sender.name,
      anonymous: sender.anonymous ?? false,
      // email intentionally excluded — kapruka_create_order Sender schema has
      // no email field (additionalProperties: false); passing it causes rejection.
      // Kapruka uses the API account email by default.
    },
    gift_message: session.gift_message || null,
    special_instructions: session.special_note || null,
  }
}

/**
 * Returns a human-readable summary of the cart for the system prompt.
 */
export function cartSummaryForPrompt(cart: CartItem[]): string {
  if (!cart || cart.length === 0) return 'Empty'

  return cart
    .map((item) => {
      const icing = item.icing_text
        ? ` (Icing: <icing_text>${sanitiseForPrompt(item.icing_text)}</icing_text>)`
        : ''
      const category = item.product.category?.name
        ? `\n  Category: ${sanitiseForPrompt(item.product.category.name)}`
        : ''
      const summary = item.product.summary
        ? `\n  Summary: ${sanitiseForPrompt(item.product.summary)}`
        : ''
      return `- ${item.product.name} (ID: ${item.product.id}) x ${item.quantity}${icing} [LKR ${item.product.price.amount * item.quantity}]${category}${summary}`
    })
    .join('\n')
}
