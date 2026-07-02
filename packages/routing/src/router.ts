import type { Tier, Language, RoutingDecision } from '@kapruka/types'
import type { NormalizedInput } from '@kapruka/types'

// ---------------------------------------------------------------------------
// Intent taxonomy
// ---------------------------------------------------------------------------

export type Intent =
  | 'greeting_smalltalk'
  | 'faq_policy'
  | 'product_lookup'
  | 'recommendation'
  | 'persuasion_convert'
  | 'multi_step'

const TIER_BY_INTENT: Record<Intent, Tier> = {
  greeting_smalltalk: 'SIMPLE',
  faq_policy: 'STANDARD',
  product_lookup: 'STANDARD',
  recommendation: 'COMPLEX',
  persuasion_convert: 'COMPLEX',
  multi_step: 'COMPLEX',
}

// needsRetrieval: call Stage 2 MCP product search before generating
// needsTools: open MCP connection + attach tools to streamText
const NEEDS_RETRIEVAL: Record<Intent, boolean> = {
  greeting_smalltalk: false,
  faq_policy: false,
  product_lookup: true,
  recommendation: true,
  persuasion_convert: true,
  multi_step: true,
}

const NEEDS_TOOLS: Record<Intent, boolean> = {
  greeting_smalltalk: false, // SIMPLE turns MUST NOT open MCP — key cost/latency saving
  faq_policy: true, // may need kapruka_check_delivery, ask_delivery_date
  product_lookup: true,
  recommendation: true,
  persuasion_convert: true,
  multi_step: true,
}

// ---------------------------------------------------------------------------
// Keyword / regex sets per language
// ---------------------------------------------------------------------------

/** English greeting terms */
const EN_GREETINGS = new Set([
  'hi',
  'hello',
  'hey',
  'hiya',
  'howdy',
  'greetings',
  'thanks',
  'thank',
  'thank you',
  'ty',
  'thx',
  'ok',
  'okay',
  'k',
  'sure',
  'cool',
  'great',
  'awesome',
  'nice',
  'good',
  'bye',
  'goodbye',
  'cya',
  'see you',
  'yes',
  'yeah',
  'no',
  'nope',
  'yep',
  'yup',
  'good morning',
  'good evening',
  'good night',
  'good afternoon',
])

/** Romanized Sinhala greeting terms */
const SI_GREETINGS_ROM = new Set([
  'ayubowan',
  'bohoma',
  'istuti',
  'isthuthi',
  'stuthi',
  'kohomada',
  'kohomadha',
  'kohomad',
  'hari',
  'harin',
  'machan',
  'bro',
  'aney',
  'aiyo',
  'api',
  'oyata',
  'ow',
  'nehe',
])

/** Romanized Tamil greeting terms */
const TA_GREETINGS_ROM = new Set([
  'vanakkam',
  'nandri',
  'nanri',
  'epdi',
  'sari',
  'otrai',
  'aamam',
  'illai',
])

/** English FAQ / policy intent keywords */
const EN_FAQ_PATTERNS = [
  /\b(when|what time|how long|what day)\b.*\b(deliver|delivery|ship|arrive|come)\b/i,
  /\b(delivery|shipping)\b.*\b(time|hours?|days?|schedule|policy|area|zone|cover)\b/i,
  /\b(return|refund|exchange|cancel)\b.*\b(policy|can i|how)\b/i,
  /\b(contact|call|email|reach|support|help)\b/i,
  /\b(open|close|hours?|available)\b/i,
  /\b(payment|pay|cash|card|online)\b.*\b(option|method|accept)\b/i,
  /\bdo you (deliver|ship|cover|serve)\b/i,
  /\bhow (do|can|does)\b/i,
  /\bwhat (is|are) (your|the)\b/i,
]

/** English product lookup keywords */
const EN_PRODUCT_PATTERNS = [
  /\b(show|find|search|see|browse|display|list)\b.*\b(flower|cake|gift|hamper|chocolate|rose|bouquet)\b/i,
  /\b(flower|cake|gift|hamper|chocolate|rose|bouquet|birthday|anniversary|wedding)\b/i,
  /\b(i (need|want|looking for)|looking for|need to (buy|order|get)|want to (buy|order|get))\b/i,
  /\b(buy|order|purchase|get|send)\b.*\b(flower|cake|gift|hamper|chocolate|bouquet)\b/i,
  /\b(do you have|have any|any|got)\b.*\b(flower|cake|gift|hamper|chocolate|rose|bouquet)\b/i,
  /\bshow me\b/i,
  /\bwhat.*\b(flower|cake|gift|hamper|chocolate)\b/i,
]

/** Romanized Sinhala product terms */
const SI_PRODUCT_PATTERNS = [
  /\b(mal|maala|puda|hadiyawa|keyk|cake|hamper)\b/i,
  // Unicode Sinhala product + intent words (flowers, bouquet, rose, cake, gift, chocolate, want, need, send, deliver)
  /(මල්|මාලා|රෝස|කේක්|තෑග්ගක්|හදියාව|ෂොකලේ|චොකලේ|ඕනෑ|අවශය|ගෙනියන්න|යවන්න|ඇණවුම)/,
]

/** Romanized Tamil product terms */
const TA_PRODUCT_PATTERNS = [
  /\b(poo|pookkal|kek|kadesai|anuppu)\b/i,
  // Unicode Tamil product + intent words (flowers, cake, gift, want, send, deliver)
  /(பூக்கள்|கேக்|பரிசு|வேண்டும்|அனுப்ப|கொண்டு)/,
]

/** Recommendation / suggestion intent patterns */
const RECOMMENDATION_PATTERNS = [
  /\b(suggest|recommend|advice|advise|what should|what would you|help me choose|what('s| is) (good|best|nice|perfect|great))\b/i,
  /\b(idea|ideas|option|options|alternative|alternatives)\b.*\b(for|my|her|him|them)\b/i,
  /\b(best|perfect|ideal|suitable)\b.*\b(for|gift|occasion|birthday|anniversary|wedding)\b/i,
  /\b(surprise|impress|special)\b/i,
  /\bfor (my|her|his|their|a)\b.*(wife|husband|mom|dad|mother|father|friend|girlfriend|boyfriend|partner|sister|brother)\b/i,
]

/** Persuasion / conversion intent patterns */
const PERSUASION_PATTERNS = [
  /\b(convince|worth it|should i|why (buy|get|order|choose))\b/i,
  /\bis (it|this|that)\b.*(good|worth|reliable|safe|fresh|quality)\b/i,
  /\bare (your|they|these)\b.*(fresh|good|reliable|safe|real|genuine)\b/i,
  /\b(review|reviews|rating|trust|trusted|trustworthy|guarantee|quality|assurance)\b/i,
  /\bwhy (should|would)\b/i,
  /\bcan i trust\b/i,
]

/** Multi-step / complexity signals */
const MULTI_STEP_PATTERNS = [
  /\b(also|and also|plus|additionally|as well|in addition)\b/i,
  /\bcompare\b|\bvs\.?\b|\bversus\b/i,
  /\b(both|multiple|few|several)\b/i,
]

/** Constraint-heavy signals that push toward COMPLEX */
const COMPLEXITY_SIGNALS = [
  /\b(budget|price range|under|below|max|maximum|lkr|rs\.?)\b/i,
  /\b(by|before|latest|earliest|must arrive|should arrive)\b.*\b(tomorrow|today|tonight|morning|evening|afternoon|\d+(am|pm))\b/i,
  /\bfor\b.*(birthday|anniversary|wedding|graduation|baby shower|valentine|mother's day|father's day)\b/i,
  /\b(and|with|plus)\b.*\b(and|with|plus)\b/i, // two or more conjunctions = multi-constraint
]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function lc(s: string): string {
  return s.toLowerCase()
}

function countMatches(text: string, patterns: RegExp[]): number {
  return patterns.filter((p) => p.test(text)).length
}

function isGreeting(text: string, _language: Language): boolean {
  const t = lc(text).trim()
  // Short message? More likely to be a greeting
  const words = t.split(/\s+/)
  if (words.length > 8) return false // too long to be a greeting

  // Product-intent guard: if ANY product pattern matches, it's a shopping request —
  // never a greeting, regardless of word count or script.
  // Critical for Sinhala: "හෙට මල් අවශයයි" (3 words, contains "මල්"/"අවශය") must
  // NOT be classified as a greeting just because it's short + native script.
  const hasProductIntent =
    countMatches(text, EN_PRODUCT_PATTERNS) > 0 ||
    countMatches(text, SI_PRODUCT_PATTERNS) > 0 ||
    countMatches(text, TA_PRODUCT_PATTERNS) > 0
  if (hasProductIntent) return false

  const tokens = t.split(/[\s,!?.]+/).filter(Boolean)

  // Check all romanized greeting sets regardless of detected language.
  // Reason: short romanized SI/TA greetings ("ayubowan", "istuti") often
  // don't have enough signal to override the 'en' language detection,
  // but they ARE greetings and must route to SIMPLE.
  if (tokens.some((w) => SI_GREETINGS_ROM.has(w))) return true
  if (tokens.some((w) => TA_GREETINGS_ROM.has(w))) return true

  // Unicode SI/TA greetings: ≤2 words with native script and no product intent
  // (already ruled out above). "බොහොම ස්තූතිය" / "காலை வணக்கம்" = 2-word greetings ✅
  // "මල් ඕනෑ" = 2 words but contains product term → caught by hasProductIntent above ✅
  if (words.length <= 2 && /[඀-෿]/.test(text)) return true
  if (words.length <= 2 && /[஀-௿]/.test(text)) return true

  // English: check against set + full phrase
  if (tokens.some((w) => EN_GREETINGS.has(w))) return true
  if (EN_GREETINGS.has(t)) return true

  return false
}

// ---------------------------------------------------------------------------
// Core router
// ---------------------------------------------------------------------------

/**
 * Stage 1: Route a turn to a tier + intent using fast heuristics.
 * Zero LLM calls. Sync. O(patterns) per turn.
 *
 * @param input   Normalized user input (from Stage 0 normalizeInput)
 * @param history Number of prior turns in the conversation (used for depth signal)
 */
export function routeTurn(input: NormalizedInput, historyLength: number = 0): RoutingDecision {
  const { language, normalizedText: text } = input

  // --- 1. Greeting / small-talk ---
  if (isGreeting(text, language)) {
    // Mid-conversation greetings/affirmations bump to STANDARD at depth >= 2.
    // "yes", "yeah", "ok" at depth >= 2 are almost certainly checkout
    // confirmations ("shall I add it?" → "yeah"), not opening greetings.
    // Keeping them SIMPLE would skip tools and silently swallow the action.
    if (historyLength >= 2) {
      return {
        tier: 'STANDARD',
        intent: 'greeting_smalltalk',
        needsRetrieval: false,
        needsTools: true,
        routedBy: 'heuristic',
        reason: 'greeting mid-conversation — depth signal bumped to STANDARD',
      }
    }
    return {
      tier: 'SIMPLE',
      intent: 'greeting_smalltalk',
      needsRetrieval: false,
      needsTools: false,
      routedBy: 'heuristic',
      reason: 'greeting or small-talk, no retrieval or MCP needed',
    }
  }

  // --- 2. Detect intent via keyword patterns ---
  const persuasionHits = countMatches(text, PERSUASION_PATTERNS)
  const recommendHits = countMatches(text, RECOMMENDATION_PATTERNS)
  const multiStepHits = countMatches(text, MULTI_STEP_PATTERNS)
  const complexityHits = countMatches(text, COMPLEXITY_SIGNALS)
  const faqHits = countMatches(text, EN_FAQ_PATTERNS)

  const productHits =
    countMatches(text, EN_PRODUCT_PATTERNS) +
    (language === 'si' ? countMatches(text, SI_PRODUCT_PATTERNS) : 0) +
    (language === 'ta' ? countMatches(text, TA_PRODUCT_PATTERNS) : 0)

  // Message length as complexity signal (long = likely multi-constraint)
  const wordCount = text.split(/\s+/).length
  const lengthSignal = wordCount > 30 ? 2 : wordCount > 15 ? 1 : 0

  // Total complexity score
  const complexityScore = complexityHits + multiStepHits + lengthSignal

  // --- 3. Determine intent ---
  let intent: Intent

  if (persuasionHits > 0) {
    intent = 'persuasion_convert'
  } else if (recommendHits > 0 || complexityScore >= 2) {
    intent = complexityScore >= 2 && productHits > 0 ? 'recommendation' : 'recommendation'
  } else if (multiStepHits > 0 && historyLength >= 2) {
    intent = 'multi_step'
  } else if (productHits > 0) {
    intent = 'product_lookup'
  } else if (faqHits > 0) {
    intent = 'faq_policy'
  } else {
    // Fallback: non-English turns with ≥ 2 words are almost certainly product/shopping
    // requests that the English keyword patterns can't classify. Route as product_lookup
    // so MCP tools are available. Single-word SI/TA messages at depth 0 are likely greetings
    // and are caught by the greeting detector above.
    if (language !== 'en' && wordCount >= 2) {
      intent = 'product_lookup'
    } else {
      // Can't classify — treat as general STANDARD turn (needs tools for safety)
      intent = 'faq_policy'
    }
  }

  // --- 4. History depth floor ---
  // Never route to SIMPLE mid-conversation (user could be mid-checkout)
  let tier = TIER_BY_INTENT[intent]
  if (historyLength >= 10 && tier !== 'COMPLEX') {
    tier = 'COMPLEX'
  } else if (historyLength >= 4 && tier === 'SIMPLE') {
    tier = 'STANDARD'
  }

  // --- 5. Complexity score can bump STANDARD → COMPLEX ---
  if (tier === 'STANDARD' && complexityScore >= 3) {
    tier = 'COMPLEX'
    intent = intent === 'product_lookup' ? 'recommendation' : intent
  }

  const reason = [
    `intent=${intent}`,
    `product=${productHits}`,
    `faq=${faqHits}`,
    `recommend=${recommendHits}`,
    `persuasion=${persuasionHits}`,
    `complexity=${complexityScore}`,
    `depth=${historyLength}`,
    `words=${wordCount}`,
  ].join(' ')

  return {
    tier,
    intent,
    needsRetrieval: NEEDS_RETRIEVAL[intent],
    needsTools: NEEDS_TOOLS[intent],
    routedBy: 'heuristic',
    reason,
  }
}
