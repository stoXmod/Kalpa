// ── Sanitisation ─────────────────────────────────────────────────────────────

export const sanitiseForPrompt = (s: string): string =>
  s
    .slice(0, 500)
    .replace(/[`\\${}]/g, '')
    .replace(/#{2,}/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\binstructions?\b.*$/gim, '')
    .trim()
    .slice(0, 200)

// ── Rate Limiting ────────────────────────────────────────────────────────────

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

// ── Topic Guard ──────────────────────────────────────────────────────────────

const OFF_TOPIC_PATTERNS: RegExp[] = [
  /(?:solve|calculate|compute|what\s+is)\s+.{0,20}[\d\+\-\*\/\^=]/i,
  /(?:integral|derivative|matrix|quadratic|algebra|calculus)/i,
  /(?:who|what)\s+is\s+the\s+(?:president|prime\s+minister|king|queen)/i,
  /write\s+(?:me\s+)?(?:a\s+)?(?:poem|essay|story|novel|code|script|program)/i,
  /(?:debug|fix|refactor)\s+(?:this\s+)?(?:code|function|bug)/i,
]

// Competitors are a hard deflection
const COMPETITOR_PATTERNS: RegExp[] = [/(?:amazon|ebay|aliexpress|daraz|shopify|walmart|lazada)/i]

const SHOPPING_SIGNALS: RegExp[] = [
  /(?:buy|order|find|search|show|deliver|cart|price|gift|cake|flower|chocolate)/i,
  /kapruka/i,
  /(?:lkr|rupee|rs\.)/i,
  /(?:colombo|kandy|galle|jaffna|negombo|kurunegala|matara)/i,
  /(?:birthday|anniversary|father|mother|wedding|valentine)/i,
]

export function isLikelyOffTopic(message: string): boolean {
  if (!message?.trim() || message.trim().length < 3) return false

  // 1. Hard off-topic check (Competitors)
  if (COMPETITOR_PATTERNS.some((p) => p.test(message))) return true

  // 2. Soft off-topic check (Math, Coding, Politics)
  // Only deflect if no shopping intent is present
  const hasSoftOffTopic = OFF_TOPIC_PATTERNS.some((p) => p.test(message))
  if (hasSoftOffTopic) {
    return !SHOPPING_SIGNALS.some((p) => p.test(message))
  }

  return false
}

const DEFLECTIONS = [
  "That's a bit outside my lane! I'm Kavi, Kapruka's shopping guide. What can I help you find today? 🛒",
  "Maths and I don't get along — but finding the perfect gift? That I can do. What are you looking for?",
  "I'll leave that to the experts! My speciality is helping you shop on Kapruka. What do you need?",
  'Good question, but beyond my wishing-tree powers 😄 Ask me about products, delivery, or orders instead!',
]

export const getDeflectionMessage = (): string =>
  DEFLECTIONS[Math.floor(Math.random() * DEFLECTIONS.length)]
