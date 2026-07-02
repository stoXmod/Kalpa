import { describe, it, expect, beforeEach } from 'bun:test'
import { TelemetryAggregator } from './telemetry'
import type { TurnTelemetry } from '@kapruka/types'

function makeTurn(overrides: Partial<TurnTelemetry> = {}): TurnTelemetry {
  return {
    requestId: 'req-1',
    language: 'en',
    script: 'romanized',
    tier: 'STANDARD',
    intent: 'product_lookup',
    reply: '',
    modelUsed: 'google/gemini-2.5-pro',
    usage: { inputTokens: 1000, outputTokens: 200, cachedInputTokens: 0 },
    costUsd: 0.0027,
    latencyMs: 450,
    cacheHit: false,
    ...overrides,
  }
}

describe('TelemetryAggregator', () => {
  let agg: TelemetryAggregator

  beforeEach(() => {
    agg = new TelemetryAggregator()
  })

  it('starts with zero turns', () => {
    expect(agg.turnCount).toBe(0)
    const s = agg.snapshot()
    expect(s.totalTurns).toBe(0)
    expect(s.buckets).toHaveLength(0)
  })

  it('records a single turn', () => {
    agg.record(makeTurn())
    expect(agg.turnCount).toBe(1)
    const s = agg.snapshot()
    expect(s.totalTurns).toBe(1)
    expect(s.buckets).toHaveLength(1)
    expect(s.buckets[0].key).toBe('en:STANDARD')
  })

  it('accumulates cost correctly', () => {
    agg.record(makeTurn({ costUsd: 0.001 }))
    agg.record(makeTurn({ costUsd: 0.002 }))
    const s = agg.snapshot()
    expect(s.totalCostUsd).toBeCloseTo(0.003, 6)
    expect(s.buckets[0].avgCostUsd).toBeCloseTo(0.0015, 6)
  })

  it('accumulates latency and computes average', () => {
    agg.record(makeTurn({ latencyMs: 300 }))
    agg.record(makeTurn({ latencyMs: 500 }))
    const s = agg.snapshot()
    expect(s.avgLatencyMs).toBe(400)
    expect(s.buckets[0].avgLatencyMs).toBe(400)
  })

  it('tracks cache hit rate', () => {
    agg.record(makeTurn({ cacheHit: true }))
    agg.record(makeTurn({ cacheHit: false }))
    agg.record(makeTurn({ cacheHit: true }))
    const s = agg.snapshot()
    expect(s.buckets[0].cacheHitRate).toBeCloseTo(2 / 3, 3)
  })

  it('creates separate buckets per (language, tier)', () => {
    agg.record(makeTurn({ language: 'en', tier: 'STANDARD' }))
    agg.record(makeTurn({ language: 'si', tier: 'COMPLEX' }))
    agg.record(makeTurn({ language: 'en', tier: 'SIMPLE' }))
    const s = agg.snapshot()
    expect(s.buckets).toHaveLength(3)
    expect(s.totalTurns).toBe(3)
    const keys = s.buckets.map((b) => b.key).sort()
    expect(keys).toEqual(['en:SIMPLE', 'en:STANDARD', 'si:COMPLEX'])
  })

  it('sorts buckets by turnCount descending', () => {
    agg.record(makeTurn({ language: 'en', tier: 'SIMPLE' }))
    agg.record(makeTurn({ language: 'en', tier: 'STANDARD' }))
    agg.record(makeTurn({ language: 'en', tier: 'STANDARD' }))
    agg.record(makeTurn({ language: 'en', tier: 'STANDARD' }))
    const s = agg.snapshot()
    expect(s.buckets[0].key).toBe('en:STANDARD') // 3 turns first
    expect(s.buckets[1].key).toBe('en:SIMPLE') // 1 turn second
  })

  it('computes avgInputTokens and avgOutputTokens', () => {
    agg.record(makeTurn({ usage: { inputTokens: 1000, outputTokens: 200, cachedInputTokens: 0 } }))
    agg.record(makeTurn({ usage: { inputTokens: 2000, outputTokens: 400, cachedInputTokens: 0 } }))
    const s = agg.snapshot()
    expect(s.buckets[0].avgInputTokens).toBe(1500)
    expect(s.buckets[0].avgOutputTokens).toBe(300)
  })

  it('reset clears all buckets', () => {
    agg.record(makeTurn())
    agg.reset()
    expect(agg.turnCount).toBe(0)
    const s = agg.snapshot()
    expect(s.totalTurns).toBe(0)
    expect(s.buckets).toHaveLength(0)
  })

  it('snapshot has generatedAt ISO timestamp', () => {
    const s = agg.snapshot()
    expect(() => new Date(s.generatedAt)).not.toThrow()
    expect(s.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('snapshot totalCostUsd = sum of bucket totalCostUsd', () => {
    agg.record(makeTurn({ language: 'en', tier: 'SIMPLE', costUsd: 0.001 }))
    agg.record(makeTurn({ language: 'si', tier: 'COMPLEX', costUsd: 0.005 }))
    const s = agg.snapshot()
    const bucketSum = s.buckets.reduce((acc, b) => acc + b.totalCostUsd, 0)
    expect(s.totalCostUsd).toBeCloseTo(bucketSum, 8)
  })
})
