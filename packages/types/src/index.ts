import { z } from 'zod'

// --- Money & Catalog Types ---

export const MoneySchema = z.object({
  amount: z.number(),
  currency: z.string(),
})

export type Money = z.infer<typeof MoneySchema>

export type StockLevel = 'low' | 'medium' | 'high'

export const ProductVariantSchema = z.object({
  id: z.string(),
  name: z.string(),
  sku: z.string(),
  price: MoneySchema,
  in_stock: z.boolean(),
  stock_level: z.enum(['low', 'medium', 'high', '']),
  attributes: z.record(z.string().optional()),
})

export type ProductVariant = z.infer<typeof ProductVariantSchema>

export const ProductCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  path: z.string().optional(),
})

export const ProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  description_format: z.string().default('plain'),
  qa: z.string().optional(),
  summary: z.string(),
  price: MoneySchema,
  compare_at_price: MoneySchema.nullable(),
  in_stock: z.boolean(),
  stock_level: z.string(),
  category: ProductCategorySchema,
  variants: z.array(ProductVariantSchema),
  images: z.array(z.string()),
  attributes: z.object({
    type: z.string(),
    subtype: z.string(),
    weight: z.string(),
    vendor: z.string(),
  }),
  shipping: z.object({
    ships_from: z.string(),
    ships_internationally: z.boolean(),
    restricted_countries: z.array(z.string()),
  }),
  rating: z.number().nullable(),
  url: z.string(),
})

export type Product = z.infer<typeof ProductSchema>

export const SearchResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string(),
  price: MoneySchema,
  compare_at_price: MoneySchema.nullable().optional(),
  in_stock: z.boolean(),
  stock_level: z.string(),
  image_url: z.string().nullable().optional(),
  category: z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
  }),
  url: z.string().optional(),
})

export type SearchResult = z.infer<typeof SearchResultSchema>

// --- Session Types ---

export const CartItemSchema = z.object({
  product: SearchResultSchema,
  quantity: z.number().int().min(1).max(99),
  delivery_confirmed: z.boolean().default(false),
  icing_text: z.string().max(120).optional().nullable(),
})

export type CartItem = z.infer<typeof CartItemSchema>

export const RecipientDetailsSchema = z.object({
  name: z.string().min(1).max(80),
  // Phone is collected after name — allow partial recipient objects mid-flow.
  phone: z.string().min(7).max(30).optional().nullable(),
})

export type RecipientDetails = z.infer<typeof RecipientDetailsSchema>

export const DeliveryInfoSchema = z.object({
  address: z.string().min(3).max(250).optional().nullable(),
  city: z.string().min(1).max(100).optional().nullable(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional()
    .nullable(),
  location_type: z
    .enum(['house', 'apartment', 'office', 'other'])
    .default('house')
    .optional()
    .nullable(),
  instructions: z.string().max(250).optional().nullable(),
  rate_lkr: z.number().positive().optional().nullable(),
  perishable_warning: z.string().optional().nullable(),
  next_available_date: z.string().optional().nullable(),
})

export type DeliveryInfo = z.infer<typeof DeliveryInfoSchema>

export const SenderDetailsSchema = z.object({
  name: z.string().min(1).max(80),
  anonymous: z.boolean().default(false),
  email: z.string().email().optional().nullable(),
})

export type SenderDetails = z.infer<typeof SenderDetailsSchema>

export type CheckoutPhase =
  'browsing' | 'cart' | 'delivery' | 'sender' | 'gift' | 'confirm' | 'ordered' | 'error' | 'icing'

export const SessionSchema = z.object({
  language: z.enum(['en', 'si', 'ta']).default('en'),
  phase: z
    .enum(['browsing', 'cart', 'delivery', 'sender', 'gift', 'confirm', 'ordered', 'error'])
    .default('browsing'),
  cart: z.array(CartItemSchema).max(20).default([]),
  recipient: RecipientDetailsSchema.nullable().optional(),
  delivery: DeliveryInfoSchema.nullable().optional(),
  sender: SenderDetailsSchema.nullable().optional(),
  gift_message: z.string().max(300).nullable().optional(),
  special_note: z.string().max(300).nullable().optional(),
  last_search_results: z.array(z.any()).max(5).default([]),
  order_number: z.string().max(50).optional().nullable(),
  last_order_attempt_at: z.number().optional().nullable(),
  /** Client-generated UUID for Sigil conversation grouping across turns. */
  conversation_id: z.string().uuid().optional().nullable(),
  icing_text: z.string().max(120).optional().nullable(),
})

export type ShoppingSession = z.infer<typeof SessionSchema>

// --- Message Types ---

export const MessageRoleSchema = z.enum(['user', 'assistant', 'system'])

const MessagePartSchema = z.object({
  type: z.literal('text'),
  text: z.string().max(2000),
})

export const MessageSchema = z
  .object({
    role: MessageRoleSchema,
    id: z.string().optional(),
    parts: z.array(MessagePartSchema).max(10).optional(),
    content: z.string().max(2000).optional(),
  })
  .passthrough()

export type Message = z.infer<typeof MessageSchema>
export const MessagesSchema = z.array(MessageSchema).max(50)

// --- MCP Tool Response Interfaces ---

export const KaprukaSearchResultSchema = SearchResultSchema

export type KaprukaSearchResult = z.infer<typeof KaprukaSearchResultSchema>

export const KaprukaSearchResponseSchema = z.object({
  results: z.array(KaprukaSearchResultSchema),
  next_cursor: z.string().nullable(),
  applied_filters: z.object({
    q: z.string(),
    limit: z.number(),
    in_stock_only: z.boolean(),
  }),
})

export type KaprukaSearchResponse = z.infer<typeof KaprukaSearchResponseSchema>

export const KaprukaDeliveryCheckResponseSchema = z.object({
  city: z.string(),
  now: z.string(),
  checked_date: z.string(),
  available: z.boolean(),
  rate: z.number(),
  currency: z.literal('LKR'),
  reason: z.string().nullable(),
  next_available_date: z.string().nullable(),
  perishable_warning: z.string().nullable(),
})

export type KaprukaDeliveryCheckResponse = z.infer<typeof KaprukaDeliveryCheckResponseSchema>

export const KaprukaCreateOrderResponseSchema = z.object({
  checkout_url: z.string().url(),
  order_ref: z.string(),
  summary: z.object({
    items_total: z.number(),
    delivery_fee: z.number(),
    addons_total: z.number(),
    grand_total: z.number(),
    currency: z.string(),
  }),
  expires_at: z.string(),
})

export type KaprukaCreateOrderResponse = z.infer<typeof KaprukaCreateOrderResponseSchema>

export const KaprukaTrackOrderResponseSchema = z.object({
  order_number: z.string(),
  pnref: z.string(),
  status: z.string(),
  status_display: z.string(),
  order_date: z.string(),
  delivery_date: z.string(),
  shipped_date: z.string().nullable(),
  amount: z.string(),
  payment_method: z.string(),
  comments: z.string().nullable(),
  recipient: z.object({
    name: z.string(),
    phone: z.string(),
    address: z.string(),
    city: z.string(),
  }),
  greeting_message: z.string().nullable(),
  special_instructions: z.string().nullable(),
  progress: z.array(z.object({ step: z.string(), timestamp: z.string() })),
  live_tracking_available: z.boolean(),
  has_delivery_video: z.boolean(),
  has_delivery_photo: z.boolean(),
  items: z.array(
    z.object({
      product_id: z.string(),
      name: z.string(),
      quantity: z.number(),
      selling_price: z.number(),
    }),
  ),
})

export type KaprukaTrackOrderResponse = z.infer<typeof KaprukaTrackOrderResponseSchema>

// --- Tiered Model Routing Types ---

export type Lang = 'en' | 'si' | 'ta'
export type Language = Lang
export type Script = 'unicode' | 'romanized' | 'mixed'
export type Tier = 'SIMPLE' | 'STANDARD' | 'COMPLEX'

export interface NormalizedInput {
  raw: string
  language: Language
  languageConfidence: number // 0..1
  script: Script
  normalizedText: string // transliterated if applicable, else raw
}

export interface RoutingDecision {
  tier: Tier
  intent: string // one of: greeting_smalltalk, faq_policy, product_lookup, recommendation, persuasion_convert, multi_step
  needsRetrieval: boolean
  needsTools: boolean
  routedBy: 'heuristic' | 'llm_fallback'
  reason: string // human-readable for telemetry/debugging
}

export interface RetrievedItem {
  id: string
  name: string
  price: number
  attributes: Record<string, string>
  inStock: boolean
  score: number // relevance
}

export interface RetrievedContext {
  items: RetrievedItem[]
  tokenEstimate: number
  formattedText: string // compact prompt block ready for system prompt injection
}

export interface ModelConfig {
  tier: Tier
  modelId: string // OpenRouter model string
  inputCostPerM: number
  outputCostPerM: number
  maxOutputTokens: number
  fallbackModelId?: string
}

export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  cachedInputTokens: number
}

export interface AgentResult {
  reply: string
  modelUsed: string
  usage: TokenUsage
  costUsd: number
  latencyMs: number
  cacheHit: boolean
}

export interface TurnTelemetry extends AgentResult {
  requestId: string
  language: Language
  script: Script
  tier: Tier
  intent: string
}
