// ── Sanitisation ─────────────────────────────────────────────────────────────

/**
 * SECURITY: Cap length FIRST before applying any regex.
 * Processing an uncapped attacker-controlled string through regex patterns
 * before the length check is a potential ReDoS vector on some inputs.
 * Slice to 500 first (generous enough for any legitimate user input),
 * then apply sanitisation patterns, then final cap to 200.
 */
export const sanitiseForPrompt = (s: string): string =>
  s
    .slice(0, 500) // Cap FIRST — eliminate ReDoS surface
    .replace(/[`\\${}]/g, '') // Strip template literal metacharacters
    .replace(/#{2,}/g, '') // Strip markdown heading markers
    .replace(/<[^>]*>/g, '') // Strip HTML/XML tags
    .replace(/\binstructions?\b.*$/gim, '') // Strip common prompt injection openers
    .trim()
    .slice(0, 200) // Final cap after whitespace normalisation

// ── Rate Limiting ────────────────────────────────────────────────────────────

// In-memory rate limiter — sufficient for a single-instance hackathon deploy.
// KNOWN LIMITATION: This map resets on every Railway deploy/restart and does
// NOT work across multiple Railway instances.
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
  /(?:amazon|ebay|aliexpress|daraz|shopify|walmart|lazada)/i,
]

const SHOPPING_SIGNALS: RegExp[] = [
  /(?:buy|order|find|search|show|deliver|cart|price|gift|cake|flower|chocolate)/i,
  /kapruka/i,
  /(?:lkr|rupee|rs\.)/i,
  /(?:colombo|kandy|galle|jaffna|negombo|kurunegala|matara)/i,
  /(?:birthday|anniversary|father|mother|wedding|valentine)/i,
]

export function isLikelyOffTopic(message: string): boolean {
  if (!message?.trim() || message.trim().length < 3) return false
  const hasOffTopic = OFF_TOPIC_PATTERNS.some((p) => p.test(message))
  if (!hasOffTopic) return false
  return !SHOPPING_SIGNALS.some((p) => p.test(message))
}

const DEFLECTIONS = [
  "That's a bit outside my lane! I'm Kavi, Kapruka's shopping guide. What can I help you find today? 🛒",
  "Maths and I don't get along — but finding the perfect gift? That I can do. What are you looking for?",
  "I'll leave that to the experts! My speciality is helping you shop on Kapruka. What do you need?",
  'Good question, but beyond my wishing-tree powers 😄 Ask me about products, delivery, or orders instead!',
]

// SECURITY: Use Math.random() instead of a module-level counter.
// A shared mutable `let i` is non-atomic under concurrent requests in Node.js —
// two simultaneous off-topic deflections produce non-deterministic results.
// Math.random() is stateless and safe across concurrent requests.
export const getDeflectionMessage = (): string =>
  DEFLECTIONS[Math.floor(Math.random() * DEFLECTIONS.length)]
