import { describe, it, expect } from 'bun:test'
import { computeCostUsd, extractTokenUsage } from './model'
import type { ModelConfig, TokenUsage } from '@kapruka/types'

const STANDARD_CONFIG: ModelConfig = {
  tier: 'STANDARD',
  modelId: 'google/gemini-2.5-pro',
  inputCostPerM: 1.5,
  outputCostPerM: 6.0,
  maxOutputTokens: 1024,
}

const SIMPLE_CONFIG: ModelConfig = {
  tier: 'SIMPLE',
  modelId: 'google/gemini-2.5-flash',
  inputCostPerM: 0.075,
  outputCostPerM: 0.3,
  maxOutputTokens: 256,
}

describe('computeCostUsd', () => {
  it('calculates cost for no cache', () => {
    const usage: TokenUsage = { inputTokens: 1000, outputTokens: 200, cachedInputTokens: 0 }
    // (1000/1M)*1.5 + (200/1M)*6.0 = 0.0015 + 0.0012 = 0.0027
    expect(computeCostUsd(usage, STANDARD_CONFIG)).toBeCloseTo(0.0027, 6)
  })

  it('applies 0.25x rate to cached input tokens', () => {
    const usage: TokenUsage = { inputTokens: 1000, outputTokens: 0, cachedInputTokens: 1000 }
    // billable=0, cached=(1000/1M)*1.5*0.25=0.000375
    expect(computeCostUsd(usage, STANDARD_CONFIG)).toBeCloseTo(0.000375, 8)
  })

  it('partial cache hit: mixed billable + cached', () => {
    const usage: TokenUsage = { inputTokens: 1000, outputTokens: 500, cachedInputTokens: 600 }
    // billable=(400/1M)*1.5=0.0006, cached=(600/1M)*1.5*0.25=0.000225, output=(500/1M)*6=0.003
    expect(computeCostUsd(usage, STANDARD_CONFIG)).toBeCloseTo(0.003825, 8)
  })

  it('zero tokens = zero cost', () => {
    const usage: TokenUsage = { inputTokens: 0, outputTokens: 0, cachedInputTokens: 0 }
    expect(computeCostUsd(usage, STANDARD_CONFIG)).toBe(0)
  })

  it('SIMPLE tier costs less than STANDARD for same tokens', () => {
    const usage: TokenUsage = { inputTokens: 1000, outputTokens: 200, cachedInputTokens: 0 }
    const simpleCost = computeCostUsd(usage, SIMPLE_CONFIG)
    const standardCost = computeCostUsd(usage, STANDARD_CONFIG)
    expect(simpleCost).toBeLessThan(standardCost)
  })

  it('returns at most 8 decimal places precision', () => {
    const usage: TokenUsage = { inputTokens: 333, outputTokens: 111, cachedInputTokens: 0 }
    const cost = computeCostUsd(usage, STANDARD_CONFIG)
    const decimalPart = cost.toString().split('.')[1] ?? ''
    expect(decimalPart.length).toBeLessThanOrEqual(8)
  })
})

describe('extractTokenUsage', () => {
  it('extracts inputTokens and outputTokens', () => {
    const raw = { inputTokens: 500, outputTokens: 100 }
    const usage = extractTokenUsage(raw)
    expect(usage.inputTokens).toBe(500)
    expect(usage.outputTokens).toBe(100)
    expect(usage.cachedInputTokens).toBe(0)
  })

  it('prefers inputTokenDetails.cacheReadTokens over cachedInputTokens', () => {
    const raw = {
      inputTokens: 1000,
      outputTokens: 200,
      inputTokenDetails: { cacheReadTokens: 400 },
      cachedInputTokens: 999, // deprecated alias — should be ignored
    }
    const usage = extractTokenUsage(raw)
    expect(usage.cachedInputTokens).toBe(400)
  })

  it('falls back to cachedInputTokens when cacheReadTokens absent', () => {
    const raw = { inputTokens: 1000, outputTokens: 200, cachedInputTokens: 300 }
    const usage = extractTokenUsage(raw)
    expect(usage.cachedInputTokens).toBe(300)
  })

  it('defaults undefined fields to 0', () => {
    const usage = extractTokenUsage({})
    expect(usage.inputTokens).toBe(0)
    expect(usage.outputTokens).toBe(0)
    expect(usage.cachedInputTokens).toBe(0)
  })

  it('cacheHit = cachedInputTokens > 0', () => {
    const raw = { inputTokens: 1000, outputTokens: 200, cachedInputTokens: 600 }
    const usage = extractTokenUsage(raw)
    expect(usage.cachedInputTokens > 0).toBe(true)
  })
})
