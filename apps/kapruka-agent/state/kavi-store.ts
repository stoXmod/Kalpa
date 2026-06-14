import { create } from 'zustand'
import { catalog, search, type Product } from '@/data/catalog'
import type { Lang } from '@/data/i18n'
import {
  SessionSchema,
  createEmptySession,
  type ShoppingSession,
  type CheckoutPhase,
  type CartItem as APICartItem,
  type RecipientDetails,
  type DeliveryInfo,
  type SenderDetails,
} from '@kapruka/types'

export type Phase = CheckoutPhase

export type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'products'; productIds: string[] }
  | { kind: 'compare'; productIds: [string, string] }
  | {
      kind: 'delivery'
      status: 'ok' | 'unavailable'
      city: string
      date: string
      fee?: number
      perishable?: boolean
      nextAvailable?: string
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
      label?: string
      budget?: number
    }
  | { kind: 'icing'; productId: string; productName: string }

export type Message = {
  id: string
  role: 'user' | 'agent'
  ts: number
  parts: MessagePart[]
}

// Internal CartItem type for store
export type CartItem = {
  productId: string
  qty: number
  icingText?: string
  icingSkipped?: boolean
  deliveryChecked?: boolean
}

type Store = {
  language: Lang
  setLanguage: (l: Lang) => void

  // Session State (from @kapruka/types)
  phase: CheckoutPhase
  setPhase: (p: CheckoutPhase) => void
  recipient: RecipientDetails | null
  setRecipient: (r: RecipientDetails | null) => void
  delivery: DeliveryInfo | null
  setDelivery: (d: DeliveryInfo | null) => void
  sender: SenderDetails | null
  setSender: (s: SenderDetails | null) => void
  giftMessage: string | null
  setGiftMessage: (m: string | null) => void

  messages: Message[]
  thinking: { text: string } | null
  setThinking: (t: { text: string } | null) => void
  pushMessage: (m: Omit<Message, 'id' | 'ts'>) => void

  cart: CartItem[]
  cartOpen: boolean
  setCartOpen: (b: boolean) => void
  addToCart: (productId: string) => void
  setQty: (productId: string, qty: number) => void
  removeFromCart: (productId: string) => void
  setIcing: (productId: string, text?: string, skipped?: boolean) => void

  restored: boolean
  setRestored: (b: boolean) => void
  reset: () => void
}

const STORAGE_KEY = 'kavi.session.v1'

type Persisted = {
  language: Lang
  phase: CheckoutPhase
  messages: Message[]
  cart: CartItem[]
  recipient: RecipientDetails | null
  delivery: DeliveryInfo | null
  sender: SenderDetails | null
  giftMessage: string | null
}

function load(): Persisted | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    // Validate with SessionSchema if possible or simple check
    return parsed as Persisted
  } catch {
    return null
  }
}

function save(s: Persisted) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch {}
}

const initial = typeof window !== 'undefined' ? load() : null

export const useKavi = create<Store>((set, get) => ({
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

  recipient: initial?.recipient ?? null,
  setRecipient: (r) => {
    set({ recipient: r })
    persist(get)
  },

  delivery: initial?.delivery ?? null,
  setDelivery: (d) => {
    set({ delivery: d })
    persist(get)
  },

  sender: initial?.sender ?? null,
  setSender: (s) => {
    set({ sender: s })
    persist(get)
  },

  giftMessage: initial?.giftMessage ?? null,
  setGiftMessage: (m) => {
    set({ giftMessage: m })
    persist(get)
  },

  messages: initial?.messages ?? [],
  thinking: null,
  setThinking: (t) => set({ thinking: t }),
  pushMessage: (m) => {
    const msg: Message = {
      ...m,
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ts: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
    persist(get)
  },

  cart: initial?.cart ?? [],
  cartOpen: false,
  setCartOpen: (b) => set({ cartOpen: b }),
  addToCart: (productId) => {
    set((s) => {
      const existing = s.cart.find((c) => c.productId === productId)
      const cart = existing
        ? s.cart.map((c) => (c.productId === productId ? { ...c, qty: c.qty + 1 } : c))
        : [...s.cart, { productId, qty: 1 }]
      return { cart, phase: s.phase === 'browsing' ? 'cart' : s.phase }
    })
    persist(get)
  },
  setQty: (productId, qty) => {
    set((s) => ({
      cart:
        qty <= 0
          ? s.cart.filter((c) => c.productId !== productId)
          : s.cart.map((c) => (c.productId === productId ? { ...c, qty } : c)),
    }))
    persist(get)
  },
  removeFromCart: (productId) => {
    set((s) => ({ cart: s.cart.filter((c) => c.productId !== productId) }))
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

  restored: !!initial && (initial.messages?.length ?? 0) > 0,
  setRestored: (b) => set({ restored: b }),

  reset: () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY)
    }
    set({
      messages: [],
      cart: [],
      phase: 'browsing',
      cartOpen: false,
      thinking: null,
      restored: false,
      recipient: null,
      delivery: null,
      sender: null,
      giftMessage: null,
    })
  },
}))

function persist(get: () => Store) {
  const { language, phase, messages, cart, recipient, delivery, sender, giftMessage } = get()
  save({ language, phase, messages, cart, recipient, delivery, sender, giftMessage })
}

export function cartProducts(): { item: CartItem; product: Product }[] {
  const items = useKavi.getState().cart
  return items
    .map((item) => {
      const product = catalog.find((p) => p.id === item.productId)
      return product ? { item, product } : null
    })
    .filter((x): x is { item: CartItem; product: Product } => !!x)
}

export function cartTotal(): number {
  return cartProducts().reduce((sum, { item, product }) => sum + item.qty * product.price.amount, 0)
}

export { search }
