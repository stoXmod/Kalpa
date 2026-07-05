import { create } from 'zustand'
import { search, registerProducts, type Product, byId, priceAmount } from '@/data/catalog'
import type { Lang } from '@/data/i18n'
import { randomUUID } from '@/lib/uuid'

export type Phase = 'browsing' | 'cart' | 'delivery' | 'sender' | 'gift' | 'confirm' | 'ordered'

export type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'products'; productIds: string[] }
  | { kind: 'compare'; productIds: string[] }
  | {
      kind: 'delivery'
      status: 'ok' | 'error'
      city: string
      date: string
      fee: number
      reason?: string
    }
  | {
      kind: 'order'
      ref: string
      total: number
      items: number
      deliveryFee: number
      expiresAt: number
    }
  | { kind: 'tracker'; ref: string; step: number }
  | { kind: 'categories' }
  | { kind: 'cities' }
  | {
      kind: 'bundle'
      productIds: string[]
      itemsTotal: number
      deliveryFee: number
      total: number
      label: string
      budget?: number
    }
  | { kind: 'icing'; productId: string; productName: string }

export type Message = {
  id: string
  role: 'user' | 'agent'
  ts: number
  parts: MessagePart[]
}

export type CartItem = {
  productId: string
  qty: number
  icingText?: string
  icingSkipped?: boolean
  deliveryChecked?: boolean
}

export type RecipientDetails = {
  name: string
  phone: string
}

export type DeliveryInfo = {
  address: string
  city: string
  date: string
  location_type?: 'house' | 'apartment' | 'office' | 'other'
  instructions?: string
  rate_lkr?: number
}

export type SenderDetails = {
  name: string
  anonymous: boolean
  email?: string | null
}

/**
 * The last real 'kapruka_create_order' result, persisted once at the moment
 * the order tool actually succeeds — the single source of truth for both
 * the in-chat PayNowButton card AND the CartDrawer footer. Neither should
 * ever re-derive the total or guess a payment link independently; both must
 * read from here so they can never drift apart or show a fallback link.
 */
export type LastOrder = {
  ref: string
  total: number
  deliveryFee: number
  items: number
  expiresAt: number
  paymentUrl?: string
}

type Store = {
  language: Lang
  setLanguage: (l: Lang) => void

  phase: Phase
  setPhase: (p: Phase) => void

  cart: CartItem[]
  cartOpen: boolean
  setCartOpen: (b: boolean) => void
  addToCart: (productId: string, qty?: number) => void
  setQty: (productId: string, qty: number) => void
  removeFromCart: (productId: string) => void
  clearCart: () => void
  clearCartAfterOrder: () => void
  setIcing: (productId: string, text?: string, skipped?: boolean) => void

  recipient: RecipientDetails | null
  setRecipient: (r: RecipientDetails | null) => void
  delivery: DeliveryInfo | null
  setDelivery: (d: DeliveryInfo | null) => void
  sender: SenderDetails | null
  setSender: (s: SenderDetails | null) => void
  giftMessage: string | null
  setGiftMessage: (m: string | null) => void

  specialNote: string | null
  setSpecialNote: (m: string | null) => void

  lastSearchResults: Product[]
  setLastSearchResults: (r: Product[]) => void

  /** Client-generated UUID for Sigil conversation grouping across turns. */
  conversationId: string

  restored: boolean
  setRestored: (b: boolean) => void
  reset: () => void

  lastOrder: LastOrder | null
  setLastOrder: (o: LastOrder | null) => void
}

const STORAGE_KEY = 'kalpa.session.v1'

type Persisted = {
  language: Lang
  phase: Phase
  cart: CartItem[]
  recipient: RecipientDetails | null
  delivery: DeliveryInfo | null
  sender: SenderDetails | null
  giftMessage: string | null
  specialNote: string | null
  lastSearchResults: Product[]
  conversationId?: string
  lastOrder?: LastOrder | null
}

function load(): Persisted | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Persisted
  } catch {
    return null
  }
}

function save(s: Persisted) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch {}
}

const initial = typeof window !== 'undefined' ? load() : null
if (initial?.lastSearchResults) {
  registerProducts(initial.lastSearchResults)
}

export const useKalpa = create<Store>((set, get) => ({
  language: initial?.language ?? 'en',
  setLanguage: (l) => {
    set({ language: l })
    persist(get)
  },

  phase: initial?.phase ?? 'browsing',
  setPhase: (p) => {
    set({ phase: p })
    persist(get)
  },

  cart: initial?.cart ?? [],
  cartOpen: false,
  setCartOpen: (b) => set({ cartOpen: b }),
  addToCart: (productId: string, qty: number = 1) => {
    set((s) => {
      const existing = s.cart.find((c) => c.productId === productId)
      const cart = existing
        ? s.cart.map((c) => (c.productId === productId ? { ...c, qty: c.qty + qty } : c))
        : [...s.cart, { productId, qty }]
      return { cart, phase: s.phase === 'browsing' ? 'cart' : s.phase }
    })
    persist(get)
  },
  setQty: (productId, qty) => {
    set((s) => {
      const cart =
        qty <= 0
          ? s.cart.filter((c) => c.productId !== productId)
          : s.cart.map((c) => (c.productId === productId ? { ...c, qty } : c))
      return { cart, phase: cart.length === 0 && s.phase !== 'browsing' ? 'browsing' : s.phase }
    })
    persist(get)
  },
  removeFromCart: (productId) => {
    set((s) => {
      const cart = s.cart.filter((c) => c.productId !== productId)
      return { cart, phase: cart.length === 0 && s.phase !== 'browsing' ? 'browsing' : s.phase }
    })
    persist(get)
  },
  clearCart: () => {
    set((s) => ({
      cart: [],
      phase: s.phase !== 'browsing' ? 'browsing' : s.phase,
      lastOrder: null,
    }))
    persist(get)
  },
  clearCartAfterOrder: () => {
    // Full revert to true initial state once a payment link/order is
    // created: cart, phase, recipient, delivery, sender, gift message,
    // special note, AND lastOrder (total + payment link) all go back to
    // fresh defaults. The order itself is NOT lost — the in-chat
    // PayNowButton card reads straight from the tool result embedded in
    // that message, completely independent of this store, so it keeps
    // showing the real total and payment link regardless of this reset.
    // Only the CartDrawer/FloatingCartPill (which read from this store)
    // go back to looking like a brand new, empty session.
    set({
      cart: [],
      phase: 'browsing',
      recipient: null,
      delivery: null,
      sender: null,
      giftMessage: null,
      specialNote: null,
      lastOrder: null,
    })
    persist(get)
  },
  setIcing: (productId, text, skipped) => {
    set((s) => ({
      cart: s.cart.map((c) =>
        c.productId === productId ? { ...c, icingText: text, icingSkipped: skipped } : c,
      ),
    }))
    persist(get)
  },

  recipient: initial?.recipient ?? null,
  setRecipient: (recipient) => {
    set({ recipient })
    persist(get)
  },
  delivery: initial?.delivery ?? null,
  setDelivery: (delivery) => {
    set({ delivery })
    persist(get)
  },
  sender: initial?.sender ?? null,
  setSender: (sender) => {
    set({ sender })
    persist(get)
  },
  giftMessage: initial?.giftMessage ?? null,
  setGiftMessage: (giftMessage) => {
    set({ giftMessage })
    persist(get)
  },

  specialNote: initial?.specialNote ?? null,
  setSpecialNote: (specialNote) => {
    set({ specialNote })
    persist(get)
  },

  lastSearchResults: initial?.lastSearchResults ?? [],
  setLastSearchResults: (results) => {
    set({ lastSearchResults: results })
    persist(get)
  },

  conversationId: initial?.conversationId || randomUUID(),

  restored: !!initial && ((initial.cart?.length ?? 0) > 0 || initial.phase !== 'browsing'),
  setRestored: (b) => set({ restored: b }),

  lastOrder: initial?.lastOrder ?? null,
  setLastOrder: (lastOrder) => {
    set({ lastOrder })
    persist(get)
  },

  reset: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY)
    }
    set({
      cart: [],
      phase: 'browsing',
      cartOpen: false,
      restored: false,
      recipient: null,
      delivery: null,
      sender: null,
      giftMessage: null,
      specialNote: null,
      lastSearchResults: [],
      conversationId: randomUUID(),
      lastOrder: null,
    })
  },
}))

function persist(get: () => Store) {
  const {
    language,
    phase,
    cart,
    recipient,
    delivery,
    sender,
    giftMessage,
    specialNote,
    lastSearchResults,
    lastOrder,
  } = get()
  const { conversationId } = get()
  save({
    language,
    phase,
    cart,
    recipient,
    delivery,
    sender,
    giftMessage,
    specialNote,
    lastSearchResults,
    conversationId,
    lastOrder,
  })
}

export function cartProducts(): { item: CartItem; product: Product }[] {
  const items = useKalpa.getState().cart
  return items
    .map((item) => {
      const product = byId(item.productId)
      return product ? { item, product } : null
    })
    .filter((x): x is { item: CartItem; product: Product } => !!x)
}

export function cartTotal(): number {
  return cartProducts().reduce((sum, { item, product }) => sum + item.qty * priceAmount(product), 0)
}

/**
 * Items total + delivery fee, used anywhere a real, order-inclusive total
 * needs to be shown (CartDrawer footer, etc.) without a confirmed order yet.
 * Once a real order exists, prefer `store.lastOrder.total` instead — it's
 * the authoritative number from the actual 'kapruka_create_order' result.
 */
export function cartTotalWithDelivery(): number {
  const delivery = useKalpa.getState().delivery
  return cartTotal() + (delivery?.rate_lkr ?? 0)
}

export { search }
