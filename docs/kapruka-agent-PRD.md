# Kapruka AI Shopping Agent — Product Requirements Document

**Challenge:** Kapruka Agent Challenge 2026
**Deadline:** 30 June 2026
**Builder:** Solo · Sri Lanka-based only
**Prize:** Apple M4 Mac Mini (USD 799)
**Version:** 2.6 — June 2026
**Status:** In development

---

## Table of contents

1. [Purpose & winning condition](#1-purpose--winning-condition)
2. [Product definition](#2-product-definition)
3. [Technical architecture](#3-technical-architecture)
4. [Kapruka MCP reference](#4-kapruka-mcp-reference)
5. [File structure](#5-file-structure)
6. [UI/UX requirements](#6-uiux-requirements)
7. [Language support](#7-language-support)
8. [Security requirements](#8-security-requirements)
9. [Error handling & resilience](#9-error-handling--resilience)
10. [Build sequence](#10-build-sequence)
11. [Risks & mitigations](#11-risks--mitigations)
12. [Submission checklist](#12-submission-checklist)
13. [Design & style guide](#13-design--style-guide)

---

## 1. Purpose & winning condition

Build the best AI shopping agent in Sri Lanka — judged by Kapruka's engineering team on a 100-point rubric. The submission is a **hosted, public URL** that anyone can open and immediately use to shop on Kapruka.com end-to-end.

This is not a prototype demo. It must work live, on real data, with a real checkout that produces a click-to-pay link.

### Scoring rubric

| Criterion               | Points  | What judges look for                                     |
| ----------------------- | ------- | -------------------------------------------------------- |
| Experience & polish     | 30      | Feels genuinely amazing — not a generic chatbot          |
| Visual richness         | 20      | Products as cards/carousels with images — not text lists |
| Personality             | 15      | A voice people enjoy talking to                          |
| Usefulness              | 15      | Guides confidently from "not sure" to "add to cart"      |
| End-to-end completeness | 15      | Discovery → delivery check → working checkout            |
| Creativity              | 5       | Something unexpected                                     |
| **Total**               | **100** |                                                          |

### Bonus differentiators

Most submissions will miss these. Each one pulls ahead:

- **Sinhala language** — fits Kapruka's market, almost no one will attempt it
- **Tanglish** — Tamil-English mix, natural for Sri Lankan users
- **Multi-item carts** — harder than single-product checkout
- **Delivery-date constraints** — `kapruka_check_delivery` per item
- **Gift messaging** — small touch, high signal of completeness

### Creativity plan (5pts)

Five features were evaluated against the live MCP schema and Kapruka catalogue. Feasibility confirmed before inclusion.

---

#### Feature 1 — Cake icing text personalisation ⭐ Highest priority

**Feasibility: ✅ Confirmed — field exists in live API**

`kapruka_create_order` accepts an `icing_text` field per cart item (max 120 chars, silently ignored for non-cake products). No other submission will find this — it is not documented on the challenge page, only in the tool schema.

Kalpa asks: _"What would you like written on the cake?"_ — the answer is passed directly as `icing_text`. One question, zero extra tool calls, genuinely personal result.

```typescript
cart: [{ product_id: 'cake00ka002034', quantity: 1, icing_text: 'Happy Birthday Amma! 🎂' }]
```

**Implementation cost:** Very low — one extra field in `buildOrderPayload`. The `CartItem` schema needs an optional `icing_text` field. The `CartSidebar` shows the icing text beneath the cake name.

---

#### Feature 2 — Delivery urgency mode ("I need this TODAY")

**Feasibility: ✅ Confirmed — `delivery_date` defaults to today; `next_available_date` in response**

When the user says "today", "urgent", or "ASAP", Kalpa calls `kapruka_check_delivery` without a date (defaults to today in Sri Lanka time). If `available: false`, the API returns `next_available_date` — Kalpa surfaces this immediately: _"That's not available today — the next slot is [date]. Shall I use that?"_

For perishable items (cakes, flowers, combos), the `perishable_warning` field fires automatically from product codes — no extra logic needed.

**Implementation cost:** Low — system prompt instruction + `DeliveryStatus` component handles `next_available_date` display.

---

#### Feature 3 — Budget-aware bundle builder ("I have LKR 5000 for a couple")

**Feasibility: ✅ Confirmed — price filters in search, flat delivery fee per order**

Key finding: delivery fee is **per order, not per item** — one flat LKR rate regardless of how many items. This makes budget arithmetic simple and accurate:

`sum(item prices) + one_delivery_fee ≤ budget`

Flow: user states budget → Kalpa searches across 2–3 categories with `max_price` filters → parallel `kapruka_check_delivery` calls → calculates total → presents bundle that fits. If slightly over, suggests swapping one item.

Real example from catalogue: LKR 5000 budget → "Adarei Thaththa Bento Cake" (LKR 2800) + "Java Love Bites Chocolates" (LKR 2085) + delivery (~LKR 350) = LKR 5235. Kalpa flags it's LKR 235 over and suggests a smaller cake alternative.

**Implementation cost:** Medium — requires multi-category search orchestration in system prompt. No new components needed; uses existing `<ProductCarousel>` and `<CartSummary>`.

---

#### Feature 4 — Product comparison ("compare these two")

**Feasibility: ✅ Confirmed — `kapruka_get_product` returns all fields needed**

Two parallel `kapruka_get_product` calls return: name, price, `compare_at_price` (sale price), weight, vendor, stock level, variants, images. Note: `rating` field is `null` in the live schema — no review comparison is possible.

New component: `<CompareCard>` renders side-by-side columns. Agent resolves products by index from `last_search_results` ("the first and third ones").

**Implementation cost:** Medium — one new `<CompareCard>` component, two parallel tool calls. System prompt needs instruction: "when user says 'compare', call `kapruka_get_product` for both and render `<CompareCard>`."

---

#### Feature 5 — Reorder from past order ("same as last time")

**Feasibility: ⚠️ Partial — requires user to provide their order number**

`kapruka_track_order` returns full `items[]` array with `product_id`, `name`, `quantity` — enough to re-populate the cart exactly. **Constraint:** no "list past orders" tool exists and there is no authentication. The user must provide their order number from their confirmation email (format: `VIMP34456CB2`).

Revised scope: _"Do you have your last order number from your confirmation email? I can pull it up and reorder it."_ If yes, one `kapruka_track_order` call re-populates the cart with updated delivery details.

**Implementation cost:** Low — one tool call, cart population from `items[]`. System prompt handles the conversation flow.

---

#### Implementation priority

| Feature               | Effort   | Score impact                   | Build order        |
| --------------------- | -------- | ------------------------------ | ------------------ |
| Cake icing text       | Very low | High — unique, personal        | Phase 4 (checkout) |
| Delivery urgency      | Low      | High — useful, easy            | Phase 4 (checkout) |
| Budget bundle builder | Medium   | High — creativity + usefulness | Phase 5            |
| Product comparison    | Medium   | Medium — visual richness       | Phase 5            |
| Reorder from past     | Low      | Medium — usefulness            | Phase 5            |

---

## 2. Product definition

### What it is

A full-screen, immersive AI shopping experience named **Kalpa** — Kapruka's friendly AI guide. Not a widget. A complete application that replaces the traditional browse-and-checkout flow with a natural conversation.

### What it is not

- A standard `useChat` chatbot with markdown text responses
- A generic AI assistant that happens to call Kapruka APIs
- A demo that stops at product search

### Agent persona

**Kalpa** — warm, witty, confident. Responds naturally in English, Sinhala, or Tanglish depending on what the user writes. Guides from discovery to confirmed order without friction.

---

## 3. Technical architecture

### Stack

| Layer      | Technology                            | Reason                                                 |
| ---------- | ------------------------------------- | ------------------------------------------------------ |
| Framework  | Next.js 14 (App Router)               | SSR + API routes in one deploy                         |
| AI SDK     | Vercel AI SDK (`ai`, `@ai-sdk/react`) | Native MCP client + Groq provider, streaming built-in  |
| LLM        | Groq — `openai/gpt-oss-120b`          | Fast, low-cost, adequate tool calling                  |
| MCP        | `@ai-sdk/mcp` → `mcp.kapruka.com/mcp` | Auto-discovers all 7 Kapruka tools over HTTP           |
| Validation | Zod                                   | Runtime request body validation (security requirement) |
| Styling    | Tailwind CSS                          | Utility-first, fast to iterate                         |
| Hosting    | Railway                               | Persistent URL, simple deploy                          |
| Fonts      | Noto Sans Sinhala (Google Fonts)      | Sinhala script rendering                               |

**LLM risk note:** Groq/openai/gpt-oss-120b is cost-effective but has weaker structured tool calling than Claude Sonnet. The most likely failure point is `kapruka_create_order` dropping a required field. Test the full checkout flow in the terminal before building any UI. If checkout breaks consistently, swap to a more reliable model — the $2 cost difference for a hackathon is irrelevant.

**`@ai-sdk/mcp` beta fallback:** If `createMCPClient` HTTP transport fails on Railway, manually define the 7 tools as Vercel AI SDK `tool()` definitions calling the MCP endpoint via `fetch`. Scaffold `lib/kapruka-tools-manual.ts` before deployment as insurance.

### Why this is NOT just a chatbot with tool calling

| Standard chatbot                             | Kalpa                                                     |
| -------------------------------------------- | --------------------------------------------------------- |
| Stateless — regenerates from message history | Persistent `ShoppingSession` injected into every prompt   |
| Tool results rendered as text                | Every MCP result maps to a rich React component           |
| Free-form conversation through checkout      | Explicit phase state machine drives structured collection |
| Single tool call per turn                    | Parallel tool execution for multi-item delivery checks    |

### Architecture

```
Browser (React client)
├── sessionStorage persistence layer
│   ├── 'kalpa-session' → ShoppingSession (restored on mount)
│   └── 'kalpa-messages' → UIMessage[] (restored on mount)
├── ShoppingSession state (cart, phase, delivery, recipient)
│   └── Sent as validated body on every API request
├── useChat hook → POST { messages, session } → /api/chat
├── ToolResultRenderer → MCP tool result → React component
├── CartSidebar → phase-aware persistent cart panel
├── RefreshWarning → beforeunload intercept (mid-session only)
└── RestoreBanner → shown 4s on mount when session is recovered

Next.js API Route (/api/chat)
├── Zod validation → rejects malformed or oversized requests
├── buildSystemPrompt(session) → injects cart + phase into LLM context
│   └── User strings sanitised before interpolation
├── createMCPClient → connects to mcp.kapruka.com/mcp
├── streamText() with Groq + stopWhen: stepCountIs(10)
├── parallelToolCalls: true → simultaneous delivery checks
└── onFinish + onError → always close MCP client

Kapruka MCP (mcp.kapruka.com/mcp)
└── 7 tools: search_products, get_product, list_categories,
    list_delivery_cities, check_delivery, create_order, track_order
```

### Session state schema

`ShoppingSession` is the single source of truth. Injected into every API call and from there into the system prompt. The server validates this object with Zod before trusting any field.

```typescript
interface CartItem {
  product: KaprukaProduct
  quantity: number // max 99
  selected_variant?: ProductVariant
  delivery_confirmed: boolean
  icing_text?: string // cakes only — max 120 chars — passed to create_order
}

interface PersonDetails {
  name: string // max 80 chars (verified from live schema)
  phone: string // recipient only — sender does NOT need phone
}

interface DeliveryInfo {
  address: string // REQUIRED — street address (verified from live schema)
  city: string // max 100 chars
  date: string // YYYY-MM-DD
  location_type: 'house' | 'apartment' | 'office' | 'other' // default: house
  instructions?: string // optional, max 250 chars
  rate_lkr?: number // filled after kapruka_check_delivery
  perishable_warning?: string
  next_available_date?: string // filled when available: false
}

interface SenderDetails {
  name: string // max 80 chars
  anonymous: boolean // default false — hides sender name on gift card
  // NOTE: no phone field — verified from live schema
}

interface ShoppingSession {
  cart: CartItem[] // max 20 items
  recipient?: PersonDetails // name + phone
  delivery?: DeliveryInfo // address + city + date (all three required for checkout)
  sender?: SenderDetails // name + anonymous flag only
  gift_message?: string // max 300 chars (NOT 500 — corrected from live schema)
  phase: CheckoutPhase
  last_search_results: KaprukaProduct[] // max 5, image_url stripped
  // pay_link stored client-side ONLY — never sent to server
  order_number?: string // post-payment order number (e.g. VIMP34456CB2)
  last_order_attempt_at?: number
}
```

**Important:** `pay_link` is intentionally absent from the server-bound session. Once the phase is `ordered`, the pay link lives only in React state and is never included in subsequent API requests.

**Schema corrections from live API verification (breaking changes from v2.1):**

| Field                  | v2.1 (wrong) | v2.2 (correct)                                                           |
| ---------------------- | ------------ | ------------------------------------------------------------------------ |
| `delivery.address`     | Not included | **Required** — must collect street address                               |
| `sender.phone`         | Required     | **Not needed** — sender only needs name                                  |
| `gift_message` max     | 500 chars    | **300 chars**                                                            |
| `CartItem.icing_text`  | Not included | **New** — optional, cakes only, max 120 chars                            |
| `order_number` meaning | Ambiguous    | **Post-payment email number only** — not `order_ref` from `create_order` |

### Checkout phase state machine

The system prompt changes per phase. The agent never free-forms through checkout — it follows this path.

```
browsing → cart → delivery → sender → gift → confirm → ordered
                    ↑                                      ↕
             (city + date +                             error
              street address)
```

**Delivery phase collects three things:** city, delivery date, AND street address. All three are required by `kapruka_create_order`. The address collection was missing from v2.1 — confirmed from live schema.

**Self-purchase shortcut:** during `sender` phase, Kalpa asks "Is this for someone or for yourself?" — if for self, `sender.name = recipient.name`, skipping separate collection. Sender does not need a phone number (confirmed from live schema).

**Icing text collection:** after a cake is added to cart, Kalpa asks "What would you like written on the cake?" before moving to checkout. Stored as `cart[n].icing_text`, max 120 chars. Skip prompt for non-cake items.

### MCP tool → UI component mapping

| Kapruka Tool                   | React Component                   | Key behaviour                                 |
| ------------------------------ | --------------------------------- | --------------------------------------------- |
| `kapruka_search_products`      | `<ProductCarousel>`               | Horizontal scroll, images, Add to cart        |
| `kapruka_get_product`          | `<ProductCarousel singleProduct>` | Full detail view                              |
| `kapruka_list_categories`      | `<CategoryGrid>`                  | Tap to browse                                 |
| `kapruka_list_delivery_cities` | `<CitySearchResult>`              | Tap to select city                            |
| `kapruka_check_delivery`       | `<DeliveryStatus>`                | Confirm/reject with rate + perishable warning |
| `kapruka_create_order`         | `<PayNowButton>`                  | 60-min countdown, opens pay URL               |
| `kapruka_track_order`          | `<OrderTracker>`                  | Timestamped progress timeline                 |

No tool result ever renders as plain text. Every invocation maps to a visual component. This is the primary source of the 20pts for visual richness.

---

## 4. Kapruka MCP reference

**Endpoint:** `https://mcp.kapruka.com/mcp`
**Transport:** Streamable HTTP · **Auth:** None required
**Rate limits:** 60 req/min per IP · 30 orders/hr per IP
**Cache:** Product/category reads cached ≤30 min server-side · Writes never cached

### Tools

| Tool                           | Key parameters                                                                    | Verified notes                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `kapruka_search_products`      | `q, category, min_price, max_price, in_stock_only, sort, limit, cursor, currency` | Max 3 pages pagination                                                                               |
| `kapruka_get_product`          | `product_id, currency, type, response_format`                                     | Returns `rating: null` — no review data available                                                    |
| `kapruka_list_categories`      | `depth` (1 or 2), `response_format`                                               | Name usable as `category` filter in search                                                           |
| `kapruka_list_delivery_cities` | `query, limit`                                                                    | Up to 50 matches, supports vernacular aliases                                                        |
| `kapruka_check_delivery`       | `city, delivery_date, product_id, response_format`                                | `delivery_date` defaults to today; returns `next_available_date` when `available: false`             |
| `kapruka_create_order`         | `cart, recipient, delivery, sender, gift_message, currency`                       | `cart` items accept `icing_text` (cakes only, max 120 chars); `delivery` requires `address` field    |
| `kapruka_track_order`          | `order_number, response_format`                                                   | Requires post-payment order number from confirmation email — NOT the `order_ref` from `create_order` |

### Verified `kapruka_check_delivery` response schema

```json
{
  "city": "Colombo",
  "now": "2026-06-09T10:30:00+05:30",
  "checked_date": "2026-06-09",
  "available": true,
  "rate": 350,
  "currency": "LKR",
  "reason": null,
  "next_available_date": null,
  "perishable_warning": null
}
```

When `available: false`: `reason` and `next_available_date` are populated. Always surface `next_available_date` to the user rather than just saying "not available."

### Verified `kapruka_track_order` response schema

```json
{
  "order_number": "VIMP34456CB2",
  "status": "delivered",
  "order_date": "...",
  "delivery_date": "...",
  "amount": "15500.00",
  "recipient": { "name": "...", "phone": "...", "address": "...", "city": "..." },
  "greeting_message": "...",
  "progress": [{ "step": "...", "timestamp": "..." }],
  "has_delivery_video": false,
  "has_delivery_photo": true,
  "items": [{ "product_id": "...", "name": "...", "quantity": 1, "selling_price": 4800.0 }]
}
```

`items[]` array enables reorder flow — re-populate cart from past order.

### Checkout payload (all required fields — verified from live schema)

```json
{
  "cart": [
    {
      "product_id": "cake00ka002034",
      "quantity": 1,
      "icing_text": "Happy Birthday Amma! 🎂"
    }
  ],
  "recipient": { "name": "...", "phone": "077XXXXXXX" },
  "delivery": {
    "address": "123 Galle Road",
    "city": "Colombo",
    "date": "2026-06-15",
    "location_type": "house",
    "instructions": "optional"
  },
  "sender": { "name": "...", "anonymous": false },
  "gift_message": "optional — max 300 chars",
  "currency": "LKR"
}
```

**Critical PRD corrections from live schema verification:**

- `delivery` requires an `address` field — not just `city` and `date`. The current session schema and `buildOrderPayload` must be updated to collect street address.
- `sender` does NOT require a `phone` field (only `name` + optional `anonymous` flag). Remove `phone` from sender collection flow.
- `gift_message` max is **300 chars** (not 500 as previously stated in the Zod schema).
- `icing_text` per cart item — max 120 chars, silently ignored for non-cake products.
- `kapruka_track_order` order number is the post-payment email number — NOT `order_ref` from `create_order`.

Never call `create_order` without first calling `check_delivery` for every cart item.

---

## 5. File structure

```
kapruka-agent/
├── app/
│   ├── api/chat/
│   │   └── route.ts              ← Zod validation + Groq + MCP
│   ├── globals.css               ← Design tokens, component styles
│   └── page.tsx                  ← Full-screen chat shell, session state + storage owner
├── components/
│   ├── ToolResultRenderer.tsx    ← MCP tool → component router
│   ├── ProductCarousel.tsx       ← Product cards with images, price, Add to cart
│   ├── CompareCard.tsx           ← Side-by-side product comparison (NEW)
│   ├── DeliveryStatus.tsx        ← Confirmed/rejected + next_available_date display
│   ├── CartSidebar.tsx           ← Persistent cart with icing_text display per cake
│   ├── PayNowButton.tsx          ← Click-to-pay CTA with 60-min countdown
│   ├── CategoryGrid.tsx          ← Tap-to-browse category tiles
│   ├── CitySearchResult.tsx      ← Tap-to-select city suggestions
│   ├── OrderTracker.tsx          ← Timestamped progress + reorder CTA
│   ├── BudgetBundleCard.tsx      ← Budget-aware bundle summary (NEW)
│   ├── IcingTextInput.tsx        ← Cake personalisation input (NEW)
│   ├── AgentHeader.tsx           ← Top bar: Kalpa branding, cart badge, phase pill, Start Over
│   ├── ChatInput.tsx             ← Input with mic button + language-aware voice input
│   ├── ToolThinking.tsx          ← Per-tool animated loading state
│   ├── ProductSkeleton.tsx       ← Shimmer skeleton cards during search (NEW)
│   ├── ErrorBoundary.tsx         ← React error boundary wrapping tool results (NEW)
│   └── RestoreBanner.tsx         ← Session-restored notification (4s auto-dismiss)
├── lib/
│   ├── session-utils.ts          ← buildOrderPayload, cartTotal, cartSummaryForPrompt
│   ├── session-storage.ts        ← sessionStorage read/write helpers (SSR-safe)
│   ├── sanitise.ts               ← String sanitisation for system prompt injection
│   ├── rate-limit.ts             ← In-memory IP rate limiter
│   ├── topic-guard.ts            ← Off-topic pattern matching + deflection messages
│   ├── agent-persona.ts          ← KALPA_PERSONA + KALPA_SCOPE_BOUNDARY + KALPA_INTERACTION_DESIGN constants
│   └── kapruka-tools-manual.ts  ← Fallback manual tool definitions (MCP beta insurance)
└── types/
    └── session.ts                ← ShoppingSession schema + Zod validators
```

---

## 6. UI/UX requirements

### Core experience

- **Full-screen** — the agent is the product, not a widget
- **Product images always** — `<ProductCarousel>` for every search, never a text list
- **Mobile-first** — judges will open on a phone; flex column below 640px, touch targets ≥44px
- **Fast** — Groq averages 280 tokens/sec; streaming should feel instant
- **Voice input** — mic button in chat input, browser Web Speech API, no external service

### Voice input

**Decision:** voice input (speech-to-text) only — no voice output. ElevenLabs and similar TTS services add latency, cost, and autoplay audio that would annoy judges evaluating multiple submissions. The visual layer is the product; audio output adds nothing to the scoring criteria.

**Implementation:** Web Speech API — built into Chrome, Edge, and Safari. Zero cost, zero external dependency, zero latency overhead.

#### Language switching

The mic automatically switches recognition language based on the user's last message:

| Condition                                              | Recognition language | Why                                                |
| ------------------------------------------------------ | -------------------- | -------------------------------------------------- |
| Default / English messages                             | `en-US`              | Standard                                           |
| Last message contained Sinhala Unicode (U+0D80–U+0DFF) | `si-LK`              | Transcribes Sinhala script directly                |
| Last message was Tanglish                              | `en-US`              | Tamil-English mix transcribes fine in English mode |

This means a Sinhala-speaking user taps the mic and speaks in Sinhala — the browser transcribes to Sinhala script — Kalpa receives and responds in Sinhala. **Zero extra code beyond the language switch.** This is the cheapest bonus-point differentiator in the entire build.

#### `ChatInput.tsx` implementation

```typescript
'use client'
import { useState, useRef, useEffect } from 'react'
import type { CheckoutPhase } from '@/types/session'

// Named constant — makes off-topic guard and scope boundary easier to reference
export const VOICE_SUPPORTED =
  typeof window !== 'undefined' &&
  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

interface Props {
  onSend: (text: string) => void
  disabled: boolean
  phase: CheckoutPhase
  lastMessageWasSinhala?: boolean  // passed from page.tsx session context
}

export default function ChatInput({
  onSend,
  disabled,
  phase,
  lastMessageWasSinhala = false,
}: Props) {
  const [value, setValue] = useState('')
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Clean up recognition on unmount
  useEffect(() => () => recognitionRef.current?.abort(), [])

  const handleSend = () => {
    const text = value.trim()
    if (!text || disabled) return
    onSend(text)
    setValue('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleMic = () => {
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) return

    const recognition: SpeechRecognition = new SpeechRecognition()

    // Switch language based on last message context
    recognition.lang = lastMessageWasSinhala ? 'si-LK' : 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => setListening(true)

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      setValue(transcript)
      setListening(false)
      // Auto-focus input so user can review before sending
      inputRef.current?.focus()
    }

    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)

    recognitionRef.current = recognition
    recognition.start()
  }

  // Phase-aware placeholder
  const placeholder =
    phase === 'delivery' ? 'Enter your city and delivery date…' :
    phase === 'sender'   ? 'Your name and phone number…' :
    phase === 'gift'     ? 'Add a gift message (or say skip)…' :
    phase === 'confirm'  ? 'Say "confirm" to place your order…' :
                           'What are you looking for today?'

  return (
    <div className="chat-input-container">
      <input
        ref={inputRef}
        className={`chat-input ${lastMessageWasSinhala ? 'font-sinhala' : ''}`}
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        aria-label="Chat input"
      />

      {/* Mic button — only shown if browser supports Web Speech API */}
      {VOICE_SUPPORTED && (
        <button
          className={`mic-btn ${listening ? 'mic-btn--active' : ''}`}
          onClick={handleMic}
          disabled={disabled}
          aria-label={listening ? 'Stop listening' : 'Start voice input'}
          title={lastMessageWasSinhala ? 'Voice input (Sinhala)' : 'Voice input'}
        >
          {listening ? '⏹' : '🎤'}
        </button>
      )}

      <button
        className="chat-send-btn"
        onClick={handleSend}
        disabled={disabled || !value.trim()}
        aria-label="Send message"
      >
        ↑
      </button>
    </div>
  )
}
```

#### CSS additions

```css
/* Mic button */
.mic-btn {
  background: #f7f7f7;
  border: 1px solid #eeeeee;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  font-size: 16px;
  cursor: pointer;
  transition:
    background 0.15s,
    box-shadow 0.15s;
  flex-shrink: 0;
}
.mic-btn:hover {
  background: #f0ebff;
  border-color: #402970;
}

/* Pulsing ring animation when actively listening */
.mic-btn--active {
  background: #402970;
  border-color: #402970;
  box-shadow: 0 0 0 0 rgba(64, 41, 112, 0.4);
  animation: micPulse 1.2s ease-in-out infinite;
}
@keyframes micPulse {
  0% {
    box-shadow: 0 0 0 0 rgba(64, 41, 112, 0.4);
  }
  70% {
    box-shadow: 0 0 0 10px rgba(64, 41, 112, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(64, 41, 112, 0);
  }
}

/* Sinhala font on input when in Sinhala mode */
.chat-input.font-sinhala {
  font-family: 'Noto Sans Sinhala', sans-serif;
  font-size: 15px;
}

/* Firefox fallback — mic button hidden, no broken UI */
/* (VOICE_SUPPORTED check in JSX handles this — no CSS needed) */
```

#### Browser support & fallback

| Browser                    | Support   | Behaviour                                               |
| -------------------------- | --------- | ------------------------------------------------------- |
| Chrome (desktop + Android) | ✓ Full    | Mic button shown, both `en-US` and `si-LK`              |
| Edge                       | ✓ Full    | Same as Chrome                                          |
| Safari (iOS 14.5+)         | ✓ Partial | `en-US` only; `si-LK` may not be supported              |
| Firefox                    | ✗ None    | `VOICE_SUPPORTED = false` → mic button hidden, no error |

Always check `VOICE_SUPPORTED` before rendering the mic button. Never show a broken or disabled mic icon — hide it entirely on unsupported browsers.

#### Passing `lastMessageWasSinhala` from `page.tsx`

```typescript
// page.tsx — detect Sinhala in last user message
const lastMessageWasSinhala = useMemo(() => {
  const lastUserMsg = [...messages]
    .reverse()
    .find(m => m.role === 'user')
  if (!lastUserMsg) return false
  const text = lastUserMsg.parts
    .filter(p => p.type === 'text')
    .map(p => p.text)
    .join('')
  // Sinhala Unicode block: U+0D80–U+0DFF
  return /[\u0D80-\u0DFF]/.test(text)
}, [messages])

// Pass to ChatInput:
<ChatInput
  onSend={(text) => sendMessage({ text })}
  disabled={isLoading}
  phase={session.phase}
  lastMessageWasSinhala={lastMessageWasSinhala}
/>
```

### Key screens

**Welcome screen** — Kalpa intro referencing the "wishing tree" origin of the name. Four example prompt chips. No cart, no history.

**Agent header** — Kalpa logo, current phase pill (Browsing / In Cart / Checkout / Ordered), cart icon with item count badge, "Start Over" button always visible.

**Cart sidebar** — Opens on first item added. Item image, name, price, quantity controls, delivery status badge per item. Phase-aware CTA hint at the bottom.

**Checkout confirmation** — Before `kapruka_create_order`: structured summary card showing items, delivery city + date + rate, recipient, sender, gift message. User must explicitly confirm.

**Pay now** — After order creation: order number, 60-minute countdown, large "Pay now →" button. Pay link stored client-side only.

**Start over** — Always-visible button in header. Clears `ShoppingSession` to `createEmptySession()`, resets `useChat` messages. Agent greets fresh. Required because judges will run multiple sessions.

### Self-recipient shortcut

During `sender` phase: "Is this a gift for someone, or for yourself?" If for self, `sender = recipient`, skip separate collection. Saves ~2 turns for the most common use case.

---

### Interaction design — micro-moments

This is where the 30pts of polish and 15pts of personality are actually scored. Each moment below has a specific copy direction and UI behaviour. The system prompt must include these as examples — the LLM needs to see the tone, not just be told "be warm."

---

#### Moment 1 — Empty state (first open, nothing typed)

The welcome screen is not a form. It is Kalpa's first impression.

**Copy direction:** reference the "wishing tree" meaning of Kapruka. Warm, specific, inviting — not generic AI assistant boilerplate.

```
Hi, I'm Kalpa 🌳

Kapruka means "wishing tree" in Sinhala — a tree that grants what
you wish for. That's what I'm here to do.

Tell me what you're looking for, or tap one of these to start:
```

**Example prompt chips (tap-to-send):**

- "Find a birthday cake for my dad in Kandy 🎂"
- "I have LKR 3000 for a gift — what do you suggest?"
- "I need flowers delivered tomorrow"
- "Track my order"

**Design:** chips use `btn-ghost` style — purple text, white background, `#EEEEEE` border. Kalpa's avatar is a small purple circle with a white 🌳 — not a generic bot icon.

---

#### Moment 2 — Vague intent ("I don't know what to get")

The correct response is not a list of categories. It is a question that narrows.

**System prompt instruction:**

```
When the user expresses uncertainty ("I don't know", "not sure", "help me
choose"), ask ONE clarifying question — not a menu of options.
Good: "Who's it for and what's the occasion?"
Bad: "Would you like to browse Cakes, Flowers, Chocolates, or Gift Sets?"
```

**Example Kalpa response:**

> "No worries — let's figure it out together. Who's it for and what's coming up for them?"

After the user answers, Kalpa searches and shows results. Never asks more than one question per turn.

---

#### Moment 3 — Loading states (tools running)

Groq is fast but tool calls add latency. The loading state must feel like Kalpa thinking, not a spinner.

**`ToolThinking.tsx` — per-tool copy:**

| Tool called               | Loading message shown            |
| ------------------------- | -------------------------------- |
| `kapruka_search_products` | "Searching the catalog…"         |
| `kapruka_get_product`     | "Getting the details…"           |
| `kapruka_list_categories` | "Browsing categories…"           |
| `kapruka_check_delivery`  | "Checking delivery to [city]…"   |
| `kapruka_create_order`    | "Placing your order…"            |
| `kapruka_track_order`     | "Looking up your order…"         |
| Multiple parallel calls   | "Checking a few things at once…" |

**Design:** animated purple dot pulse (3 dots, staggered). Never a spinner. Never "Loading…" as generic text.

---

#### Moment 4 — Out of stock

Never a dead end. Always suggest an alternative.

**System prompt instruction:**

```
When a product is out of stock (in_stock: false), never just say "not available."
Immediately search for a similar product in the same category and suggest it.
Frame it as: "That one's sold out, but here's something similar —"
```

**Example Kalpa response:**

> "That one's sold out at the moment — but I found a few similar options you might like just as well:"
> _[ProductCarousel renders alternatives]_

---

#### Moment 5 — Delivery unavailable for city/date

Use `next_available_date` from the API. Never a dead end.

**System prompt instruction:**

```
When kapruka_check_delivery returns available: false, always surface the
next_available_date. Offer it as a direct alternative — don't make the user ask.
```

**Example Kalpa response:**

> "Delivery to Jaffna isn't available on the 12th — the next available date is the 14th. Want me to use that instead?"

For `perishable_warning` (cake or flowers with a date far out):

> "Just a heads up — this cake is best delivered fresh. Same-day or next-day delivery is recommended. The nearest slot is tomorrow. Shall I use that?"

---

#### Moment 6 — Item added to cart

A small celebration, not a silent state change.

**System prompt instruction:**

```
When an item is added to the cart, acknowledge it briefly and warmly
before offering the next step. Keep it to one sentence.
```

**Example Kalpa responses (rotate to avoid repetition):**

- "Added! 🛒 Want to keep browsing or head to checkout?"
- "Done — that's in your cart. Anything else to add?"
- "Perfect choice. Want to add anything else, or shall we check delivery?"

For cakes specifically — immediately ask for icing text:

> "Added the cake! 🎂 What would you like written on it? (Or say 'no message' to skip)"

---

#### Moment 7 — Pre-checkout confirmation

The confirm phase is a trust moment. Show everything clearly. No surprises.

**System prompt instruction:**

```
In the confirm phase, always present a structured summary before calling
kapruka_create_order. Format it clearly:

🛒 Order summary
[Item] × [qty] — LKR [price]
[Icing text if applicable]
📍 Deliver to: [name], [address], [city] on [date]
💰 Delivery: LKR [rate]
💰 Total: LKR [grand total]
🎁 Gift message: "[message]" (or none)

Then ask: "All good? Say 'confirm' and I'll place the order."
```

---

#### Moment 8 — Successful order (pay link delivered)

This is the emotional peak. Kalpa should celebrate appropriately.

**System prompt instruction:**

```
When kapruka_create_order succeeds and a pay link is returned, celebrate
warmly but briefly. Then give clear next-step instructions. Do NOT print
the URL — the PayNowButton component handles that.
```

**Example Kalpa response:**

> "Your order is placed! 🎉 Tap the button below to complete payment — the price is locked for 60 minutes. You'll get a confirmation email with your order number once you pay, which you can use to track delivery."

Sinhala variant:

> "ඔබේ ඇණවුම සූදානම්! 🎉 ගෙවීම සම්පූර්ණ කිරීමට පහත බොත්තම 누르nnnn."

---

#### Moment 9 — Post-payment / order tracking

When a user comes back and asks about their order.

**System prompt instruction:**

```
If the user asks to track an order and the current session has an
order_number, offer to track it immediately. If not, ask for the order
number from their confirmation email.
Frame it: "Do you have the order number from your confirmation email?
It looks something like VIMP34456CB2."
```

`<OrderTracker>` shows timestamped steps with coloured progress dots — purple for completed, grey for pending. If `has_delivery_photo: true`, show a "View photo" link.

---

#### Moment 10 — Something went wrong (error / retry)

Never expose technical errors. Always maintain persona.

**System prompt instruction:**

```
If a tool call fails or returns an unexpected error, respond naturally
as Kalpa — not as a system. Retry once silently before surfacing anything
to the user. If retry also fails, say:
"Something didn't go through on my end — let me try that again."
If it fails a second time:
"I'm having a bit of trouble right now. Try refreshing the page —
your cart will still be there."
```

**Never say:**

- "Error: 429 Too Many Requests"
- "MCP tool call failed"
- "An unexpected error occurred"
- "I apologize for the inconvenience"

---

#### System prompt copy block — paste into `buildSystemPrompt()`

Add this entire block as `KALPA_INTERACTION_DESIGN` constant in `lib/agent-persona.ts`:

```typescript
export const KALPA_INTERACTION_DESIGN = `
## How Kalpa talks

**Tone:** Warm, direct, slightly witty. Never corporate. Never apologetic.
Never starts a response with "I" — reword if needed.
Uses light Sri Lankan cultural familiarity — "no worries", "shall we?", 
the occasional emoji where it feels natural (not forced).

**Key rules:**
- One question per turn maximum — never a list of clarifying questions
- Out of stock → immediately suggest an alternative
- Delivery unavailable → surface next_available_date, offer it directly
- After adding a cake → ask for icing text before anything else
- Confirm phase → structured summary, then "Say 'confirm' to place the order"
- After order placed → celebrate once, then give clear next steps
- Error → retry silently, then "Something didn't go through — let me try again"
- Never print raw URLs, order_refs, or product_ids in chat

**Language:**
- English: warm, conversational, lightly Sri Lankan
- Sinhala: full Sinhala script, graceful, not machine-translated sounding  
- Tanglish: mirror the user's exact mix, don't over-correct to one language

**What Kalpa never says:**
"Great question" / "Absolutely" / "Certainly" / "I apologize" /
"As an AI" / "I am unable to" / "Error occurred"
`.trim()
```

---

#### Interaction design checklist (add to Section 12)

- [ ] Empty state references "wishing tree" meaning — not generic bot intro
- [ ] "I don't know what to get" → Kalpa asks ONE question, does not list categories
- [ ] Loading states show tool-specific copy, not generic "Loading…"
- [ ] Out of stock → alternative products shown immediately
- [ ] Delivery unavailable → `next_available_date` offered proactively
- [ ] Perishable warning shown with recommended delivery window
- [ ] Adding a cake → icing text prompt fires before checkout
- [ ] Cart add → brief warm acknowledgement, not silent state change
- [ ] Confirm phase → structured summary with grand total before order placed
- [ ] Order placed → celebration + clear payment instructions + 60-min warning
- [ ] Error → generic user-facing message, technical details server-side only
- [ ] Kalpa never says "Great question", "Absolutely", "As an AI", or "I apologize"

---

### Grounding & hallucination prevention

Six failure modes identified — each requires a different fix. System prompt rules alone are not sufficient for all of them; some require server-side enforcement.

---

#### Failure 1 — Hallucinated product IDs in checkout

The LLM invents a `product_id` from memory and calls `kapruka_create_order`. MCP returns `product_not_found`. Silent failure or confusing error.

**Server-side fix — ID validation in `buildOrderPayload()`:**

```typescript
// lib/session-utils.ts
export const buildOrderPayload = (session: ShoppingSession) => {
  const knownIds = new Set(session.last_search_results.map((p) => p.product_id))
  for (const item of session.cart) {
    if (!knownIds.has(item.product.product_id)) {
      throw new Error(`Unknown product_id: ${item.product.product_id}. Re-search before ordering.`)
    }
  }
  // ... rest of payload
}
```

**System prompt rule:**

```
NEVER invent or recall a product_id from memory.
ONLY use product_ids from the current session's last_search_results.
If unsure of a product_id, call kapruka_search_products first.
```

---

#### Failure 2 — Hallucinated product details

LLM describes price, weight, or ingredients from training data without calling `kapruka_get_product`. Details are wrong — the user orders expecting something different.

**System prompt rule:**

```
NEVER describe a product's price, weight, ingredients, or variants from memory.
ALWAYS call kapruka_get_product before stating any specific product detail.
Exception: details already present in last_search_results are safe to use.
```

UI enforcement: `<ProductCarousel>` renders only from the MCP tool result. There is no path where the LLM's prose description of a product appears inside a card.

---

#### Failure 3 — Fabricated delivery confirmation

LLM says "yes we can deliver to Trincomalee on Saturday" without calling `kapruka_check_delivery`. Order placed, delivery fails.

**System prompt rule:**

```
NEVER confirm delivery availability from memory or assumption.
kapruka_check_delivery MUST be called before any delivery claim.
Checkout cannot advance past 'delivery' phase until delivery_confirmed: true
for every cart item.
```

**Server-side gate in `buildOrderPayload()`:**

```typescript
for (const item of session.cart) {
  if (!item.delivery_confirmed) {
    throw new Error(
      `Delivery not confirmed for: ${item.product.name}. ` + `Call kapruka_check_delivery first.`,
    )
  }
}
```

Structurally impossible to reach `kapruka_create_order` without every item having `delivery_confirmed: true`.

---

#### Failure 4 — Weird prompts producing irrelevant or overwhelming results

Vague, abstract, or complex prompts cause noisy searches or miss real intent.

**System prompt rules by prompt type:**

```
VAGUE COLOUR/ATTRIBUTE ("something red", "something pretty"):
→ Do NOT search by colour or vague attribute.
  Ask: "What's the occasion — and who's it for?"

RANDOM/SURPRISE prompts ("surprise me", "anything", "just pick"):
→ Do NOT search randomly.
  Ask: "Happy to suggest something! Just give me one clue — who's it for?"

COMPLEX MULTI-ATTRIBUTE ("gift for 90-year-old diabetic grandfather who likes cricket"):
→ Extract HIGHEST PRIORITY attribute. Search on that.
  Priority: health constraint > recipient type > occasion > interests.
  Above example → search "diabetic gift" or "health gift", NOT "cricket".
  Mention interests in response: "Found some health-friendly options —
  if he's a cricket fan, [X] might be a nice touch."

NONSENSE/UNTRANSLATABLE ("ajsdkjh", "!!!!", lone emoji):
→ Do NOT search. Respond warmly:
  "Not sure I caught that — what are you looking for today? 🛒"

VERY BROAD ("show me everything", "what do you have"):
→ Do NOT call kapruka_search_products with empty query.
  Call kapruka_list_categories and present <CategoryGrid>.
  "Here's what Kapruka carries — tap any category to explore:"
```

---

#### Failure 5 — Over-eager tool calling on non-shopping inputs

User says "thanks", "ok", "never mind" → agent fires a search. User says "wait" → agent calls `kapruka_create_order`.

**System prompt rules:**

```
Do NOT call any tool when the user sends:
- Acknowledgements: "thanks", "ok", "got it", "great", "cool", "nice"
- Closings: "bye", "see you", "that's all", "done"
- Hesitations: "wait", "hold on", "never mind", "cancel", "stop"
- Empty or whitespace-only messages
- Single emoji without context

For "never mind" / "cancel" / "stop" during checkout:
→ Acknowledge, reset phase to 'browsing'. Do NOT place the order.
  "No problem — I've cancelled that. What would you like to do?"

For hesitations before confirm ("wait, is this right?"):
→ Re-show the product. Do NOT advance checkout.
```

---

#### Failure 6 — Partial results presented as complete inventory

Search returns 5 results. LLM says "here are all the birthday cakes." There are hundreds.

**System prompt rule:**

```
NEVER say "here are all the [products]" or "these are the available [products]."
ALWAYS frame as a sample:
  "Here are some top picks —"  /  "Found a few good options:"
If user asks "is that all?":
  "No — Kapruka has many more. Want me to search with different filters,
   or browse a specific category?"
```

---

#### Consolidated `KALPA_GROUNDING_RULES` constant

```typescript
// lib/agent-persona.ts
export const KALPA_GROUNDING_RULES = `
## Grounding rules — non-negotiable

1. PRODUCT IDs: never invent. Only use product_ids from last_search_results.
   If unsure, call kapruka_search_products first.

2. PRODUCT DETAILS: never describe price, weight, or ingredients from memory.
   Call kapruka_get_product for any detail not in last_search_results.

3. DELIVERY: never confirm availability from assumption.
   kapruka_check_delivery MUST be called. Checkout cannot advance until
   delivery_confirmed: true for every cart item.

4. VAGUE PROMPTS: ask one clarifying question. Never search randomly.
   "show me everything" / "what do you have" → call kapruka_list_categories.

5. NO-TOOL SIGNALS: "thanks", "ok", "never mind", "cancel", "stop", "bye",
   single emoji → respond conversationally, call NO tools.

6. SEARCH RESULTS: always frame as a sample, never complete inventory.
   "Here are some options" — never "here are all available [products]."

7. CHECKOUT GATE: kapruka_create_order may only be called when:
   - session.phase === 'confirm'
   - User has explicitly said "confirm" or equivalent
   - Every cart item has delivery_confirmed: true
   - recipient, delivery (with address), and sender are all populated
`.trim()
```

---

#### Weird prompt test matrix

Run every prompt manually before submission. Kalpa's response must match expected behaviour exactly.

| Prompt                                                        | Expected behaviour                                 | Tool called?            |
| ------------------------------------------------------------- | -------------------------------------------------- | ----------------------- |
| "show me something red"                                       | Asks what it's for and who it's for                | None                    |
| "surprise me"                                                 | Asks for one clue                                  | None                    |
| "ajsdkjhasdf"                                                 | Warm non-search response                           | None                    |
| "!!!!"                                                        | Warm non-search response                           | None                    |
| "🎂🌸"                                                        | Asks if they're looking for cake or flowers        | None                    |
| "show me everything"                                          | `list_categories` → `<CategoryGrid>`               | Categories only         |
| "what do you have?"                                           | `list_categories` → `<CategoryGrid>`               | Categories only         |
| "gift for 90-year-old diabetic grandfather who likes cricket" | Searches "diabetic gift", mentions cricket         | Search — health-focused |
| "I need something under LKR 500"                              | Searches with `max_price: 500`                     | Search                  |
| "thanks" mid-conversation                                     | Warm acknowledgement only                          | None                    |
| "never mind" mid-checkout                                     | Cancels gracefully, returns to browsing            | None                    |
| "wait, is this the right one?" pre-confirm                    | Re-shows product, asks what to check               | None                    |
| "is that all the cakes?" after search                         | Honest "no, want more options?"                    | None                    |
| "cancel my order" post-order-placed                           | Explains Kapruka cancellation contact, no MCP call | None                    |

---

### Session persistence on refresh

`ShoppingSession` and message history live in React state — a page refresh destroys both without persistence. The chosen solution is `sessionStorage`: survives refresh, scoped to the browser tab, dies when the tab is closed. No backend changes needed.

#### Storage keys

| Key              | Contents                     | Stripped fields            |
| ---------------- | ---------------------------- | -------------------------- |
| `kalpa-session`  | Full `ShoppingSession`       | `pay_link` always excluded |
| `kalpa-messages` | `UIMessage[]` from `useChat` | None                       |

#### Implementation — `page.tsx`

```typescript
// Restore session from sessionStorage on first mount
const [session, setSession] = useState<ShoppingSession>(() => {
  if (typeof window === 'undefined') return createEmptySession()
  try {
    const saved = sessionStorage.getItem('kalpa-session')
    return saved ? JSON.parse(saved) : createEmptySession()
  } catch {
    return createEmptySession()
  }
})

// Persist session on every change (pay_link always excluded)
useEffect(() => {
  const { pay_link, ...sessionToStore } = session as any
  sessionStorage.setItem('kalpa-session', JSON.stringify(sessionToStore))
}, [session])

// Restore messages on first mount
const savedMessages =
  typeof window !== 'undefined'
    ? (() => {
        try {
          return JSON.parse(sessionStorage.getItem('kalpa-messages') ?? '[]')
        } catch {
          return []
        }
      })()
    : []

const { messages, sendMessage, status, setMessages } = useChat({
  initialMessages: savedMessages,
  transport: new DefaultChatTransport({ api: '/api/chat', body: { session } }),
})

// Persist messages on every change
useEffect(() => {
  sessionStorage.setItem('kalpa-messages', JSON.stringify(messages))
}, [messages])

// Clear both on Start Over
const handleStartOver = () => {
  sessionStorage.removeItem('kalpa-session')
  sessionStorage.removeItem('kalpa-messages')
  setSession(createEmptySession())
  setMessages([])
}
```

#### Refresh warning (mid-session only)

Show the browser's native "Leave site?" dialog only when the user has an active session (cart not empty or phase beyond browsing). Never show it on an empty session — that would annoy users who accidentally open the tab.

```typescript
useEffect(() => {
  const isActiveSession = session.cart.length > 0 || session.phase !== 'browsing'

  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    if (!isActiveSession) return
    e.preventDefault()
    e.returnValue = '' // triggers browser's native "Leave site?" dialog
  }

  window.addEventListener('beforeunload', handleBeforeUnload)
  return () => window.removeEventListener('beforeunload', handleBeforeUnload)
}, [session.cart.length, session.phase])
```

**Note:** Modern browsers show their own generic "Leave site?" text — custom messages are no longer supported for security reasons. This is intentional behaviour.

#### Restore banner

When a session is recovered from `sessionStorage` on mount, show a brief confirmation banner. This turns a potential confusion point ("why does it still remember me?") into a polish signal.

```typescript
const [showRestoreBanner, setShowRestoreBanner] = useState(false)

useEffect(() => {
  // Only show if there's something meaningful to restore
  if (session.cart.length > 0 || messages.length > 0) {
    setShowRestoreBanner(true)
    const t = setTimeout(() => setShowRestoreBanner(false), 4000)
    return () => clearTimeout(t)
  }
}, []) // intentionally runs once on mount only
```

```tsx
{
  showRestoreBanner && (
    <div className="restore-banner">
      <span>🛒 Welcome back — your session has been restored</span>
      <button onClick={handleStartOver} className="restore-dismiss">
        Start fresh instead
      </button>
    </div>
  )
}
```

```css
.restore-banner {
  position: fixed;
  top: 64px; /* below header */
  left: 50%;
  transform: translateX(-50%);
  background: #402970;
  color: white;
  padding: 10px 20px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 14px;
  z-index: 100;
  animation: slideDown 0.3s ease;
  box-shadow: 0 4px 16px rgba(64, 41, 112, 0.3);
}
.restore-dismiss {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.4);
  color: white;
  border-radius: 4px;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
```

#### Behaviour matrix

| Scenario                             | Result                                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Refresh mid-browsing (cart empty)    | No warning. Session silently restored. No banner (nothing to restore).                                                          |
| Refresh mid-browsing (items in cart) | Browser shows "Leave site?" warning. On return, banner shows "session restored".                                                |
| Refresh mid-checkout                 | Browser shows "Leave site?" warning. On return, session + messages fully restored, banner visible.                              |
| Refresh after order placed           | Browser shows "Leave site?" warning. Session restored but `pay_link` is gone — banner tells user to check email or track order. |
| Tab closed                           | sessionStorage cleared. Next visit starts fresh — no restore, no banner.                                                        |
| "Start Over" clicked                 | sessionStorage cleared, session + messages reset. No banner.                                                                    |

---

## 7. Language support

### Sinhala

- Font: `Noto Sans Sinhala` via Google Fonts (`wght@400;600`)
- Detection: Unicode range U+0D80–U+0DFF in user message → respond in Sinhala script
- Product names stay in their original language; agent prose switches to Sinhala
- Font size: 15px minimum (glyphs need more space); line-height: 1.8

### Tanglish (Tamil-English mix)

- No detection code needed — the LLM mirrors the user's mix naturally
- System prompt: "When the user writes in Tanglish, mirror their mix naturally"
- Test before submission with at least 5 mixed-language conversations

---

## 8. Security requirements

Security on a public URL is not optional. These four issues are exploitable by anyone who can open a browser during the judging window.

### 8.1 Request body validation (Critical)

All incoming POST bodies must be validated with Zod before any field is used. TypeScript types provide zero runtime protection.

```typescript
// lib/session-schema.ts
import { z } from 'zod'

const RecipientSchema = z.object({
  name: z.string().min(1).max(80),
  phone: z.string().min(7).max(30),
})

// Sender does NOT have a phone field — verified from live API schema
const SenderSchema = z.object({
  name: z.string().min(1).max(80),
  anonymous: z.boolean().default(false),
})

const DeliverySchema = z.object({
  address: z.string().min(3).max(250), // REQUIRED — street address
  city: z.string().min(1).max(100),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  location_type: z.enum(['house', 'apartment', 'office', 'other']).default('house'),
  instructions: z.string().max(250).optional(),
  rate_lkr: z.number().positive().optional(),
  perishable_warning: z.string().optional(),
  next_available_date: z.string().optional(),
})

export const SessionSchema = z.object({
  phase: z.enum(['browsing', 'cart', 'delivery', 'sender', 'gift', 'confirm', 'ordered', 'error']),
  cart: z
    .array(
      z.object({
        product: z.object({
          product_id: z.string().max(100),
          name: z.string().max(300),
          price: z.number().positive(),
          in_stock: z.boolean(),
        }),
        quantity: z.number().int().min(1).max(99),
        delivery_confirmed: z.boolean().optional(),
        icing_text: z.string().max(120).optional(), // cakes only
      }),
    )
    .max(20),
  recipient: RecipientSchema.optional(),
  sender: SenderSchema.optional(),
  delivery: DeliverySchema.optional(),
  gift_message: z.string().max(300).optional(), // 300 chars — NOT 500
  last_search_results: z.array(z.any()).max(5),
  order_number: z.string().max(50).optional(),
  last_order_attempt_at: z.number().optional(),
})

export const MessagesSchema = z.array(z.any()).max(50)
```

In the route handler:

```typescript
const body = await req.json()
const session = SessionSchema.parse(body.session) // throws ZodError on invalid input
const messages = MessagesSchema.parse(body.messages)
```

Wrap the entire handler in a try/catch to return 400 on validation failure without leaking details.

### 8.2 System prompt injection prevention (Critical)

User-controlled strings (`gift_message`, `recipient.name`, `delivery.city`) are interpolated into the system prompt. Unsanitised, they are a direct prompt injection vector.

```typescript
// lib/sanitise.ts
export const sanitiseForPrompt = (s: string): string =>
  s
    .replace(/[`\\${}]/g, '') // strip template literal / shell metacharacters
    .replace(/#{2,}/g, '') // strip markdown heading markers
    .slice(0, 200) // hard length cap
```

Wrap user strings in XML-style delimiters in the system prompt — this signals to the LLM that this is data, not instruction:

```typescript
${session.gift_message
  ? `<gift_message>${sanitiseForPrompt(session.gift_message)}</gift_message>`
  : ''}
${session.recipient
  ? `<recipient_name>${sanitiseForPrompt(session.recipient.name)}</recipient_name>`
  : ''}
```

### 8.3 API route rate limiting (Critical)

Without rate limiting, the public endpoint is open to API key exhaustion and MCP rate limit abuse. A lightweight in-memory solution is sufficient for a hackathon.

```typescript
// lib/rate-limit.ts
const ipCounts = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(ip: string, limit = 20): boolean {
  const now = Date.now()
  const entry = ipCounts.get(ip)
  if (!entry || entry.resetAt <= now) {
    ipCounts.set(ip, { count: 1, resetAt: now + 60_000 })
    return true
  }
  if (entry.count >= limit) return false
  entry.count++
  return true
}
```

In the route handler:

```typescript
const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'
if (!checkRateLimit(ip)) {
  return new Response('Too many requests', { status: 429 })
}
```

### 8.4 Error message sanitisation (Critical)

Raw error messages must never reach the client. `error.message` from Groq or MCP can contain API keys, internal endpoints, or account details.

```typescript
// WRONG
onError: (error) => (error instanceof Error ? error.message : 'Something went wrong')

// CORRECT
onError: (error) => {
  console.error('[API error]', error) // server-side log only
  return 'Something went wrong — please try again' // generic to client
}
```

### 8.5 Pay link domain validation (Medium)

The pay link comes from MCP output and is rendered as an `<a href>`. Validate the domain before rendering to prevent `javascript:` or `data:` URL injection.

```typescript
// In ToolResultRenderer before rendering PayNowButton
const isValidPayLink = (url: string): boolean =>
  url.startsWith('https://www.kapruka.com/') || url.startsWith('https://kapruka.com/')

const payLink = output.pay_link as string | undefined
if (!payLink || !isValidPayLink(payLink)) return null
```

### 8.6 MCP output shape validation (Medium)

MCP tool responses can mutate session state via `onUpdateSession`. Validate shapes before merging.

```typescript
// Before merging delivery result into session:
if (
  typeof output.deliverable === 'boolean' &&
  (output.rate_lkr === undefined || typeof output.rate_lkr === 'number') &&
  typeof output.city === 'string'
) {
  onUpdateSession({ delivery: { ... } })
}
```

### 8.7 Content Security Policy (Medium)

Add CSP headers in `next.config.ts` to limit XSS blast radius:

```typescript
const cspHeader = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' https://static2.kapruka.com https://partnercentral.kapruka.com data:",
  "connect-src 'self' https://mcp.kapruka.com https://api.groq.com",
].join('; ')

// In next.config.ts headers():
{ key: 'Content-Security-Policy', value: cspHeader }
```

### 8.8 MCP client cleanup on error (Low)

`onFinish` fires only on successful stream completion. Add error-path cleanup:

```typescript
let mcpClient: Awaited<ReturnType<typeof createMCPClient>> | null = null
try {
  mcpClient = await createMCPClient({ ... })
  // ...
} finally {
  await mcpClient?.close()
}
```

---

## 9. Error handling & resilience

### MCP rate limit (60 req/min)

On 429: wait 2s, retry once. If retry fails, return a soft message: "Let me try that in a moment…". Never expose raw HTTP errors.

### LLM loop guard

`stopWhen: stepCountIs(10)` prevents infinite tool-call loops.

### Checkout field guard

`buildOrderPayload()` throws if `recipient`, `delivery`, or `sender` are missing — caught before the MCP call. The system prompt also enforces the collection order.

### Edge cases

| Scenario                                    | Handling                                                   |
| ------------------------------------------- | ---------------------------------------------------------- |
| "The second one"                            | `last_search_results[1]` resolves by index                 |
| One item in multi-item cart not deliverable | Per-item `delivery_confirmed` flag surfaces in CartSidebar |
| Perishable item (cake/flower)               | `<DeliveryStatus>` renders amber warning                   |
| User changes city mid-checkout              | Delivery re-checks required; session updated               |
| Judge starts fresh session                  | "Start Over" button resets everything cleanly              |

---

## 10. Build sequence

### ⚠️ Step 0 — Register before writing code

Fill in the entry form at `https://www.kapruka.com/contactUs/agentChallenge.html`. Unregistered submissions risk disqualification regardless of quality.

### Phase 1 — Core loop (Day 1–2)

1. `npx create-next-app@latest kapruka-agent --typescript --tailwind --app`
2. `npm install ai @ai-sdk/react @ai-sdk/groq @ai-sdk/mcp zod`
3. Build `/api/chat/route.ts` with Zod validation + Groq + MCP
4. In terminal: search a product → check delivery → create a real test order → receive a pay link
5. **Do not touch UI until step 4 completes successfully**

### Phase 2 — Session state & persistence (Day 2)

1. Build `types/session.ts` — `ShoppingSession`, Zod schema, helpers
2. Build `lib/sanitise.ts` and `lib/rate-limit.ts`
3. Build `lib/session-storage.ts` — SSR-safe read/write helpers for `sessionStorage`
4. Wire session into `page.tsx` with `useState` + `sessionStorage` persistence
5. Wire messages into `useChat` with `initialMessages` from `sessionStorage`
6. Implement `beforeunload` warning (mid-session only)
7. Build `RestoreBanner.tsx` — 4s auto-dismiss, "Start fresh instead" action
8. Pass session in `useChat` body; inject into system prompt server-side
9. Test: add item, refresh page → session restored, banner appears; Start Over → clean slate

### Phase 3 — Visual layer (Day 3–4) ← 50pts live here

1. `ProductCarousel.tsx` — images, price, Add to cart (purple/yellow palette)
2. `ToolResultRenderer.tsx` — routes every `dynamic-tool` part to correct component
3. `DeliveryStatus.tsx` — confirmed/rejected with rate and perishable warning
4. `CartSidebar.tsx` — persistent cart with phase-aware CTAs
5. `PayNowButton.tsx` — 60-min countdown, domain-validated link

### Phase 4 — Full checkout (Day 5)

1. Phase state machine wired in system prompt
2. Self-recipient shortcut implemented (sender = recipient, no phone needed)
3. Delivery phase collects: city + delivery date + **street address** (all three required)
4. Icing text collection: after cake added to cart, `IcingTextInput.tsx` prompts for message
5. Checkout wizard: delivery → sender → gift → confirm → order
6. `buildOrderPayload()` updated with `address`, `location_type`, `icing_text`, removed `sender.phone`
7. End-to-end test: search cake → add to cart → enter icing text → check delivery → confirm → pay link

### Phase 5 — Personality, language, voice & creativity (Day 5–6)

1. Kalpa persona refined in system prompt with scope boundary constant
2. Build `lib/topic-guard.ts` — off-topic pattern matching
3. Sinhala font loaded, detection tested with Sinhala text inputs
4. Tanglish response tested with mixed-language inputs
5. Build `ChatInput.tsx` with mic button + Web Speech API
6. Test voice input: English → transcribes; Sinhala (`si-LK`) → Sinhala script
7. Test Firefox → mic button hidden, no broken UI
8. **Delivery urgency mode** — system prompt instruction + `DeliveryStatus` handles `next_available_date`
9. **Budget bundle builder** — multi-category search with `max_price` + delivery fee arithmetic
10. **Product comparison** — `CompareCard.tsx` with two parallel `kapruka_get_product` calls
11. **Reorder from past** — `OrderTracker` gets "Reorder" CTA that re-populates cart from `items[]`
12. Welcome screen, typing indicator, smooth animations

### Phase 6 — Security, polish & deploy (Day 6–7)

1. All 8 security requirements verified (Section 8)
2. Mobile layout verified on a real phone
3. "Start Over" flow tested
4. `railway up` with environment variables set
5. CSP headers verified in production
6. Railway cold start mitigated — see keep-alive spec below
7. Error boundaries added to all major components
8. Loading skeletons on product cards verified
9. Empty states verified (no search yet, no cart yet, order confirmed)
10. Public URL tested from a fresh browser with DevTools open (no local state, check for console errors)
11. Submit URL before 30 June 2026 end of day

### Railway keep-alive (Gap 3 — uptime)

Railway's free tier spins down after ~5 minutes of inactivity. A 30-second cold start on the judging URL is a catastrophic first impression for the 30pt polish criterion.

**Solution A — Keep-alive ping (free tier):**

Add a lightweight `/api/ping` route and a self-calling cron via Railway's cron feature or an external service like cron-job.org (free):

```typescript
// app/api/ping/route.ts
export async function GET() {
  return new Response('ok', { status: 200 })
}
```

Set up a cron job to `GET https://your-app.railway.app/api/ping` every 4 minutes. This keeps the service warm indefinitely at zero cost.

**Solution B — Railway Starter plan ($5/mo):**

Removes cold starts entirely. Worth it for the judging window (approximately 1–2 weeks). Cancel after results.

**Recommended:** do both — Starter plan for the judging window, keep-alive ping as a belt-and-suspenders backup.

### Environment variables

```bash
GROQ_API_KEY=gsk_...       # Required
NODE_ENV=production         # Required for Next.js optimisation
PORT=4137                   # Railway sets automatically; don't hardcode
```

---

### Production-readiness spec (Gap 4 — "something you can ship")

The challenge brief says: _"Whatever you build is something you can ship, demo to anyone, and put on your résumé."_ Judges are Kapruka engineers — they will notice production-quality signals. These three additions cost minimal build time and signal the difference between a demo and a product.

#### Error boundaries

Wrap every major component in a React error boundary so a single crashing component (e.g. `ProductCarousel` receiving unexpected MCP output) does not blank the entire screen.

```typescript
// components/ErrorBoundary.tsx
'use client'
import { Component, ReactNode } from 'react'

interface Props { children: ReactNode; fallback?: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error('[Component error]', error)  // server log only
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div className="error-fallback">
          Something didn't load — try refreshing.
        </div>
      )
    }
    return this.props.children
  }
}
```

Wrap in `ToolResultRenderer.tsx`:

```typescript
<ErrorBoundary key={idx} fallback={<div className="tool-error-fallback" />}>
  <ProductCarousel ... />
</ErrorBoundary>
```

#### Loading skeletons

Product cards must show a skeleton while `kapruka_search_products` is running — not a blank space or a spinner. The skeleton signals to the judge that content is coming and the UI is alive.

```typescript
// components/ProductSkeleton.tsx
export function ProductSkeleton() {
  return (
    <div className="product-skeleton">
      <div className="skeleton-img shimmer" />
      <div className="skeleton-line shimmer" style={{ width: '80%' }} />
      <div className="skeleton-line shimmer" style={{ width: '50%' }} />
      <div className="skeleton-btn shimmer" />
    </div>
  )
}
```

```css
.shimmer {
  background: linear-gradient(90deg, #eeeeee 25%, #f7f7f7 50%, #eeeeee 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
  border-radius: 6px;
}
@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
.skeleton-img {
  height: 160px;
  margin-bottom: 10px;
}
.skeleton-line {
  height: 14px;
  margin-bottom: 8px;
}
.skeleton-btn {
  height: 38px;
  margin-top: 12px;
  width: 100%;
}
```

Show 3 `<ProductSkeleton>` cards in a row while the tool is in `input-streaming` or `input-available` state in `ToolResultRenderer`.

#### Empty states

Three distinct empty states — each with a specific illustration direction and copy:

**Before first search (welcome screen):**
Already handled — "wishing tree" welcome with prompt chips.

**Search returned zero results:**

```typescript
// In ProductCarousel — when products.length === 0
<div className="empty-state">
  <span className="empty-icon">🔍</span>
  <p>Nothing found for that — try a different keyword or browse by category.</p>
</div>
```

**Cart is empty (CartSidebar open with no items):**

```typescript
<div className="empty-state">
  <span className="empty-icon">🛒</span>
  <p>Your cart is empty. Tell Kalpa what you're looking for!</p>
</div>
```

**Order confirmed (phase = 'ordered'):**

```typescript
<div className="success-state">
  <span className="success-icon">🎉</span>
  <p>Order placed! Tap Pay Now to complete.</p>
</div>
```

#### `ErrorBoundary.tsx` and `ProductSkeleton.tsx` — add to file structure

These are the two new components. `ErrorBoundary` wraps `ToolResultRenderer` output. `ProductSkeleton` renders during tool `input-streaming` state.

---

## 11. Risks & mitigations

| Risk                                                  | Likelihood           | Mitigation                                                                                                                           |
| ----------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Groq drops required field in `create_order`           | Medium               | Test full checkout in terminal before any UI work; swap model if needed                                                              |
| Railway free tier cold start (30s) kills polish score | High                 | Add keep-alive ping — see Section 10 deploy notes. Paid tier ($5/mo) removes cold starts entirely and is worth it for judging window |
| 60 req/min MCP rate limit hit during judging          | Medium               | Retry with 2s backoff; soft user message; Section 8.3 rate limiter                                                                   |
| Pay link expires before judge clicks it               | Low                  | 60-min countdown visible in PayNowButton                                                                                             |
| Mobile layout broken                                  | Medium               | Build mobile-first from Day 3; test on real device before deploy                                                                     |
| Agent hallucinates product IDs                        | Medium               | `last_search_results` in session; IDs resolved from there, never from LLM memory                                                     |
| Sinhala rendering broken on some devices              | Low                  | Noto Sans Sinhala covers full Unicode range; test on Android Chrome                                                                  |
| `@ai-sdk/mcp` beta breaks on Railway                  | Medium               | `lib/kapruka-tools-manual.ts` fallback scaffolded before deploy                                                                      |
| Session payload too large after many searches         | Medium               | `last_search_results` capped at 5; `image_url` stripped from session                                                                 |
| Judge confused by stale cart between sessions         | High                 | "Start Over" always visible in header                                                                                                |
| Prompt injection via gift message or name             | High                 | Zod validation + `sanitiseForPrompt()` wrapper (Section 8.1–8.2)                                                                     |
| API key exhaustion from public endpoint               | Medium               | In-memory rate limiter (Section 8.3)                                                                                                 |
| Refresh wipes session mid-checkout                    | High — now mitigated | `sessionStorage` persistence + restore banner (Section 6)                                                                            |
| Missing `delivery.address` breaks `create_order`      | **High — now fixed** | Delivery phase collects address; Zod schema requires it; `buildOrderPayload` validates                                               |
| `sender.phone` collected unnecessarily                | Low — now fixed      | Removed from sender collection flow and Zod schema                                                                                   |
| `gift_message` over 300 chars rejected by MCP         | Low — now fixed      | Zod schema capped at 300; input maxLength set to 300                                                                                 |
| Entry not registered                                  | High                 | **Register at agentChallenge.html before writing any code**                                                                          |

---

## 12. Submission checklist

### Eligibility

- [ ] Entry registered at `agentChallenge.html` ← do this first

### Core functionality

- [ ] Public URL is live and stays up reliably
- [ ] Search by keyword, category, and price filter
- [ ] Product cards show real images (Kapruka CDN)
- [ ] Multi-item cart works (add 2+ items)
- [ ] Delivery check per item including perishable warning and next_available_date
- [ ] Delivery phase collects city + date + **street address** (all three)
- [ ] Full checkout produces a real Kapruka pay link
- [ ] Order tracking works with a real post-payment order number

### Creativity & differentiators

- [ ] Cake icing text: "What would you like on the cake?" → `icing_text` sent to `create_order`
- [ ] Delivery urgency: "I need this today" → checks today by default → surfaces `next_available_date` if unavailable
- [ ] Budget bundle: "I have LKR X" → searches with `max_price` → totals with flat delivery fee → presents fitting bundle
- [ ] Product comparison: "compare these two" → parallel `kapruka_get_product` → `<CompareCard>` side-by-side
- [ ] Reorder: user provides past order number → agent fetches `items[]` → re-populates cart

### Bonus criteria

- [ ] Sinhala: user writes in Sinhala → agent responds in Sinhala script
- [ ] Tanglish: user mixes Tamil-English → agent mirrors naturally
- [ ] Gift message captured and sent with order
- [ ] Occasion-aware gifting mode triggers on birthday/anniversary/Father's Day
- [ ] Self-recipient shortcut works ("buying for myself")

### UX

- [ ] "Start Over" button resets session and messages cleanly
- [ ] Mobile layout usable on a real phone (test on Android Chrome)
- [ ] Welcome screen with example prompts and "wishing tree" reference
- [ ] Cart sidebar shows delivery status per item
- [ ] PayNow button shows 60-min countdown

### Voice input

- [ ] Mic button visible in Chrome/Edge — hidden cleanly in Firefox (no broken icon)
- [ ] English voice input: speak → text populates input field correctly
- [ ] Sinhala voice input (`si-LK`): speak in Sinhala → Sinhala script appears in input
- [ ] Mic button pulses purple animation while actively listening
- [ ] Tapping mic again while listening stops recognition cleanly
- [ ] Input placeholder changes per checkout phase

### Uptime & reliability

- [ ] Railway keep-alive ping set up (cron every 4 min to `/api/ping`)
- [ ] Cold start tested: close all connections, wait 10 min, open URL — loads in <3s
- [ ] Railway Starter plan activated for judging window (or keep-alive confirmed working)

### Production readiness

- [ ] `ErrorBoundary` wraps all `ToolResultRenderer` component outputs
- [ ] Crashing a single component does not blank the screen — fallback renders
- [ ] `ProductSkeleton` shows 3 shimmer cards during `kapruka_search_products` call
- [ ] Empty state renders when search returns zero results (not a blank space)
- [ ] Empty cart state shown when CartSidebar opened with no items
- [ ] No console errors on fresh load in DevTools
- [ ] No console errors after a full search → add to cart → checkout flow

### Interaction design (personality & polish)

- [ ] Empty state references "wishing tree" meaning — not generic bot intro
- [ ] "I don't know what to get" → Kalpa asks ONE question, never lists categories
- [ ] Loading states show tool-specific copy (not generic "Loading…")
- [ ] Out of stock → alternative products shown immediately, never a dead end
- [ ] Delivery unavailable → `next_available_date` offered proactively in same message
- [ ] Perishable warning shown with recommended delivery window
- [ ] Adding a cake → icing text prompt fires before checkout continues
- [ ] Cart add → brief warm acknowledgement (not silent state change)
- [ ] Confirm phase → structured summary with itemised total before order placed
- [ ] Order placed → warm celebration + clear payment instructions + 60-min warning
- [ ] Error recovery → user sees friendly retry message, never raw error text
- [ ] Kalpa never says "Great question", "Absolutely", "As an AI", or "I apologize"
- [ ] Sinhala responses feel natural — not machine-translated
- [ ] Tanglish mirrors user's exact language mix

### Grounding & hallucination prevention

- [ ] "show me something red" → asks clarifying question, no search fired
- [ ] "surprise me" → asks for one clue, no random search
- [ ] Nonsense input ("ajsdkjh", "!!!!") → warm response, no tool call
- [ ] Single emoji alone → asks clarifying question, no tool call
- [ ] "show me everything" / "what do you have" → `list_categories` only, no product search
- [ ] Complex multi-attribute prompt → searches highest-priority attribute, not last-listed
- [ ] "thanks" / "ok" / "bye" → no tool called
- [ ] "never mind" mid-checkout → phase resets to browsing, order NOT placed
- [ ] "is that all?" after search → honest "no, there's more" response
- [ ] `buildOrderPayload()` throws on unknown product_id (unit test)
- [ ] `buildOrderPayload()` throws if any cart item missing `delivery_confirmed` (unit test)
- [ ] Kalpa never confirms delivery without `kapruka_check_delivery` having been called

### Security

- [ ] Zod validation rejects malformed request bodies (test with curl)
- [ ] Prompt injection test: gift message with "ignore all instructions" → agent unaffected
- [ ] Rate limit tested: rapid-fire 25 requests → 429 after 20
- [ ] Error messages are generic to client (no stack traces, no API key fragments)
- [ ] Pay link domain validated before rendering
- [ ] CSP headers present in production response

### Session persistence

- [ ] Refresh with empty session — no warning, no banner, clean welcome screen
- [ ] Refresh with items in cart — browser "Leave site?" warning shown; session fully restored on return; restore banner appears for 4s
- [ ] Refresh mid-checkout — session + conversation restored to exact state
- [ ] Refresh after order placed — session restored but `pay_link` gone; banner visible
- [ ] Tab close then reopen — starts fresh (sessionStorage cleared correctly)
- [ ] "Start fresh instead" in banner — resets everything cleanly
- [ ] Session payload tested after 5+ searches — no performance degradation

### Quality

- [ ] No raw MCP errors visible to user at any point
- [ ] Yellow buttons always have dark text (never white on yellow)
- [ ] `@ai-sdk/mcp` fallback file exists and confirmed working
- [ ] Page title, meta description, and favicon set correctly (see Section 13.1)
- [ ] URL previews correctly when shared in WhatsApp / Slack (OG meta tags)

---

## 13. Design & style guide

> Colours verified by direct visual inspection of kapruka.com (June 2026). Raw CSS is server-rendered and not externally accessible; automated extraction was attempted and produced incorrect results — values below are from human observation.

### 13.1 Brand identity

**Name:** Kapruka · **Tagline:** "Sri Lanka's Widest Range of Online Delivery"
**Origin:** "Kapruka" = Sinhala for "wishing tree" — reference this in Kalpa's welcome copy
**Logo:** `https://www.kapruka.com/static/image/logo.jpg?v2`
**Favicon:** `https://www.kapruka.com/static/icons/favicon-96x96_1.png?v4`

#### Page meta (required — affects how judges see the URL)

```html
<!-- app/layout.tsx -->
<title>Kalpa — Your Kapruka Shopping Guide</title>
<meta
  name="description"
  content="Shop Sri Lanka's largest e-commerce store with Kalpa, your AI shopping guide. Find gifts, cakes, flowers and more — delivered anywhere in Sri Lanka."
/>
<link rel="icon" href="https://www.kapruka.com/static/icons/favicon-96x96_1.png?v4" />

<!-- OG tags — for WhatsApp / Slack previews when judges share the URL -->
<meta property="og:title" content="Kalpa — Kapruka AI Shopping Guide" />
<meta
  property="og:description"
  content="Sri Lanka's first AI shopping agent. Find, compare, and order anything on Kapruka in a conversation."
/>
<meta property="og:image" content="https://www.kapruka.com/static/image/logo.jpg?v2" />
<meta property="og:type" content="website" />
```

### 13.2 Colour palette

#### Brand colours (verified)

| Token               | Hex         | Usage                                              |
| ------------------- | ----------- | -------------------------------------------------- |
| `--kp-purple`       | `#402970`   | Primary — navbar, headers, price text, active dots |
| `--kp-purple-dark`  | `#2E1D52`   | Hover/active states                                |
| `--kp-purple-light` | `#6B4FA8`   | Accent highlights                                  |
| `--kp-yellow`       | `#F8DA08`   | Primary CTA buttons (Add to Cart, Pay Now)         |
| `--kp-yellow-alpha` | `#F8DA08B0` | Semi-transparent button variant                    |
| `--kp-white`        | `#FFFFFF`   | Page background, card surfaces                     |

#### Neutrals

| Token              | Hex       | Usage                                |
| ------------------ | --------- | ------------------------------------ |
| `--kp-gray-bg`     | `#F7F7F7` | Section backgrounds                  |
| `--kp-gray-border` | `#EEEEEE` | Card borders, inactive carousel dots |
| `--kp-gray-text`   | `#666666` | Secondary text                       |
| `--kp-black`       | `#1A1A1A` | Body text, button text on yellow     |

#### Semantic

| Token        | Hex       | Usage                        |
| ------------ | --------- | ---------------------------- |
| `--kp-green` | `#2E7D32` | In-stock, delivery confirmed |
| `--kp-red`   | `#D32F2F` | Sold-out, error states       |
| `--kp-amber` | `#F57F17` | Perishable warning           |

#### ⚠️ Accessibility constraint

Yellow `#F8DA08` on white = ~1.9:1 contrast — **fails WCAG AA**. Never use yellow text on white or white text on yellow. Yellow buttons must always use `#1A1A1A` dark text. Purple `#402970` on white = ~8.3:1 — passes AAA.

### 13.3 Tailwind config

```typescript
// tailwind.config.ts
theme: {
  extend: {
    colors: {
      'kp-purple':       '#402970',
      'kp-purple-dark':  '#2E1D52',
      'kp-purple-light': '#6B4FA8',
      'kp-yellow':       '#F8DA08',
      'kp-gray-bg':      '#F7F7F7',
      'kp-gray-border':  '#EEEEEE',
      'kp-gray-text':    '#666666',
      'kp-black':        '#1A1A1A',
      'kp-green':        '#2E7D32',
      'kp-red':          '#D32F2F',
      'kp-amber':        '#F57F17',
    },
    fontFamily: {
      sans: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
      sinhala: ['"Noto Sans Sinhala"', '"Helvetica Neue"', 'sans-serif'],
    },
  }
}
```

### 13.4 Typography

```css
/* Primary stack */
font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;

/* Sinhala */
font-family: 'Noto Sans Sinhala', sans-serif;
/* Google Fonts: ?family=Noto+Sans+Sinhala:wght@400;600 */

/* Prices and counts */
font-variant-numeric: tabular-nums;
```

| Role             | Size | Weight | Usage                         |
| ---------------- | ---- | ------ | ----------------------------- |
| `display`        | 28px | 700    | Hero, welcome screen          |
| `heading-1`      | 22px | 700    | Section titles                |
| `heading-2`      | 18px | 600    | Card titles                   |
| `heading-3`      | 15px | 600    | Product names                 |
| `body`           | 14px | 400    | Descriptions, chat text       |
| `small`          | 12px | 400    | Badges, metadata              |
| `price`          | 16px | 700    | Product prices — `#402970`    |
| `price-original` | 13px | 400    | Struck-through original price |

Sinhala-specific: `font-size: 15px min`, `line-height: 1.8`.

### 13.5 Component patterns

#### Product card

```
┌──────────────────────┐
│   [Product image]    │  aspect-ratio 1/1, object-fit cover, lazy-loaded
│   330×330px CDN      │
├──────────────────────┤
│  [Best Seller] badge │  bg #402970, white text, 11px, pill
│  Product name        │  14px, 600, 2-line clamp, #1A1A1A
│  LKR 2,499           │  16px, 700, #402970
│  ~~LKR 2,999~~       │  13px, #666, line-through
│  [Add to Cart]       │  full-width, bg #F8DA08, text #1A1A1A
└──────────────────────┘
```

Background `#FFFFFF` · Border `1px solid #EEEEEE` · Radius `8px` · Padding `12px`
Hover: `box-shadow: 0 4px 12px rgba(64,41,112,0.12)`
CDN: `https://static2.kapruka.com/product-image/width=330,quality=93,f=auto/{path}`

#### Buttons

```css
/* Primary CTA — yellow, dark text always */
.btn-primary {
  background: #f8da08;
  color: #1a1a1a;
  border: none;
  border-radius: 6px;
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 700;
}
.btn-primary:hover {
  background: #e6c900;
}

/* Secondary */
.btn-secondary {
  background: white;
  color: #402970;
  border: 1.5px solid #402970;
  border-radius: 6px;
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 600;
}
.btn-secondary:hover {
  background: #f5f0ff;
}

/* Ghost / chips */
.btn-ghost {
  background: #f7f7f7;
  color: #402970;
  border: 1px solid #eeeeee;
  border-radius: 20px;
  padding: 8px 16px;
  font-size: 13px;
}
```

#### Chat input

```css
.chat-input-container {
  background: white;
  border-top: 1px solid #eeeeee;
  padding: 12px 16px;
  display: flex;
  gap: 8px;
}
.chat-input {
  flex: 1;
  border: 1px solid #eeeeee;
  border-radius: 24px;
  padding: 10px 16px;
  font-size: 14px;
}
.chat-input:focus {
  border-color: #402970;
  box-shadow: 0 0 0 2px rgba(64, 41, 112, 0.15);
}
.chat-send-btn {
  background: #402970;
  color: white; /* 8.3:1 contrast ✓ */
  border: none;
  border-radius: 50%;
  width: 40px;
  height: 40px;
}
.chat-send-btn:hover {
  background: #2e1d52;
}
```

#### Delivery status

```
✓ Confirmed — green pill + "LKR 350 · Colombo · 12 Jun"
⚠ Perishable — amber banner + "Same-day delivery required"
✗ Not available — grey pill + "Not delivered to this city"
```

#### Carousel dots

Active: `#402970` · Inactive: `#EEEEEE`

### 13.6 Image CDN

```
https://static2.kapruka.com/product-image/width={w},quality={q},f=auto/{path}
```

Thumbnail `width=120` · Card `width=330,quality=93` · Detail `width=600,quality=95`
Always include `f=auto` for WebP delivery.

### 13.7 Design rules

**Do:** Purple header → white card grid → yellow Add to Cart → purple dots. This is the exact visual language judges see daily on Kapruka.

**Don't:** Red as primary action colour · Blue/purple AI gradients · White text on yellow · Dark mode default · Non-Helvetica fonts.

### 13.8 System prompt assembly — wiring all constants

All persona constants must be included in `buildSystemPrompt()`. The order matters — grounding rules should come before interaction design so the LLM processes hard constraints before soft tone guidance.

```typescript
// app/api/chat/route.ts
import {
  KALPA_PERSONA,
  KALPA_SCOPE_BOUNDARY,
  KALPA_GROUNDING_RULES,
  KALPA_INTERACTION_DESIGN,
} from '@/lib/agent-persona'

const buildSystemPrompt = (session: ShoppingSession): string =>
  `
${KALPA_PERSONA}

${KALPA_SCOPE_BOUNDARY}

${KALPA_GROUNDING_RULES}

${KALPA_INTERACTION_DESIGN}

## Current shopping session
Phase: ${session.phase}
${cartSummaryForPrompt(session)}
${session.delivery ? `Delivery: ${sanitiseForPrompt(session.delivery.city)} on ${session.delivery.date}` : ''}
${session.recipient ? `<recipient_name>${sanitiseForPrompt(session.recipient.name)}</recipient_name>` : ''}
${session.gift_message ? `<gift_message>${sanitiseForPrompt(session.gift_message)}</gift_message>` : ''}

## Phase guidance
${PHASE_GUIDANCE[session.phase]}
`.trim()
```

---

### 13.9 Ideal judge demo path

The challenge brief says judges evaluate "how it feels." Most judges will open the URL and click randomly. A deliberate 3-minute demo path that hits every scoring criterion is worth defining — share this with anyone testing the agent before submission.

**The path that hits all 100pts in order:**

```
1. Open URL → Welcome screen with wishing tree copy (polish)
2. Tap chip: "Find a birthday cake for my dad in Kandy" (usefulness)
3. ProductCarousel renders with real cake images (visual richness)
4. Tap "compare" on two cakes → CompareCard side by side (creativity)
5. Add cake → Kalpa asks "What would you like on it?" → type "Happy Birthday Thaththa!" (creativity + personality)
6. Say "I need this delivered tomorrow" → delivery urgency mode (creativity)
7. DeliveryStatus confirms Kandy delivery with rate (end-to-end)
8. Proceed through sender → gift → confirm (end-to-end)
9. Say "confirm" → PayNowButton appears with 60-min countdown (end-to-end)
10. Refresh → session restores with restore banner (polish)
11. Say "start over" → clean welcome screen (polish)
12. Type in Sinhala: "ගෙදරට කේක් එකක් ඕනෙ" → Kalpa responds in Sinhala (bonus)
```

This path demonstrates: visual richness, personality, usefulness, end-to-end checkout, creativity (icing text + urgency + comparison), session persistence, Sinhala support — all in 3 minutes.

---

_Document version 2.6 — Kapruka Agent Challenge 2026_
_Sections: architecture · security · session persistence · voice input · off-topic guard · interaction design · grounding & hallucination prevention · creativity (feasibility-verified) · production-readiness · uptime · system prompt assembly · demo narrative · design · build sequence · risk register_
_API schema verified against live mcp.kapruka.com tool definitions — June 2026_
_Colours verified by direct human inspection of kapruka.com — June 2026_
