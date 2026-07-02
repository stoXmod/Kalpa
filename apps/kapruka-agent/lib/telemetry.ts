import type { TurnTelemetry, Language, Tier } from '@kapruka/types'

// ---------------------------------------------------------------------------
// Per-turn emission
// ---------------------------------------------------------------------------

/**
 * Emit a TurnTelemetry event.
 * Fire-and-forget — NEVER await in the hot path.
 * Also records into the in-process aggregator (Phase 6).
 */
export function emitTurnTelemetry(t: TurnTelemetry): void {
  try {
    // Structured JSON — parseable by log aggregators (Datadog, Loki, CloudWatch)
    console.log(
      '[telemetry]',
      JSON.stringify({
        event: 'turn',
        requestId: t.requestId,
        language: t.language,
        script: t.script,
        tier: t.tier,
        intent: t.intent,
        modelUsed: t.modelUsed,
        inputTokens: t.usage.inputTokens,
        outputTokens: t.usage.outputTokens,
        cachedInputTokens: t.usage.cachedInputTokens,
        costUsd: t.costUsd,
        latencyMs: t.latencyMs,
        cacheHit: t.cacheHit,
      }),
    )
    // Aggregate into in-process store
    getAggregator().record(t)
  } catch {
    // Never let telemetry crash the request
  }
}

// ---------------------------------------------------------------------------
// Aggregation types
// ---------------------------------------------------------------------------

type BucketKey = `${Language}:${Tier}`

interface AggregatedBucket {
  turnCount: number
  totalCostUsd: number
  totalLatencyMs: number
  totalInputTokens: number
  totalOutputTokens: number
  totalCachedInputTokens: number
  cacheHits: number
}

export interface BucketSnapshot {
  key: BucketKey
  language: Language
  tier: Tier
  turnCount: number
  totalCostUsd: number
  avgCostUsd: number
  avgLatencyMs: number
  avgInputTokens: number
  avgOutputTokens: number
  cacheHitRate: number // 0..1
}

export interface AggregatedSnapshot {
  generatedAt: string // ISO timestamp
  uptimeSinceMs: number // epoch ms of first recorded turn
  totalTurns: number
  totalCostUsd: number
  avgCostUsd: number
  avgLatencyMs: number
  buckets: BucketSnapshot[]
}

// ---------------------------------------------------------------------------
// Aggregator
// ---------------------------------------------------------------------------

export class TelemetryAggregator {
  private buckets = new Map<BucketKey, AggregatedBucket>()
  private firstTurnAt: number | null = null

  record(t: TurnTelemetry): void {
    const key: BucketKey = `${t.language}:${t.tier}`
    if (!this.firstTurnAt) this.firstTurnAt = Date.now()

    const existing = this.buckets.get(key) ?? {
      turnCount: 0,
      totalCostUsd: 0,
      totalLatencyMs: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCachedInputTokens: 0,
      cacheHits: 0,
    }

    this.buckets.set(key, {
      turnCount: existing.turnCount + 1,
      totalCostUsd: existing.totalCostUsd + t.costUsd,
      totalLatencyMs: existing.totalLatencyMs + t.latencyMs,
      totalInputTokens: existing.totalInputTokens + t.usage.inputTokens,
      totalOutputTokens: existing.totalOutputTokens + t.usage.outputTokens,
      totalCachedInputTokens: existing.totalCachedInputTokens + t.usage.cachedInputTokens,
      cacheHits: existing.cacheHits + (t.cacheHit ? 1 : 0),
    })
  }

  snapshot(): AggregatedSnapshot {
    const buckets: BucketSnapshot[] = []
    let totalTurns = 0
    let totalCostUsd = 0
    let totalLatencyMs = 0

    for (const [key, b] of this.buckets.entries()) {
      const [language, tier] = key.split(':') as [Language, Tier]
      totalTurns += b.turnCount
      totalCostUsd += b.totalCostUsd
      totalLatencyMs += b.totalLatencyMs

      buckets.push({
        key,
        language,
        tier,
        turnCount: b.turnCount,
        totalCostUsd: round8(b.totalCostUsd),
        avgCostUsd: round8(b.totalCostUsd / b.turnCount),
        avgLatencyMs: Math.round(b.totalLatencyMs / b.turnCount),
        avgInputTokens: Math.round(b.totalInputTokens / b.turnCount),
        avgOutputTokens: Math.round(b.totalOutputTokens / b.turnCount),
        cacheHitRate: round4(b.cacheHits / b.turnCount),
      })
    }

    // Sort by turnCount desc for easy reading
    buckets.sort((a, b) => b.turnCount - a.turnCount)

    return {
      generatedAt: new Date().toISOString(),
      uptimeSinceMs: this.firstTurnAt ?? Date.now(),
      totalTurns,
      totalCostUsd: round8(totalCostUsd),
      avgCostUsd: totalTurns > 0 ? round8(totalCostUsd / totalTurns) : 0,
      avgLatencyMs: totalTurns > 0 ? Math.round(totalLatencyMs / totalTurns) : 0,
      buckets,
    }
  }

  reset(): void {
    this.buckets.clear()
    this.firstTurnAt = null
  }

  get turnCount(): number {
    let total = 0
    for (const b of this.buckets.values()) total += b.turnCount
    return total
  }
}

// ---------------------------------------------------------------------------
// Module-level singleton (reset on server restart — acceptable for v1)
// Phase 7 eval harness uses a fresh instance per test run via new TelemetryAggregator()
// ---------------------------------------------------------------------------

let _aggregator: TelemetryAggregator | null = null

export function getAggregator(): TelemetryAggregator {
  if (!_aggregator) _aggregator = new TelemetryAggregator()
  return _aggregator
}

/** Reset the singleton — used in tests and the eval harness. */
export function resetAggregator(): void {
  if (_aggregator) _aggregator.reset()
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function round8(n: number): number {
  return Math.round(n * 1e8) / 1e8
}

function round4(n: number): number {
  return Math.round(n * 1e4) / 1e4
}
