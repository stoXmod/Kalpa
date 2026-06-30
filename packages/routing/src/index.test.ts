import { describe, it, expect } from 'bun:test'
import { normalizeInput, detectLanguage, detectScript, hasTamil } from './normalize'

// --- hasTamil ---
describe('hasTamil', () => {
  it('detects Tamil Unicode', () => {
    expect(hasTamil('நான் ஒரு கேக்')).toBe(true)
  })
  it('returns false for Sinhala', () => {
    expect(hasTamil(' මල් ගෙනත් දෙන්න')).toBe(false)
  })
  it('returns false for English', () => {
    expect(hasTamil('show me flowers')).toBe(false)
  })
})

// --- detectScript ---
describe('detectScript', () => {
  it('unicode for Sinhala', () => {
    expect(detectScript('ගෙනත් දෙන්න')).toBe('unicode')
  })
  it('unicode for Tamil', () => {
    expect(detectScript('என்னிடம் உள்ள கேக்')).toBe('unicode')
  })
  it('romanized for Latin-only', () => {
    expect(detectScript('mata mal ekak ona')).toBe('romanized')
  })
  it('mixed for SI Unicode + Latin', () => {
    expect(detectScript('mata ගෙනත් come')).toBe('mixed')
  })
  it('romanized for plain English', () => {
    expect(detectScript('show me flowers')).toBe('romanized')
  })
})

// --- detectLanguage ---
describe('detectLanguage', () => {
  it('detects Sinhala Unicode → si, high confidence', () => {
    const r = detectLanguage('ගෙනත් දෙන්න')
    expect(r.language).toBe('si')
    expect(r.confidence).toBeGreaterThan(0.95)
  })

  it('detects Tamil Unicode → ta, high confidence', () => {
    const r = detectLanguage('நான் ஒரு கேக் வேண்டும்')
    expect(r.language).toBe('ta')
    expect(r.confidence).toBeGreaterThan(0.95)
  })

  it('detects romanized Sinhala → si via lexicon', () => {
    const r = detectLanguage('mata mal ekak ona')
    expect(r.language).toBe('si')
    expect(r.confidence).toBeGreaterThan(0.5)
  })

  it('detects romanized Tamil → ta via lexicon', () => {
    const r = detectLanguage('enakku oru kek vennum')
    expect(r.language).toBe('ta')
    expect(r.confidence).toBeGreaterThan(0.5)
  })

  it('defaults to English for plain English', () => {
    const r = detectLanguage('show me flowers for tomorrow')
    expect(r.language).toBe('en')
  })

  it('defaults to English for empty string', () => {
    const r = detectLanguage('')
    expect(r.language).toBe('en')
  })

  it('si wins when both SI and TA lexicon words present but SI higher', () => {
    const r = detectLanguage('mata mage enakku')
    // mata + mage = 2 SI, enakku = 1 TA
    expect(r.language).toBe('si')
  })
})

// --- normalizeInput ---
describe('normalizeInput', () => {
  it('passthrough for English', () => {
    const r = normalizeInput('show me cakes')
    expect(r.raw).toBe('show me cakes')
    expect(r.normalizedText).toBe('show me cakes')
    expect(r.language).toBe('en')
    expect(r.script).toBe('romanized')
  })

  it('Unicode Sinhala input', () => {
    const r = normalizeInput('ගෙනත් දෙන්න')
    expect(r.language).toBe('si')
    expect(r.script).toBe('unicode')
    expect(r.languageConfidence).toBeGreaterThan(0.95)
  })

  it('Unicode Tamil input', () => {
    const r = normalizeInput('நான் கேக் வேண்டும்')
    expect(r.language).toBe('ta')
    expect(r.script).toBe('unicode')
  })

  it('romanized SI with NORMALIZE_ROMANIZED ON passes through (stub)', () => {
    const r = normalizeInput('mata mal ekak ona', { normalizeRomanized: true })
    expect(r.language).toBe('si')
    expect(r.script).toBe('romanized')
    expect(r.normalizedText).toBe('mata mal ekak ona') // passthrough until lib wired
  })

  it('romanized SI with NORMALIZE_ROMANIZED OFF = raw unchanged', () => {
    const r = normalizeInput('mata mal ekak ona', { normalizeRomanized: false })
    expect(r.normalizedText).toBe('mata mal ekak ona')
  })

  it('mixed script', () => {
    const r = normalizeInput('mata ගෙනත් please')
    expect(r.script).toBe('mixed')
    expect(r.language).toBe('si')
  })
})
