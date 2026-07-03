# Kalpa AI Shopping Agent — UI Design Guidelines

**For:** Lovable AI design generation
**Product:** Kalpa — Kapruka's AI shopping guide
**Platform:** Full-screen web app (desktop + mobile)
**Design goal:** A polished, immersive shopping experience that feels like a natural extension of Kapruka.com — not a generic AI chatbot

---

## CRITICAL RULES — Read first

These apply everywhere without exception:

1. **Yellow buttons ALWAYS use dark text** — `#F8DA08` background with `#1A1A1A` text. Never white text on yellow. WCAG contrast ratio is ~10:1 with dark text vs ~1.9:1 with white (fails accessibility).
2. **Purple is the primary brand colour** — `#402970`. Used for: header background, active states, price text, send button, active carousel dots.
3. **No generic AI aesthetics** — no blue gradients, no teal accents, no dark mode default, no chat-bubble-only layout. This must feel like Kapruka, not ChatGPT.
4. **Products are always visual** — search results are always rendered as image cards in a horizontal scroll, never as text lists or bullet points.
5. **Touch targets minimum 44px** — every button, chip, and interactive element must be at least 44px tall.
6. **Star ratings are conditional** — the `rating` field can be `null` (no rating) OR a number (0–5). When `null`: show nothing, no empty stars, no placeholder. When a number: show filled yellow stars (`#F8DA08`) up to that value. Never show stars when rating is null — this is the common case for cakes, flowers, and perishables.

---

## The First Screen — WelcomeScreen (Priority: Design this first)

This is the **first thing every judge sees**. It must be warm, on-brand, and instantly inviting. The wishing-tree reference is the single most important piece of copy in the entire app.

**Layout:** Full-screen centred, `display: flex`, `flex-direction: column`, `align-items: center`, `justify-content: center`, `gap: 16px`, `padding: 40px 20px`.

```
┌─────────────────────────────────────────────┐
│                                             │
│                    🌳                        │  ← 48px emoji, centred
│                                             │
│              Hi, I'm Kalpa                   │  ← 22px, weight 700, #1A1A1A
│                                             │
│   Kapruka means "wishing tree" in           │  ← 15px, #666666
│   Sinhala — a tree that grants what         │    max-width: 360px
│   you wish for. That's what I'm here        │    line-height: 1.6, centred
│   to do.                                    │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │ Find a birthday cake for my dad 🎂   │   │  ← Prompt chip
│  └──────────────────────────────────────┘   │
│  ┌──────────────────────────────────────┐   │
│  │ I have LKR 3000 for a gift — help!   │   │  ← Prompt chip
│  └──────────────────────────────────────┘   │
│  ┌──────────────────────────────────────┐   │
│  │ I need flowers delivered tomorrow    │   │  ← Prompt chip
│  └──────────────────────────────────────┘   │
│  ┌──────────────────────────────────────┐   │
│  │ Track my order                       │   │  ← Prompt chip
│  └──────────────────────────────────────┘   │
│                                             │
└─────────────────────────────────────────────┘
```

### Prompt chips — exact spec

Each chip is a tappable button. Tapping it immediately sends that text as a user message to Kalpa — it populates the chat, no typing required.

**Visual style:**

- `background: #FFFFFF`
- `color: #402970`
- `border: 1.5px solid #402970` — stronger border makes chips feel like genuine invitations, not muted tags
- `border-radius: 20px`
- `padding: 10px 20px`
- `font-size: 13px`, `font-weight: 500`
- `cursor: pointer`
- Min height: `44px` (touch target)
- Hover: `background: #f0ebff`, `border-color: #2E1D52`
- Active/tap: `transform: scale(0.97)`, `background: #ede4ff`
- Focus-visible: `outline: 2px solid #402970`, `outline-offset: 2px`

**Chip layout:**

- Chips wrap in a flex row (`flex-wrap: wrap`, `justify-content: center`, `gap: 8px`, `max-width: 480px`)
- On mobile chips stack vertically, full-width (easier to tap)

**Exact chip text (use these exactly — they demonstrate every major feature):**

1. `"Find a birthday cake for my dad in Kandy 🎂"` — triggers search + delivery check
2. `"I have LKR 3000 for a gift — what do you suggest?"` — triggers budget bundle
3. `"I need flowers delivered tomorrow"` — triggers urgency mode
4. `"Track my order"` — triggers order tracking

**What NOT to do on the welcome screen:**

- No generic "Hello! How can I help you today?" copy
- No list of features or capabilities
- No logo/branding beyond the 🌳 and "Kalpa" name
- No input field placeholder text that says "Ask me anything" — the placeholder should say "What are you looking for today?"

---

## Brand Identity

| Property      | Value                                                                       |
| ------------- | --------------------------------------------------------------------------- |
| Agent name    | **Kalpa**                                                                   |
| Brand meaning | "Kapruka" = "wishing tree" in Sinhala — a mythical tree that grants desires |
| Tagline       | "Your Kapruka Shopping Guide"                                               |
| Personality   | Warm, witty, confident — like a knowledgeable friend who shops for you      |
| Logo source   | `https://www.kapruka.com/static/image/logo.jpg?v2`                          |
| Favicon       | `https://www.kapruka.com/static/icons/favicon-96x96_1.png?v4`               |

---

## Visual Design Direction — Claude Desktop level polish

The design must feel like a **premium productivity tool**, not a consumer chatbot widget. Reference: Claude Desktop, Linear, Notion. Clean, spacious, intentional.

**Typography hierarchy is strict:**

- One display size per screen maximum
- Body text always `14px` — never smaller than `12px` for any readable text
- Generous line-height (`1.5–1.6`) for readability
- No decorative fonts — Helvetica Neue only

**Spacing system (8px grid):**

- `4px` — tight internal spacing (badge padding, icon gaps)
- `8px` — small gaps (between elements in a row)
- `12px` — standard component padding
- `16px` — section padding, card padding
- `20px` — page-level padding
- `24px` — between major sections

**Depth and shadow — use sparingly:**

- Cards at rest: no shadow, only `border: 1px solid #EEEEEE`
- Cards on hover: `box-shadow: 0 4px 12px rgba(64,41,112,0.12)` (purple-tinted, not grey)
- Floating elements (FloatingCartPill, RestoreBanner): `box-shadow: 0 4px 16px rgba(64,41,112,0.2)`
- Modals/drawers: `box-shadow: -4px 0 24px rgba(0,0,0,0.08)` (for drawer), scrim behind
- No heavy drop shadows, no neumorphism, no glassmorphism

**Border radius system:**

- Cards: `8px`
- Buttons: `6px`
- Pills/chips: `99px` (fully rounded)
- Input fields: `24px` (chat input) or `6px` (form inputs)
- Modals: `12px`
- Bottom sheet: `16px 16px 0 0` (top rounded only)

**Colour usage discipline:**

- `#402970` purple: header only, interactive states, price text — never for large background blocks below the header
- `#F8DA08` yellow: CTAs only — Add to Cart, Pay Now — never decorative
- `#F7F7F7` light grey: only for backgrounds and loading states — never for text areas
- White `#FFFFFF`: all surfaces — cards, sidebar, input backgrounds

---

## Colour Palette

All colours are verified by direct inspection of kapruka.com (June 2026).

### Primary colours

| Token            | Hex       | Usage                                                                |
| ---------------- | --------- | -------------------------------------------------------------------- |
| **Purple**       | `#402970` | Header background, send button, active dots, price text, focus rings |
| **Purple dark**  | `#2E1D52` | Button hover, pressed states                                         |
| **Purple light** | `#6B4FA8` | Accent highlights                                                    |
| **Yellow**       | `#F8DA08` | ALL primary CTA buttons (Add to Cart, Pay Now, Send)                 |
| **White**        | `#FFFFFF` | Page background, card surfaces, text on purple                       |

### Neutrals

| Token           | Hex       | Usage                                          |
| --------------- | --------- | ---------------------------------------------- |
| Gray background | `#F7F7F7` | Page sections, skeleton shimmer                |
| Gray border     | `#EEEEEE` | Card borders, dividers, inactive carousel dots |
| Gray text       | `#666666` | Secondary text, hints, metadata                |
| Black           | `#1A1A1A` | Primary text, button text on yellow            |

### Semantic colours

| Token       | Hex       | Usage                              |
| ----------- | --------- | ---------------------------------- |
| Green       | `#2E7D32` | In-stock badge, delivery confirmed |
| Red         | `#D32F2F` | Sold out, error states             |
| Amber       | `#F57F17` | Perishable warning (cakes/flowers) |
| Amber light | `#FFFDE7` | Warning background                 |

---

## Typography

| Role           | Size    | Weight  | Colour    | Notes                                                  |
| -------------- | ------- | ------- | --------- | ------------------------------------------------------ |
| Display (hero) | 22px    | 700     | `#1A1A1A` | Welcome screen title                                   |
| Heading        | 18px    | 600     | `#1A1A1A` | Section titles                                         |
| Product name   | 13px    | 600     | `#1A1A1A` | 2-line clamp, ellipsis on overflow                     |
| Body text      | 14px    | 400     | `#1A1A1A` | Chat messages, descriptions                            |
| Small          | 12px    | 400     | `#666666` | Badges, metadata, timestamps                           |
| Price          | 15–16px | 700     | `#402970` | Product prices always in purple                        |
| Compare price  | 12px    | 400     | `#666666` | Struck through, shown next to price                    |
| Sinhala        | 15px    | 400/600 | `#1A1A1A` | `font-family: 'Noto Sans Sinhala'`, `line-height: 1.8` |

**Font stack:** `"Helvetica Neue", Helvetica, Arial, sans-serif`
**Sinhala font:** `"Noto Sans Sinhala"` — Google Fonts, weight 400 and 600

---

## App Shell Layout

The entire app is one full-screen layout. No navigation menu, no sidebar navigation, no multi-page routing.

```
┌──────────────────────────────────────────────────────┐
│  AgentHeader (purple)                                 │  ← 56px: 🌳 Kalpa | phase | lang | start over | cart
├──────────────────────────────────────────────────────┤
│                                                      │
│              Chat Thread (full width)                │  ← No persistent sidebar
│           scrollable, flex-1, padding 16px           │    Cart is a floating pill + drawer
│                                                      │
│                                                      │
│                                      ┌────────────┐  │
│                                      │ 🛒 2 · 7k ›│  │  ← FloatingCartPill
│                                      └────────────┘  │    Fixed bottom-right
├──────────────────────────────────────────────────────┤
│  ChatInput (fixed bottom, white bg, border-top)      │
└──────────────────────────────────────────────────────┘
```

When FloatingCartPill is tapped → CartDrawer slides in from right (desktop) or slides up as bottom sheet (mobile):

```
Desktop CartDrawer:                        Mobile CartDrawer (bottom sheet):
┌──────────────────┐                       ┌─────────────────────────────────┐
│  Cart (2)   [✕] │ ← slides from right   │ ─── (drag handle)               │
├──────────────────┤   over scrim          ├─────────────────────────────────┤
│  [items...]      │   width: 320px        │  Cart (2)                  [✕]  │
│                  │   full height         │  [items...]                     │
│                  │                       │  (height: 70vh max)             │
│  Total  LKR 7k   │                       │  Total  LKR 7,000               │
│  [Phase CTA]     │                       │  [Phase CTA]                    │
└──────────────────┘                       └─────────────────────────────────┘
```

**Mobile (≤640px) — full layout:**

```
┌─────────────────────────────────┐
│        AgentHeader               │  ← 56px, purple, lang selector condensed
├─────────────────────────────────┤
│                                 │
│         Chat Thread             │  ← Full width, no sidebar
│                                 │
│                 ┌─────────────┐ │
│                 │ 🛒 2 · 7k › │ │  ← FloatingCartPill, centred bottom
│                 └─────────────┘ │
├─────────────────────────────────┤
│           ChatInput              │  ← Full width, fixed bottom
└─────────────────────────────────┘
```

---

## Components

Each component is described with: what it looks like, what it contains, all states, and Lovable-specific design notes.

---

### 0. LanguageSelector (always visible in header)

**Purpose:** Lets the user switch the UI language at any time. Selection is embedded into every prompt sent to Kalpa — the agent responds in the selected language automatically.

**Three languages:** English, සිංහල (Sinhala), தமிழ் (Tamil)

**Placement:** Right side of the AgentHeader, before the Start Over button.

```
┌──────────────────────────────────────────────────────────┐
│  🌳 Kalpa   [Browsing]    [EN | සිං | தமி]  [Start Over]  [🛒2] │
└──────────────────────────────────────────────────────────┘
```

**Visual spec:**

- Three pill buttons grouped together with `border: 1px solid rgba(255,255,255,0.3)`
- Active language: `background: rgba(255,255,255,0.25)`, `color: white`, `font-weight: 600`
- Inactive language: `background: transparent`, `color: rgba(255,255,255,0.6)`, `font-weight: 400`
- `border-radius: 99px` on the group container
- `font-size: 11px`
- Each button min `36px` wide, `28px` tall (slightly smaller than 44px — acceptable for a toggle in a header)
- Transition: `background 0.15s`, `color 0.15s`

**Language labels (use native script, not English names):**

- English: `EN`
- Sinhala: `සිං` (abbreviated Sinhala script)
- Tamil: `தமி` (abbreviated Tamil script)

**Behaviour:**

- Persists in `sessionStorage` (survives refresh)
- Changing language: all UI static text immediately switches (button labels, placeholder text, phase pill, error messages, CTA hints in cart)
- Injected into every API call: `body: { session, language: 'en' | 'si' | 'ta' }` — Kalpa responds in the selected language
- Sinhala selected: ChatInput switches to `font-family: 'Noto Sans Sinhala'`, voice recognition uses `si-LK`
- Tamil selected: ChatInput uses standard Tamil font (system font usually sufficient), voice recognition uses `ta-LK`

**UI text translations for static elements:**

| Element          | English                   | Sinhala     | Tamil               |
| ---------------- | ------------------------- | ----------- | ------------------- |
| Phase: browsing  | Browsing                  | බ්‍රවුස්    | உலாவல்              |
| Phase: cart      | In Cart                   | කාට්ටුව     | கார்ட்டில்          |
| Phase: ordered   | Order Placed              | ඇණවුම්      | ஆர்டர்              |
| Start Over       | Start Over                | නැවත        | மீண்டும்            |
| Add to Cart      | Add to Cart               | කාට්ටුවට    | கார்ட்டில்          |
| Pay now          | Pay now                   | ගෙවන්න      | இப்போது             |
| Chat placeholder | What are you looking for? | ඔබ සොයන්නේ? | என்ன தேடுகிறீர்கள்? |

---

### 1. AgentHeader

**Purpose:** Top navigation bar. Always visible. Provides session context and key actions.

**Layout:** Horizontal bar, `height: 56px`, `background: #402970`, `padding: 0 20px`.

**Left side:**

- 🌳 emoji avatar (24px)
- "Kalpa" text (16px, weight 600, white)

**Centre:**

- Phase pill — shows current checkout state
  - Text: `Browsing` / `In Cart` / `Checking Delivery` / `Checkout` / `Order Placed`
  - Style: `background: rgba(255,255,255,0.15)`, white text, `border-radius: 99px`, `padding: 3px 10px`, `font-size: 11px`

**Right side (left to right — exact order):**

1. LanguageSelector pill group `[EN | සිං | தமி]` — spec in Component 0
2. "Start Over" text button — `color: rgba(255,255,255,0.7)`, `font-size: 12px`, hover: `color: white`. Always visible. `min-width: 44px`, `min-height: 44px` touch target (use padding to expand the tap area without enlarging visual text).
3. Cart icon button — shopping cart SVG, white, 20×20px icon, `min-width: 44px`, `min-height: 44px` touch area
   - Cart badge: `position: absolute`, `top: 2px`, `right: 2px`, `background: #F8DA08`, `color: #1A1A1A`, `font-size: 10px`, `font-weight: 700`, `width: 16px`, `height: 16px`, `border-radius: 50%`. Hidden (`display: none`) when cart is empty.

**Mobile header (≤640px):** LanguageSelector condenses to a single abbreviated label (shows active language only, e.g. "EN ▾") with a tap-to-switch dropdown. Saves header width.

**States:**

- Cart badge hidden when cart is empty
- Phase pill text changes as user progresses
- "Start Over" always visible
- LanguageSelector always visible — never hidden

---

### 2. Chat Thread — WhatsApp-style message experience

**Design philosophy:** Users should feel like they are having a familiar messaging conversation. The chat thread follows WhatsApp's proven visual language closely — users don't have to learn a new interaction model.

**Purpose:** The scrollable conversation area. Contains all messages.

**Layout:** `flex-direction: column`, `gap: 12px`, `padding: 16px 20px 24px`, scrollable vertically, `scroll-behavior: smooth`.

**Message alignment:**

- User messages: right-aligned (`justify-content: flex-end`)
- Agent messages/components: left-aligned (`justify-content: flex-start`)

**WhatsApp-style conventions applied:**

| Feature                 | WhatsApp pattern                 | Kalpa implementation                                                                                                                                                                                                 |
| ----------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User message position   | Right-aligned, coloured bubble   | Right, `#402970` purple bubble                                                                                                                                                                                       |
| Agent message position  | Left-aligned, white/light bubble | Left, plain text — no bubble (cleaner for rich content)                                                                                                                                                              |
| Message tail            | Pointed corner on the chat-side  | `border-radius: 18px 18px 4px 18px` on user bubble (bottom-right flattened)                                                                                                                                          |
| Read receipts           | Double tick                      | Not needed — agent always reads                                                                                                                                                                                      |
| Timestamp               | Subtle, below message            | 11px, `#888`, right-aligned below each exchange (show time only, not date unless day changed)                                                                                                                        |
| Message grouping        | Consecutive messages grouped     | Messages from same sender within 60s: no repeated avatar, tighter spacing `gap: 4px`                                                                                                                                 |
| New day separator       | Centred date chip                | e.g. `─── Today ───` in `#888`, 11px, centred, `background: #F7F7F7`, `border-radius: 99px`, `padding: 3px 12px`                                                                                                     |
| Send on Enter           | Enter sends                      | Enter sends; Shift+Enter adds newline                                                                                                                                                                                |
| Scroll position         | Auto-scrolls to latest           | Smooth auto-scroll on new message; manual scroll locks auto-scroll                                                                                                                                                   |
| Scroll-to-bottom button | Appears when scrolled up         | Floating `↓` button `position: fixed`, `bottom: 80px`, `right: 16px` when not at bottom AND FloatingCartPill is not visible (cart empty). When cart has items, `right: 68px` to avoid overlap with FloatingCartPill. |

**User message bubble — single canonical spec:**

- `background: #402970`, `color: white`
- `border-radius: 18px 18px 4px 18px` (bottom-right flattened — WhatsApp tail toward user)
- `padding: 10px 14px`, `max-width: 72%`, `font-size: 14px`, `line-height: 1.5`
- Timestamp: `11px`, `color: rgba(255,255,255,0.65)`, inside bubble, `text-align: right`, shown below message text

**Agent message style — single canonical spec:**

- No bubble background — Kalpa's text and rich components flow naturally left-aligned
- Text: `font-size: 14px`, `color: #1A1A1A`, `max-width: 680px` (applies to text parts ONLY — rich components like ProductCarousel, CompareCard, BudgetBundleCard are NOT capped at 680px and extend to their natural width)
- Sinhala text: `font-family: 'Noto Sans Sinhala'`, `font-size: 15px`, `line-height: 1.8`
- Timestamp: `11px`, `#888`, below the last element of the response, `text-align: right`
- Agent avatar: small 🌳 emoji (20×20px in a 24×24px purple circle), shown only on first message in a group; hidden for consecutive messages from same sender

**Typing indicator (while Kalpa is thinking):**

- Three dots, `width: 8px`, `height: 8px`, `border-radius: 50%`, `background: #402970`
- Staggered bounce animation: scale from 0.8→1.1→0.8, `opacity: 0.3→1→0.3`, 1.2s cycle
- Dot 2: delay 0.2s, Dot 3: delay 0.4s
- Shown in a light bubble: `background: #F7F7F7`, `border-radius: 18px 18px 18px 4px`, `padding: 10px 14px`

---

### 3. ProductCarousel

**Purpose:** Shows search results as horizontal-scroll product cards. This is the most visually important component — directly scores "visual richness" (20pts).

**Trigger:** Appears after `kapruka_search_products` or `kapruka_get_product` tool call.

**Layout:** Horizontal flex row, `gap: 12px`, `overflow-x: auto`, `-webkit-overflow-scrolling: touch` (iOS momentum scroll), `scroll-snap-type: x mandatory` (snaps to card boundaries), thin scrollbar (`scrollbar-width: thin`, `scrollbar-color: #EEEEEE transparent`). Cards do NOT wrap.

**Product Card (180px wide):**

```
┌───────────────────┐
│                   │  ← Image: aspect-ratio 1:1, object-fit cover
│   [Product img]   │    background: #F7F7F7 while loading
│                   │    Lazy loaded from Kapruka CDN
├───────────────────┤
│ [Badge]           │  ← Small pill badge (see badge spec below)
│ Product name      │  ← 13px, weight 600, #1A1A1A, 2-line clamp
│ LKR 2,499         │  ← 15px, weight 700, #402970 (purple)
│ ~~LKR 2,999~~     │  ← 12px, #666, line-through. Only if compare price exists.
│ ★★★★☆ (4.0)      │  ← ONLY shown when rating !== null. See rating spec below.
└───────────────────┤
│  [Add to Cart]    │  ← Full-width button inside card footer
└───────────────────┘
```

**Card details:**

- `width: 180px`, `border: 1px solid #EEEEEE`, `border-radius: 8px`, `background: #FFFFFF`
- Hover: `box-shadow: 0 4px 12px rgba(64,41,112,0.12)`
- Image CDN format: `https://static2.kapruka.com/product-image/width=330,quality=93,f=auto/{path}`

**Badges (shown in top-left of card body):**

| State            | Text        | Background | Text colour |
| ---------------- | ----------- | ---------- | ----------- |
| In stock, normal | "In Stock"  | `#2E7D32`  | white       |
| Low stock        | "Low Stock" | `#402970`  | white       |
| Out of stock     | "Sold Out"  | `#888888`  | white       |

**Rating — conditional display:**

The `rating` field from the API is either `null` or a number (0–5).

| `rating` value | What to show                                                                    |
| -------------- | ------------------------------------------------------------------------------- |
| `null`         | Nothing — no stars, no placeholder, no empty outline stars. Row does not exist. |
| `0`            | Nothing — a 0 rating is meaningless to show                                     |
| `0.1` to `5.0` | Filled stars (yellow `#F8DA08`) + numeric value                                 |

When rating is shown:

- 5 star icons: filled up to `Math.round(rating)`, outline for remainder
- Filled star colour: `#F8DA08` (Kapruka yellow)
- Outline star colour: `#EEEEEE`
- Numeric value beside stars: e.g. `(4.2)`, `font-size: 11px`, `color: #666`
- Star size: 12px
- No separate review count unless provided by API

**The most common case is `null`** — cakes, flowers, and most gift items have no rating. Design the card so it looks complete and balanced when the rating row is absent. The card should NOT have an empty gap where stars would go.

**Add to Cart button:**

- `background: #F8DA08`, `color: #1A1A1A` ← DARK TEXT ALWAYS
- `font-weight: 700`, `font-size: 13px`, `border-radius: 6px`
- Full width of card footer area
- **DISABLED** (opacity 0.4, not clickable) when `in_stock: false`
- Hover: `background: #e6c900`

**singleProduct mode:** Same card design but no horizontal scroll container — card renders alone, slightly wider (max 240px).

**Product Skeleton (loading state):**

Shown BEFORE results arrive, 3 cards side by side:

```
┌───────────────────┐
│  [shimmer block]  │  ← 180px tall, full width
│                   │
│                   │
├───────────────────┤
│ [shimmer line]    │  ← 80% width, 13px height
│ [shimmer line]    │  ← 50% width, 13px height
│ [shimmer button]  │  ← full width, 36px height
└───────────────────┘
```

Shimmer animation: `background: linear-gradient(90deg, #EEEEEE 25%, #F7F7F7 50%, #EEEEEE 75%)`, sweeps left to right, 1.4s cycle.

---

### 4. CompareCard

**Purpose:** Side-by-side comparison of two products. Appears when user says "compare these two."

**Layout:** 2-column CSS grid, `gap: 12px`, `max-width: 420px`.

```
┌──────────────┬──────────────┐
│  Product A   │  Product B   │
│   [image]    │   [image]    │  ← aspect-ratio 4:3, object-fit cover
├──────────────┼──────────────┤
│ Name         │ Name         │  ← 12px, weight 600
│ LKR 4,200    │ LKR 3,800    │  ← 14px, weight 700, #402970
├──────────────┼──────────────┤
│ Weight: 1.1kg│ Weight: 0.9kg│  ← Label: #666, Value: #1A1A1A, 11px
│ Vendor: X    │ Vendor: Y    │
│ Stock: Low   │ Stock: High  │
├──────────────┼──────────────┤
│ [Add to Cart]│ [Add to Cart]│  ← Yellow button, dark text
└──────────────┴──────────────┘
```

**Rating row in CompareCard:** Show only when `rating !== null && rating > 0`. Use the same star rendering as ProductCarousel. When null or 0, omit the row entirely — do not show a placeholder or "No rating" text.

**Mobile:** Stacks to single column (1fr grid).

---

### 5. DeliveryStatus

**Purpose:** Shows delivery availability result after checking a city and date.

**State 1 — Available:**

```
┌─────────────────────────────────────────┐  ← background: #E8F5E9 (light green)
│  ✓ Delivery confirmed   [green pill]    │
│  LKR 300 · Colombo 03 · 15 Jun          │  ← 12px, #444
└─────────────────────────────────────────┘
```

Green pill: `background: #2E7D32`, white, `border-radius: 99px`

**State 2 — Available + Perishable warning:**

```
┌─────────────────────────────────────────┐
│  ✓ Delivery confirmed   [green pill]    │
│  LKR 300 · Colombo 03 · 15 Jun          │
│  ⚠ This item is perishable. Same-day   │  ← background: #FFFDE7, text: #854F0B
│  or next-day delivery recommended.      │    12px, border-radius: 4px
└─────────────────────────────────────────┘
```

**State 3 — Unavailable:**

```
┌─────────────────────────────────────────┐  ← background: #F7F7F7, border: 1px #EEEEEE
│  ✗ Not available on 15 Jun  [grey pill] │
│  No slots on that date                  │  ← reason text, 12px
│  Next slot: 17 Jun   [Use this date →]  │  ← shown only if next_available_date exists
└─────────────────────────────────────────┘
```

Grey pill: `background: #888888`, white
"Use this date →" button: `btn-secondary btn-sm` style

---

### 6. CartSidebar

**Purpose:** Persistent cart panel showing all added items with quantity controls and delivery status.

**Desktop:** Fixed 300px right-side panel. Opens when first item added.
**Mobile:** Bottom sheet sliding up from bottom, `height: max 65vh`, `border-radius: 16px 16px 0 0`.

**Structure:**

```
┌─────────────────────────────────┐
│  Your cart (2)         [✕]      │  ← Header: 14px bold, close button
├─────────────────────────────────┤
│  [img] Product name    [−][1][+]│  ← Item row
│        LKR 4,200       [🗑]     │
│        ✓ Delivery confirmed     │  ← Green badge
├─────────────────────────────────┤
│  [img] Birthday Cake   [−][1][+]│
│        LKR 2,800       [🗑]     │
│  ⚠ Delivery not checked        │  ← Amber badge
│  ┌───────────────────────────┐  │
│  │ 🎂 What would you like    │  │  ← IcingTextInput (cake only)
│  │ written on the cake?       │  │
│  │ [________________] 0/120  │  │
│  │ [Add message] [No message] │  │
│  └───────────────────────────┘  │
├─────────────────────────────────┤
│  Total          LKR 7,000       │  ← Footer
│  [Phase-aware CTA hint text]    │  ← Changes per checkout phase
│  [Pay now →]                    │  ← Only shown when phase=ordered
└─────────────────────────────────┘
```

**Item row details:**

- Image: 52×52px, `border-radius: 6px`, `object-fit: cover`
- Name: 12px, bold, single line with ellipsis
- Price: 12px, bold, `#402970`
- Quantity buttons: 24×24px, `background: #F7F7F7`, `border: 1px solid #EEEEEE`, `border-radius: 4px`
- Delete button: 🗑 emoji or trash SVG, 24×24px, subtle

**Delivery badges:**

- `✓ Delivery confirmed` — `background: #E8F5E9`, `color: #2E7D32`, pill shape, 10px
- `⚠ Delivery not checked` — `background: #FFFDE7`, `color: #854F0B`, pill shape, 10px

**Real-time cart interaction — critical UX requirement:**

The cart must feel instant and tactile, like dropping items into a physical basket. Every interaction updates immediately without any loading state.

| Action                      | Animation                                                                                                     | System response                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Tap "Add to Cart"           | Button does `scale(0.95)` → bounce back, item count badge on FloatingCartPill increments with a pop animation | Session updates, next Kalpa prompt is aware of new cart contents |
| Tap `+` (quantity increase) | Number ticks up instantly, price recalculates in real-time                                                    | Session cart updated synchronously                               |
| Tap `−` (quantity decrease) | Number ticks down, if reaches 0: row fades out and slides up (collapse animation 200ms)                       | Item removed from session cart                                   |
| Tap 🗑 (delete)              | Row slides left, then collapses upward (200ms slide + 150ms collapse)                                         | Item removed, if cart empty: FloatingCartPill disappears         |
| Kalpa's next message        | Automatically aware of cart changes — "I see you have the Blueberry Cake in your cart…"                       | `session.cart` is passed in every API call body                  |

**FloatingCartPill animation on new item:**

- Scale `1 → 1.1 → 1` over 0.3s with ease-out (bounce feel)
- Brief yellow flash on the count badge (`background` pulses `#F8DA08 → #fff → #F8DA08`, 0.4s)

**Phase-aware CTA hints (bottom of drawer):**

| Phase      | Hint text                                             |
| ---------- | ----------------------------------------------------- |
| `cart`     | "Tell me your delivery city and date to continue"     |
| `delivery` | "Checking delivery options…"                          |
| `sender`   | "Just need your name and phone to place the order"    |
| `gift`     | "Want to add a gift message?"                         |
| `confirm`  | "Review the summary above and say 'confirm' to order" |
| `ordered`  | Shows Pay Now → button linking to checkout_url        |

**Empty cart state:**

- 🛒 emoji (32px)
- "Your cart is empty. Tell Kalpa what you're looking for!"
- Centered, `color: #666`

---

### 7. IcingTextInput

**Purpose:** Prompts for personalised text to be written on a cake. Appears inside CartSidebar for cake items.

**Trigger:** Shown when cart contains a cake item (`product.attributes.type === 'cakes'`) AND `item.icing_text` is `undefined`.

**Appearance:**

```
┌─────────────────────────────────────┐
│ 🎂 What would you like written on   │  ← 13px, #1A1A1A
│    "Blueberry Bliss Bento Cake"?    │
│                                     │
│ [_________________________________] │  ← Input, 14px
│                               0/120 │  ← Character counter, 11px, #888
│                                     │
│  [Add message]     [No message]     │
└─────────────────────────────────────┘
```

- Container: `background: #FFFDE7`, `border: 1px solid #F8DA08`, `border-radius: 8px`, `padding: 14px`
- Input: `<input type="text">` — SINGLE LINE only (not textarea). Cake icing text is always one short line. Full-width, `border: 1px solid #EEEEEE`, `border-radius: 6px`, `padding: 8px 12px`
- Input focus: `border-color: #402970`, `outline: 2px solid rgba(64,41,112,0.2)`, `outline-offset: 0`
- Input `maxLength={120}` — hard HTML attribute limit, user cannot type beyond 120 chars
- "Add message" button: `btn-primary` (yellow, dark text), disabled (`opacity: 0.4, pointer-events: none`) until `text.trim().length > 0`
- "No message" button: `btn-ghost`

**Character counter behaviour:**

- `0/120` when empty — `color: #888`
- `80/120` — `color: #888`
- `100/120` — `color: #F57F17` (amber warning)
- `115/120` to `120/120` — `color: #D32F2F` (red — approaching limit)
- At exactly `120`: counter shows `120/120` in red, input stops accepting characters
- Counter always visible — no hiding at 0

---

### 8. PayNowButton

**Purpose:** Shown after a successful order is placed. The most important CTA in the entire app.

**Layout:**

```
┌─────────────────────────────────────┐  ← border: 1.5px solid #402970
│  Order ref: ORD-20260520-7823       │  ← 13px, #666
│                       LKR 4,500 ▶  │  ← 18px, weight 700, #402970
├─────────────────────────────────────┤
│  Items: LKR 4,200  Delivery: LKR 300│  ← 12px, #666
│                                     │
│  ⏱ Price locked for 58:43 minutes  │  ← 12px, amber #854F0B, countdown
│                                     │
│  ┌─────────────────────────────┐   │
│  │       Pay now →             │   │  ← bg: #F8DA08, text: #1A1A1A, 15px, 700
│  └─────────────────────────────┘   │  ← Full width button, border-radius: 8px
└─────────────────────────────────────┘
```

- Card: `background: #FFFFFF`, `border: 1.5px solid #402970`, `border-radius: 10px`, `padding: 16px`, `max-width: 360px`
- Countdown: live countdown from order expiry. Changes colour to `#D32F2F` when <5 minutes remain.
- **Expired state:** Replace "Pay now →" button with: "This payment link has expired. Start a new order." in `#D32F2F`, 13px.
- "Pay now →" opens in new tab (`target="_blank"`)

---

### 8b. ProductDetailPopup (PayPal-style popup)

**Purpose:** Shows full product details without leaving the chat. Triggered by tapping a product card image or a "View details" link below the card.

**Design decision:** The PayPal-style popup (a `window.open()` or an in-app modal) is the right pattern. Opening a new browser tab loses the chat context entirely. The popup keeps the user in the flow.

**Recommended approach: in-app modal overlay** (not `window.open()`):

- Keeps full app state intact
- No popup blocker risk
- Can be dismissed with Escape key or clicking the scrim
- Feels more native than a browser popup

```
                    ┌─────────────────────────────────────────────┐
  Scrim behind →  │                                             │
  (rgba 0,0,0,0.5)│  [← Back]           Blueberry Bento Cake  [✕]│
                   ├─────────────────────────────────────────────┤
                   │  ┌────────────────────────────────────────┐ │
                   │  │  ‹  │        [Product image]       │  ›  │ │  ← Image gallery with arrows
                   │  │     │   (full-width, aspect 4:3)   │    │ │
                   │  └────────────────────────────────────────┘ │
                   │  ● ● ○ ○  (3 of 4)                           │  ← Dot indicators
                   │                                             │
                   │  Blueberry Bliss Bento Cheesecake           │  ← 18px, 700
                   │  LKR 4,200                    ~~LKR 5,000~~ │  ← Price + compare
                   │  ★★★★☆ (4.2) · Low Stock                   │  ← Rating (if present) + badge
                   │                                             │
                   │  ─── Details ─────────────────────────────  │
                   │  Weight: 1.11 kg                             │
                   │  Vendor: Kapruka Cakes                       │
                   │  Category: Cakes                             │
                   │  Ships internationally: Yes                  │
                   │                                             │
                   │  ─── Description ─────────────────────────  │
                   │  Indulge in the delicious blueberry...       │  ← Scrollable if long
                   │                                             │
                   │  ─── Variants ────────────────────────────  │
                   │  ○ Default (LKR 4,200)                       │  ← Radio buttons for variants
                   │                                             │
                   │  ┌─────────────────────────────────────┐   │
                   │  │         Add to Cart                  │   │  ← btn-primary, full-width
                   │  └─────────────────────────────────────┘   │
                   │                                             │
                   │  [View on Kapruka.com ↗]                    │  ← Small text link, opens real tab
                   └─────────────────────────────────────────────┘
```

**Modal specs:**

- Max width: `560px`, max height: `85vh`, `overflow: hidden` on the modal root (scroll is internal)
- `border-radius: 12px`, `background: #FFFFFF`
- Scrim: `background: rgba(0,0,0,0.5)`, click-to-close
- Escape key dismisses

**Internal scroll layout — sticky top + scrollable middle + sticky bottom:**

```
┌─────────────────────────────────────────────┐  ← modal root (no scroll)
│  [← Back] / [✕]  Product name (truncated)  │  ← sticky header, border-bottom
├─────────────────────────────────────────────┤
│  ↑                                          │
│  Image gallery (arrows + dots)              │  ← overflow-y: auto on this section
│  Price · badge · rating                     │
│  ──── Details ────                          │
│  Weight / Vendor / Category                 │
│  ──── Description ────                      │
│  Long text scrolls here...                  │
│  ──── Variants ────                         │
│  Radio buttons                              │
│  ↓                                          │
├─────────────────────────────────────────────┤
│  [View on Kapruka.com ↗]  [Add to Cart →]  │  ← sticky footer, border-top
└─────────────────────────────────────────────┘
```

- Sticky header: `position: sticky`, `top: 0`, `background: #FFFFFF`, `z-index: 1`, `padding: 14px 20px`, `border-bottom: 1px solid #EEEEEE`
- Scrollable content: `overflow-y: auto`, `padding: 16px 20px`, `-webkit-overflow-scrolling: touch`
- Sticky footer: `position: sticky`, `bottom: 0`, `background: #FFFFFF`, `padding: 14px 20px`, `border-top: 1px solid #EEEEEE`, `display: flex`, `gap: 12px`, `align-items: center`
- Image gallery: same arrow/swipe behaviour as product card, uses `images[]` from `kapruka_get_product`
- Description: `font-size: 14px`, `line-height: 1.6`, `color: #444`
- Variants: radio button group if `variants.length > 1`, pre-selects first variant
- "View on Kapruka.com ↗" — small text link `font-size: 13px`, `color: #402970`, opens `product.url` in new tab
- "Add to Cart →" — `btn-primary`, closes modal AND adds selected variant to cart

**Trigger:** "View details" link appears below every product card:

```
┌─────────────────┐
│ [product card]  │
│                 │
│ [Add to Cart]   │
└─────────────────┘
  [View details →]   ← 12px, #402970, underline on hover, outside the card
```

**Touch target fix:** The "View details →" text is 12px — too small to tap reliably on mobile. Apply `padding: 8px 0` to give it a 36px tap height (acceptable for a secondary link below a 44px button). Or embed it inside the card footer as a secondary row:

```
┌─────────────────────┐
│ [Add to Cart]       │  ← 44px
│ [View details →]    │  ← 36px with padding, same card border-radius at bottom
└─────────────────────┘
```

This keeps the tap target inside the card and eliminates the floating text below.

**Mobile:** Full-screen modal (`width: 100%`, `height: 100%`, `border-radius: 0`), with back arrow `←` instead of `✕`.

---

### 9. CategoryGrid

**Purpose:** Visual grid of Kapruka's product categories. Appears when user asks "what do you have?" or similar.

**Layout:** Wrapping grid, 3–4 columns on desktop, 2–3 on mobile.

```
┌──────────┐ ┌──────────┐ ┌──────────┐
│  🎂      │ │  🌸      │ │  🍫      │
│  Cakes   │ │  Flowers │ │Chocolates│
└──────────┘ └──────────┘ └──────────┘
┌──────────┐ ┌──────────┐ ┌──────────┐
│  🎁      │ │  🛒      │ │  📚      │
│ Gift Sets│ │ Grocery  │ │  Books   │
└──────────┘ └──────────┘ └──────────┘
```

- Each tile: `background: #F7F7F7`, `border: 1px solid #EEEEEE`, `border-radius: 8px`, `padding: 16px 12px`, centered content
- Category icon: emoji or simple icon, 24px
- Category name: 12px, weight 600, `#1A1A1A`
- Hover: `background: #f0ebff`, `border-color: #402970`
- Tap: sends "Show me products in [category]" as user message

---

### 10. CitySearchResult

**Purpose:** Shows matched delivery cities after user searches. User taps to select.

**Layout:** Horizontal wrapping chips.

```
[Colombo 01] [Colombo 02] [Colombo 03] [Colombo 04]
[Colombo 05]                                   (15 total)
```

Each chip:

- `btn-ghost` style: `background: #F7F7F7`, `border: 1px solid #EEEEEE`, `border-radius: 20px`, `padding: 8px 16px`, 13px, `color: #402970`
- Below chip (in smaller text): aliases — e.g. "also known as: Kolpity, Colpity"
- Hover: `background: #f0ebff`, `border-color: #402970`
- Tap: updates session city and sends "Deliver to [city]" as message
- "15 total" indicator if more cities matched than shown

---

### 11. OrderTracker

**Purpose:** Shows the delivery progress of an existing order.

```
┌─────────────────────────────────────┐
│  Order #VIMP34456CB2                │
│  Status: Order Confirmed ●          │  ← Status badge, #402970 pill
│                                     │
│  Recipient: Nimal Silva, Colombo 03 │  ← 12px, #666
│  Delivery: 12 Jun 2026              │
│  Total: LKR 4,500                   │
│                                     │
│  ── Progress ────────────────────── │
│  ● Order Received    10 Jun, 9:30am │  ← Purple dot = completed
│  ● Order Confirmed   10 Jun, 10:15am│
│  ○ Shipped           —              │  ← Grey dot + dashed = pending
│  ○ Delivered         —              │
│                                     │
│  Items:                             │
│  · Blueberry Bento Cake ×1  LKR 4,200│
│                                     │
│  [Reorder]                          │  ← btn-secondary
└─────────────────────────────────────┘
```

- `max-width: 400px`, `border: 1px solid #EEEEEE`, `border-radius: 8px`, `padding: 16px`
- Completed step dot: `background: #402970`, 10px circle
- Pending step dot: `background: #EEEEEE`, `border: 1px solid #CCCCCC`, 10px circle
- Step text: `font-size: 12px`, step name bold, timestamp in `#888`
- "Reorder" button: `btn-secondary`

---

### 12. BudgetBundleCard

**Purpose:** Shows a proposed bundle of products assembled to fit the user's budget.

```
┌──────────────────────────────────────────┐
│  🎁 Bundle for LKR 5,000                │  ← 14px bold
│                                          │
│  · Blueberry Bento Cake    LKR 2,800    │
│  · Java Love Bites          LKR 2,085    │
│  ────────────────────────────────────── │
│  Items total                LKR 4,885   │
│  Delivery (flat fee)          LKR 300    │
│  Total                      LKR 5,185   │  ← bold, #402970
│                                          │
│  ⚠ LKR 185 over budget                 │  ← shown when over budget, amber
│                                          │
│  [Add all to cart →]                    │  ← btn-primary (yellow, dark text)
└──────────────────────────────────────────┘
```

- `background: #FFFFFF`, `border: 1px solid #EEEEEE`, `border-radius: 8px`, `padding: 16px`, `max-width: 380px`
- "Over budget" warning: `background: #FFFDE7`, `color: #854F0B`, small pill
- "Add all to cart →" button: `btn-primary` full-width

---

### 13. ChatInput

**Purpose:** The message input bar. Always fixed at the bottom of the screen.

**Layout:** Horizontal flex row, `padding: 12px 16px`, `background: #FFFFFF`, `border-top: 1px solid #EEEEEE`.

```
┌─────────────────────────────────────────────┐
│ [🎤]  [What are you looking for today? ___] [↑] │
└─────────────────────────────────────────────┘
  mic    text input (flex-1)                 send
```

**Text input:**

- `border: 1px solid #EEEEEE`, `border-radius: 24px`, `padding: 10px 16px`
- Focus: `border-color: #402970`, soft purple glow `box-shadow: 0 0 0 2px rgba(64,41,112,0.15)`
- `font-size: 14px` desktop, `font-size: 16px` mobile (prevents iOS auto-zoom)
- Placeholder changes with checkout phase:
  - `browsing`: "What are you looking for today?"
  - `delivery`: "Enter your city and delivery date…"
  - `sender`: "Your name and phone number…"
  - `gift`: "Add a gift message (or say skip)…"
  - `confirm`: "Say 'confirm' to place your order…"
  - `ordered`: "Track your order or continue shopping…"

**Send button:**

- `background: #402970`, white SVG arrow icon, `border-radius: 50%`, `width: 40px`, `height: 40px`
- Hover: `background: #2E1D52`
- Disabled (grey, opacity 0.4) when input is empty or agent is loading

**Mic button (shown on Chrome/Edge, HIDDEN on Firefox):**

- Idle: `background: #F7F7F7`, `border: 1px solid #EEEEEE`, `border-radius: 50%`, `width: 40px`, `height: 40px`, microphone SVG icon `color: #402970`
- Listening/active: `background: #402970`, white icon, pulsing ring animation
  - Animation: `box-shadow` expands from `0 0 0 0 rgba(64,41,112,0.4)` to `0 0 0 10px rgba(64,41,112,0)` then reset, 1.2s infinite
- Stop icon replaces mic icon when listening
- **Completely absent (not rendered)** on Firefox — no disabled/greyed state

---

### 14. ToolThinking (loading indicator)

**Purpose:** Shows what Kalpa is doing while a tool is running. Never shows generic "Loading…".

**Appearance:** Three animated purple dots + text label.

```
● ● ●  Searching the catalog…
```

- Dots: `width: 8px`, `height: 8px`, `border-radius: 50%`, `background: #402970`, staggered bounce
- Text: `font-size: 13px`, `color: #666666`, italic

**Text per tool:**

| Tool                           | Loading text                     |
| ------------------------------ | -------------------------------- |
| `kapruka_search_products`      | "Searching the catalog…"         |
| `kapruka_get_product`          | "Getting the details…"           |
| `kapruka_list_categories`      | "Browsing categories…"           |
| `kapruka_list_delivery_cities` | "Looking up cities…"             |
| `kapruka_check_delivery`       | "Checking delivery to [city]…"   |
| `kapruka_create_order`         | "Placing your order…"            |
| `kapruka_track_order`          | "Looking up your order…"         |
| Multiple tools in parallel     | "Checking a few things at once…" |

---

### 15. WelcomeScreen

**Purpose:** Shown on fresh session start. Full spec is at the top of this document — see "The First Screen — WelcomeScreen" section.

**Quick reference:**

- 🌳 48px emoji + "Hi, I'm Kalpa" (22px, 700)
- Wishing-tree subtitle (15px, `#666`, max-width 360px)
- 4 prompt chips — `btn-ghost` style, `border-radius: 20px`, each min 44px tall
- Chips wrap to multiple rows on desktop, stack vertically on mobile
- Tapping a chip sends it as a user message immediately

**The component is only shown when `messages.length === 0` (no conversation yet).** It disappears the moment the first message is sent and never comes back in the same session.

---

### 16. RestoreBanner

**Purpose:** Shown when a session is recovered from sessionStorage after a refresh. Tells the user their session is still active.

**Appearance:** Floating notification below the header.

```
┌──────────────────────────────────────────────────┐
│  🛒 Welcome back — your session has been restored   [Start fresh instead] │
└──────────────────────────────────────────────────┘
```

- `position: fixed`, `top: 64px` (below header), horizontally centred
- `background: #402970`, `color: #FFFFFF`, `border-radius: 8px`, `padding: 10px 20px`
- Soft shadow: `box-shadow: 0 4px 16px rgba(64,41,112,0.3)`
- Slide-down animation on appear: translate from 8px above, fade in, 0.3s
- Auto-dismisses after 4 seconds
- "Start fresh instead" button: small, `background: rgba(255,255,255,0.2)`, white text, `border: 1px solid rgba(255,255,255,0.4)`, `border-radius: 4px`
- **Full-width on mobile** (no centre alignment — fills screen width with 12px margin each side)

---

### 17. ErrorBoundary fallback

**Purpose:** Shown when a component crashes (e.g. unexpected MCP response shape). Prevents blank screens.

**Appearance:** Simple inline error state.

```
[  Something didn't load — try refreshing.  ]
```

- `background: #FCEBEB`, `color: #A32D2D`, `border-radius: 6px`, `padding: 12px 16px`, `font-size: 13px`
- Shown inline where the component would have been — does NOT block the entire screen
- Never shows technical error messages or stack traces

---

## Empty States

Three distinct empty states — each with specific copy:

### Zero search results

```
        🔍
Nothing found for that.
Try a different keyword or browse by category.
```

- Icon: 32px
- Text: 13px, `#666`, centred

### Empty cart (sidebar open with no items)

```
        🛒
Your cart is empty.
Tell Kalpa what you're looking for!
```

### Order confirmed (post-order state, CartSidebar)

```
        🎉
Order placed!
Tap Pay Now to complete.
```

- Text in `#2E7D32` green

---

## Badges

Used across multiple components:

| Badge          | Background | Text  | Shape                |
| -------------- | ---------- | ----- | -------------------- |
| "Best Seller"  | `#402970`  | white | `border-radius: 4px` |
| "Low Stock"    | `#402970`  | white | `border-radius: 4px` |
| "Sold Out"     | `#888888`  | white | `border-radius: 4px` |
| "In Stock"     | `#2E7D32`  | white | `border-radius: 4px` |
| "Perishable ⚠" | `#F57F17`  | white | `border-radius: 4px` |

All badges: `font-size: 11px`, `font-weight: 600`, `padding: 2px 7px`.

---

## Animations

**Motion system — orchestrated, not scattered:**

All animations are tied to one of three purposes: (1) loading feedback, (2) state change confirmation, (3) spatial orientation. Decorative animation is removed.

| Animation        | Purpose                           | Spec                                                                                |
| ---------------- | --------------------------------- | ----------------------------------------------------------------------------------- |
| Shimmer          | Loading feedback                  | `background` gradient sweeps left→right, 1.4s loop                                  |
| Typing bounce    | Loading feedback — Kalpa thinking | 3 dots scale 0.8→1.1→0.8, staggered 0.2s delays, 1.2s                               |
| Mic pulse        | State confirmation — recording    | `box-shadow` ring expands + fades, 1.2s loop                                        |
| Message slide-in | Spatial orientation — new message | `translateY(8px) → 0` + `opacity: 0 → 1`, 0.2s ease-out, fires on each new message  |
| Cart pill bounce | State confirmation — item added   | `scale(1 → 1.1 → 1)`, 0.3s ease-out                                                 |
| Slide down       | Spatial orientation — banner      | `translateY(-8px) → 0` + fade in, 0.3s ease                                         |
| Drawer slide-in  | Spatial orientation — cart open   | `translateX(100%) → 0` (desktop) or `translateY(100%) → 0` (mobile), 0.25s ease-out |
| Button active    | Tactile confirmation              | `scale(0.98)` on `:active`, 0.1s                                                    |
| Modal appear     | Spatial orientation — popup       | scrim `opacity: 0 → 0.5` + modal `scale(0.96 → 1) + opacity: 0 → 1`, 0.2s ease-out  |

**`prefers-reduced-motion` — required:**

```css
@media (prefers-reduced-motion: reduce) {
  /* Remove all transitions and animations */
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
  /* Exception: keep shimmer for perceived loading (static version) */
  .shimmer {
    background: #eeeeee;
    animation: none;
  }
}
```

---

## Focus & Accessibility States

All interactive elements must have visible `:focus-visible` states. This serves keyboard users and is a quality signal.

```css
/* Global focus style — applies to all interactive elements */
:focus-visible {
  outline: 2px solid #402970;
  outline-offset: 2px;
}

/* Exceptions */
.chat-input:focus-visible {
  outline: none; /* replaced by border-color + box-shadow */
  border-color: #402970;
  box-shadow: 0 0 0 3px rgba(64, 41, 112, 0.15);
}

.btn-primary:focus-visible,
.btn-secondary:focus-visible {
  outline: 2px solid #402970;
  outline-offset: 3px;
}

/* Inside purple header — white focus ring */
.agent-header :focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.8);
  outline-offset: 2px;
}
```

**Touch target enforcement:**
Any element smaller than 44×44px visually must have a larger hit area via padding or `::after` pseudo-element:

```css
/* Example: small icon button in header */
.icon-btn-small {
  position: relative;
  /* visual size may be 24px */
}
.icon-btn-small::after {
  content: '';
  position: absolute;
  inset: -10px; /* expands tap area to 44px without changing visual size */
}
```

---

## Mobile-Specific Behaviour (≤640px)

| Element               | Desktop                      | Mobile                                                                                        |
| --------------------- | ---------------------------- | --------------------------------------------------------------------------------------------- |
| CartDrawer            | Right slide-over, 320px wide | Bottom sheet, `position: fixed`, bottom 0, `height: 70vh max`, `border-radius: 16px 16px 0 0` |
| Product cards         | 180px wide                   | 148px wide (2 visible)                                                                        |
| CompareCard           | 2-column grid                | Single column                                                                                 |
| ChatInput font-size   | 14px                         | 16px (prevents iOS Safari auto-zoom on focus)                                                 |
| RestoreBanner         | Centred floating             | Full width, 12px horizontal margins                                                           |
| Agent thread padding  | `16px 20px 24px`             | `12px 14px 80px` (extra bottom for keyboard)                                                  |
| User bubble max-width | 72%                          | 88%                                                                                           |
| Touch targets         | All ≥44px                    | All ≥44px (enforced)                                                                          |

**iOS Safari fix:** Use `-webkit-fill-available` for `height` on `.agent-shell` to prevent layout shift when the keyboard appears.

---

## Checkout Phase Progression

The UI changes as the user moves through checkout. These are the phases and what shows:

| Phase      | What the user sees                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------- |
| `browsing` | WelcomeScreen or search results, no cart indicator                                                |
| `cart`     | Cart badge shows count, CartSidebar shows items, phase pill says "In Cart"                        |
| `delivery` | ChatInput placeholder: "Enter your city and delivery date…", DeliveryStatus cards appear          |
| `sender`   | ChatInput placeholder: "Your name and phone number…"                                              |
| `gift`     | ChatInput placeholder: "Add a gift message (or say skip)…"                                        |
| `confirm`  | Agent shows full order summary text, phase pill: "Checkout"                                       |
| `ordered`  | PayNowButton appears in thread, CartSidebar footer shows Pay Now link, phase pill: "Order Placed" |
| `error`    | Generic error message, "Try again" or "Start Over" options                                        |

---

## Screen Layouts to Design

Design these exact screens for Lovable:

### Screen 1: Welcome (fresh session)

- AgentHeader (purple, no cart badge)
- WelcomeScreen (centred, wishing tree copy, 4 chips)
- ChatInput (empty, default placeholder)

### Screen 2: Search results (browsing)

- AgentHeader (purple, phase: "Browsing")
- Chat thread with: user message bubble + ProductCarousel (3 product cards)
- ChatInput

### Screen 3: Cart open with cake

- AgentHeader (purple, phase: "In Cart", language selector visible)
- FloatingCartPill visible (bottom-right, shows "🛒 2 · LKR 7,000 ›")
- CartDrawer open from right (desktop) / bottom sheet (mobile): 2 items, one with IcingTextInput visible, one with delivery badge, scrim behind
- ChatInput

### Screen 4: Delivery confirmed

- Chat thread: DeliveryStatus card (green confirmed state + amber perishable warning)
- ProductCarousel above it
- CartSidebar closed

### Screen 5: Pay Now (post-order)

- Chat thread: agent celebration text + PayNowButton card
- CartSidebar footer showing Pay Now link
- Phase pill: "Order Placed"

### Screen 6: Mobile — browsing

- Narrower layout, product cards 148px
- Full-width chat, no sidebar
- ChatInput with mic button

### Screen 7: Mobile — cart (bottom sheet)

- Chat thread visible
- FloatingCartPill centred above ChatInput
- CartDrawer as bottom sheet, 70vh, rounded top corners, drag handle visible
- Semi-transparent scrim behind bottom sheet

### Screen 8: Restore banner (after refresh)

- Any state + purple floating banner below header
- "Welcome back" copy + "Start fresh instead" button

### Screen 9: Compare two products

- Chat thread: user message "compare these two" + CompareCard (side by side)

### Screen 10: Order tracker

- Chat thread: OrderTracker card with progress timeline

### Screen 11: Product detail popup

- Chat thread visible behind scrim
- ProductDetailPopup modal (560px wide, max 85vh): image gallery with arrows, full description, variant selector, Add to Cart button, "View on Kapruka.com ↗" link
- Scrim `rgba(0,0,0,0.5)` behind modal

### Screen 12: Language switched to Sinhala

- AgentHeader with `සිං` tab active (white, bold)
- Chat thread showing Sinhala text in Noto Sans Sinhala font
- ChatInput placeholder in Sinhala: "ඔබ සොයන්නේ?"
- FloatingCartPill with Sinhala text if applicable

---

## What NOT to design

- ❌ No empty star placeholders — if `rating` is null or 0, show nothing at all (no greyed-out outline stars)
- ❌ No "No reviews yet" placeholder text on cards
- ❌ No dark mode (Kapruka is a white/light UI)
- ❌ No red as primary action colour (that was the old Kapruka brand — current is purple)
- ❌ No navigation sidebar or multi-page routing
- ❌ No blue/teal AI-style gradients
- ❌ No white text on yellow (`#F8DA08`) buttons
- ❌ No category browsing page — categories are inline in the chat
- ❌ No user account/login UI — this is guest checkout only
- ❌ No product detail page — details expand inline in the carousel

---

---

## App Footer

A minimal footer strip is shown at the very bottom of the chat thread (not inside messages — below the last message, above ChatInput). It provides build transparency for technical reviewers like challenge judges.

**Layout:** Centred, `font-size: 11px`, `color: #BBBBBB`, `padding: 8px 0 4px`.

```
Kalpa v1.0.0  ·  commit abc1234  ·  github.com/your-username/kapruka-agent
```

**Contents:**

- App version: `v{NEXT_PUBLIC_APP_VERSION}` — set as environment variable at build time
- Git commit hash: `commit {NEXT_PUBLIC_COMMIT_SHA}` — short 7-char hash, injected at build (Railway auto-injects `RAILWAY_GIT_COMMIT_SHA`)
- GitHub repo URL: `github.com/{owner}/{repo}` — set as `NEXT_PUBLIC_REPO_URL` env var
- Separator: `·` (middle dot, not dash)

**Visibility:** Only visible when scrolled to the bottom of the chat thread. Does not appear in the header or as a fixed element — it lives in the document flow.

**Environment variables needed:**

```bash
NEXT_PUBLIC_APP_VERSION=1.0.0
NEXT_PUBLIC_COMMIT_SHA=$RAILWAY_GIT_COMMIT_SHA   # auto-injected by Railway
NEXT_PUBLIC_REPO_URL=github.com/your-username/kapruka-agent
```

---

_UI Guidelines v2.1 — Kalpa AI Shopping Agent_
_Colours verified by direct inspection of kapruka.com (June 2026)_
_Based on PRD v2.6 and TRD v1.3_
_Frontend design skill cross-check applied: duplicate bubble spec resolved · scroll-to-bottom vs CartPill overlap fixed · AgentHeader LanguageSelector order unified · IcingTextInput explicit single-line · prompt chips strengthened to purple border · motion system with prefers-reduced-motion · ProductDetailPopup scroll layout (sticky header/footer) · focus-visible states added · iOS momentum scroll on carousel · "View details" touch target fixed · rich component max-width override documented_

_Changes v2.0: image gallery arrows · professional aesthetic direction · WhatsApp chat conventions · FloatingCartPill/CartDrawer pattern · language selector (EN/සිං/தமி) · real-time cart animation spec · ProductDetailPopup modal · icing text 120-char hard limit with colour counter · app footer with version + commit + repo · mobile layout updated for FloatingCartPill_
