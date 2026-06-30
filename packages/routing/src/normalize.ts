import type { Language, Script, NormalizedInput } from '@kapruka/types'

/** Sinhala Unicode block U+0D80–U+0DFF */
export function hasSinhala(input: string): boolean {
  return /[඀-෿]/.test(input)
}

/** Tamil Unicode block U+0B80–U+0BFF */
export function hasTamil(input: string): boolean {
  return /[஀-௿]/.test(input)
}

/**
 * Romanized Sinhala / Tamil shopping-term lexicon.
 * Low-resource language typed in Latin script misclassifies as English.
 * These words are common in real romanized SI/TA shopping messages.
 */
const ROMANIZED_SI_WORDS = [
  // Sinhala function words
  'mata',
  'mage',
  'ekak',
  'ona',
  'onn',
  'oone',
  'eka',
  'api',
  'oya',
  'oyage',
  'awasara',
  'denn',
  'denna',
  'wage',
  'wadak',
  'koheda',
  'kohoma',
  'kisima',
  'yanawa',
  'enawa',
  'ganin',
  'thiyena',
  'karanna',
  'kiyala',
  'wenna',
  // Sinhala shopping / gift terms
  'mal',
  'maala',
  'keyk',
  'cake',
  'hamper',
  'hadiyawa',
  'puda',
  'gampu',
  'pibidenna',
  'deliver',
  'colombo',
  'kandy',
  'galle',
  'nugegoda',
  'kadawatha',
]

const ROMANIZED_TA_WORDS = [
  // Tamil function words
  'enakku',
  'ennoda',
  'avan',
  'aval',
  'avanga',
  'intha',
  'antha',
  'ithu',
  'vennum',
  'vendum',
  'theriyum',
  'sollu',
  'solla',
  'paru',
  'paru',
  'enge',
  'eppo',
  'enna',
  'yenna',
  'irukka',
  'irukku',
  'irrukku',
  // Tamil shopping / gift terms
  'poo',
  'pookkal',
  'kek',
  'kadesai',
  'kadai',
  'vilaicheyya',
  'anuppu',
  'anuppa',
  'selavu',
  'vilai',
  'colombo',
  'kandy',
]

const ROMANIZED_SI_SET = new Set(ROMANIZED_SI_WORDS)
const ROMANIZED_TA_SET = new Set(ROMANIZED_TA_WORDS)

/**
 * Count how many words in the input are in a given lexicon.
 * Normalized to lowercase, splits on whitespace + punctuation.
 */
function lexiconScore(input: string, lexicon: Set<string>): number {
  const words = input
    .toLowerCase()
    .split(/[\s,!?.'"-]+/)
    .filter(Boolean)
  return words.filter((w) => lexicon.has(w)).length
}

/**
 * Detect script of input text.
 * 'unicode' = majority tokens are SI/TA Unicode chars
 * 'romanized' = all Latin
 * 'mixed' = both present
 */
export function detectScript(input: string): Script {
  const hasSI = hasSinhala(input)
  const hasTA = hasTamil(input)
  const hasUnicode = hasSI || hasTA
  // Latin letters present
  const hasLatin = /[a-zA-Z]/.test(input)
  if (hasUnicode && hasLatin) return 'mixed'
  if (hasUnicode) return 'unicode'
  return 'romanized'
}

/**
 * Detect language from raw text.
 * Returns { language, confidence }.
 *
 * Priority:
 *  1. Unicode block fast path (SI/TA codepoints → high confidence)
 *  2. Romanized lexicon override (prevent Latin SI/TA → "en" misclassification)
 *  3. Default to 'en'
 */
export function detectLanguage(input: string): { language: Language; confidence: number } {
  // 1. Unicode fast path
  if (hasSinhala(input)) return { language: 'si', confidence: 0.99 }
  if (hasTamil(input)) return { language: 'ta', confidence: 0.99 }

  // 2. Romanized lexicon
  const siScore = lexiconScore(input, ROMANIZED_SI_SET)
  const taScore = lexiconScore(input, ROMANIZED_TA_SET)

  if (siScore > 0 || taScore > 0) {
    const total = siScore + taScore
    if (siScore >= taScore) {
      return { language: 'si', confidence: Math.min(0.9, 0.5 + (siScore / total) * 0.4) }
    }
    return { language: 'ta', confidence: Math.min(0.9, 0.5 + (taScore / total) * 0.4) }
  }

  // 3. Default English
  return { language: 'en', confidence: 0.8 }
}

/**
 * Stage 0: Normalize raw user input into a structured NormalizedInput.
 *
 * - Detects language (en|si|ta) + confidence
 * - Detects script (unicode|romanized|mixed)
 * - Optionally transliterates romanized SI/TA to Unicode (NORMALIZE_ROMANIZED)
 *   Currently: normalization = passthrough (no transliteration library yet).
 *   The interface is wired; swap in a transliteration lib without changing callers.
 */
export function normalizeInput(
  raw: string,
  options: { normalizeRomanized?: boolean } = {},
): NormalizedInput {
  const { language, confidence } = detectLanguage(raw)
  const script = detectScript(raw)

  let normalizedText = raw

  // Transliteration stub: when NORMALIZE_ROMANIZED is ON and script is romanized
  // SI/TA, this is where we'd convert Latin → Unicode. Currently passthrough.
  // TODO: Integrate a transliteration library (e.g. sinhala-transliterate,
  // aksharamukha) in a future iteration and swap this block.
  if (options.normalizeRomanized && script === 'romanized' && language !== 'en') {
    // normalizedText = transliterate(raw, language)
    normalizedText = raw // passthrough until library is wired
  }

  return {
    raw,
    language,
    languageConfidence: confidence,
    script,
    normalizedText,
  }
}
