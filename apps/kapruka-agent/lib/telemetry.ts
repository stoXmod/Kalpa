import type { TurnTelemetry } from '@kapruka/types'

/**
 * Emit a TurnTelemetry event.
 *
 * Fire-and-forget — NEVER await this in the hot path.
 * Phase 6 will wire this to an aggregation store / dashboard.
 * For now: structured console.log (parsed by log aggregators via JSON).
 */
export function emitTurnTelemetry(t: TurnTelemetry): void {
  try {
    // Structured JSON so log aggregators can filter/group by tier, language, etc.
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
  } catch {
    // Never let telemetry crash the request
  }
}
