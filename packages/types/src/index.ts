import { z } from 'zod'

// ── MCP Response Shapes ──────────────────────────────────────────────────────

export interface KaprukaPrice {
  amount: number
  currency: string
}

export interface KaprukaCategory {
  id?: string
  name: string
  slug?: string
  path?: string
  url?: string
  children?: KaprukaCategory[]
}

export interface KaprukaSearchResult {
  id: string
  name: string
  summary: string | null
  price: KaprukaPrice
  compare_at_price: KaprukaPrice | null
  in_stock: boolean
  stock_level: 'in_stock' | 'low' | 'out_of_stock' | string
  image_url: string | null // Single string in search
  category: KaprukaCategory
  rating: number | null
  ships_internationally: boolean
  url: string
}

export interface KaprukaSearchResponse {
  results: KaprukaSearchResult[]
  total_results: number
  next_cursor: string | null
  applied_filters: Record<string, any>
}

export interface KaprukaProductAttribute {
  type: string
  subtype?: string
  weight?: string
  vendor?: string
  [key: string]: any
}

export interface KaprukaVariant {
  id: string
  name: string
  sku: string
  price: KaprukaPrice
  in_stock: boolean
  stock_level: string
  attributes: Record<string, any>
}

export interface KaprukaProduct {
  id: string
  name: string
  description: string
  description_format: 'html' | 'plain' | string
  summary: string | null
  price: KaprukaPrice
  compare_at_price: KaprukaPrice | null
  in_stock: boolean
  stock_level: string
  category: KaprukaCategory
  variants: KaprukaVariant[]
  images: string[] // Array of strings in product detail
  attributes: KaprukaProductAttribute
  shipping: {
    ships_from: string
    ships_internationally: boolean
    restricted_countries: string[]
  }
  rating: number | null
  url: string
}

export interface KaprukaCategoriesResponse {
  categories: KaprukaCategory[]
}

export interface KaprukaCity {
  name: string
  aliases: string[]
}

export interface KaprukaDeliveryCitiesResponse {
  cities: KaprukaCity[]
  total_matched: number
  showing: number
}

export interface KaprukaDeliveryCheckResponse {
  city: string
  now: string
  checked_date: string
  available: boolean
  rate: number
  currency: string
  reason: string | null
  next_available_date: string | null
  perishable_warning: string | null
}

export interface KaprukaCreateOrderResponse {
  checkout_url: string
  order_ref: string
  summary: {
    items_total: number
    delivery_fee: number
    addons_total: number
    grand_total: number
    currency: string
  }
  expires_at: string
}

export interface KaprukaTrackOrderResponse {
  order_number: string
  pnref: string
  status: string
  status_display: string
  order_date: string
  delivery_date: string
  shipped_date: string | null
  amount: string
  payment_method: string
  comments: string | null
  recipient: {
    name: string
    phone: string
    address: string
    city: string
  }
  greeting_message: string | null
  special_instructions: string | null
  progress: Array<{
    step: string
    timestamp: string
  }>
  live_tracking_available: boolean
  has_delivery_video: boolean
  has_delivery_photo: boolean
  items: Array<{
    product_id: string
    name: string
    quantity: number
    selling_price: number
  }>
}

// ── Session & Application State ──────────────────────────────────────────────

export type CheckoutPhase =
  | 'browsing'
  | 'cart'
  | 'delivery'
  | 'recipient'
  | 'sender'
  | 'gift'
  | 'confirm'
  | 'ordered'

export interface CartItem {
  product: KaprukaSearchResult
  quantity: number
  icing_text?: string
  delivery_confirmed: boolean
}

export interface RecipientDetails {
  name: string
  phone: string
}

export interface DeliveryInfo {
  address: string
  city: string
  date: string
  location_type: 'house' | 'apartment' | 'office' | 'other'
  instructions?: string
  rate_lkr?: number
}

export interface SenderDetails {
  name: string
  anonymous: boolean
  // No phone field per TRD
}

export interface ShoppingSession {
  phase: CheckoutPhase
  cart: CartItem[]
  recipient: RecipientDetails | null
  delivery: DeliveryInfo | null
  sender: SenderDetails | null
  gift_message: string | null
  last_search_results: KaprukaSearchResult[]
}

// ── Zod Schemas ─────────────────────────────────────────────────────────────

export const PriceSchema = z.object({
  amount: z.number(),
  currency: z.string(),
})

export const CategorySchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  slug: z.string().optional(),
  path: z.string().optional(),
  url: z.string().url().optional(),
})

export const SearchResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string().nullable(),
  price: PriceSchema,
  compare_at_price: PriceSchema.nullable(),
  in_stock: z.boolean(),
  stock_level: z.string(),
  image_url: z.string().nullable(),
  category: CategorySchema,
  rating: z.number().nullable(),
  ships_internationally: z.boolean(),
  url: z.string().url(),
})

export const CartItemSchema = z.object({
  product: SearchResultSchema,
  quantity: z.number().min(1).max(99),
  icing_text: z.string().max(120).optional(),
  delivery_confirmed: z.boolean(),
})

export const RecipientSchema = z.object({
  name: z.string().min(1).max(80),
  phone: z.string().min(1),
})

export const DeliverySchema = z.object({
  address: z.string().min(3),
  city: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  location_type: z.enum(['house', 'apartment', 'office', 'other']),
  instructions: z.string().max(250).optional(),
  rate_lkr: z.number().optional(),
})

export const SenderSchema = z.object({
  name: z.string().min(1).max(80),
  anonymous: z.boolean(),
})

export const SessionSchema = z.object({
  phase: z.enum([
    'browsing',
    'cart',
    'delivery',
    'recipient',
    'sender',
    'gift',
    'confirm',
    'ordered',
  ]),
  cart: z.array(CartItemSchema),
  recipient: RecipientSchema.nullable(),
  delivery: DeliverySchema.nullable(),
  sender: SenderSchema.nullable(),
  gift_message: z.string().max(300).nullable(),
  last_search_results: z.array(SearchResultSchema).max(10),
})

// SECURITY: Use enum to block 'system' role injection
export const MessageRoleSchema = z.enum(['user', 'assistant'])

export const MessagePartSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({
    type: z.literal('tool-call'),
    toolCallId: z.string(),
    toolName: z.string(),
    args: z.any(),
  }),
  z.object({
    type: z.literal('tool-result'),
    toolCallId: z.string(),
    toolName: z.string(),
    result: z.any(),
  }),
])

export const MessageSchema = z.object({
  id: z.string(),
  role: MessageRoleSchema,
  content: z.string().optional(),
  parts: z.array(z.any()).optional(), // parts can be complex in AI SDK
})

export const MessagesSchema = z.array(z.any())

// ── Factory ──────────────────────────────────────────────────────────────────

export const createEmptySession = (): ShoppingSession => ({
  phase: 'browsing',
  cart: [],
  recipient: null,
  delivery: null,
  sender: null,
  gift_message: null,
  last_search_results: [],
})
