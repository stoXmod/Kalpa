/**
 * GET /api/telemetry
 *
 * Returns current in-process telemetry aggregation snapshot.
 * Groups turns by (language, tier) with cost, latency, token, and cache-hit stats.
 *
 * Resets on server restart (v1 — no persistence).
 * Phase 7 eval harness calls this after each run to verify thresholds.
 *
 * DELETE /api/telemetry — resets the aggregator (useful for testing / eval runs).
 */
import { getAggregator, resetAggregator } from '../../../lib/telemetry'

export async function GET(): Promise<Response> {
  const snapshot = getAggregator().snapshot()
  return Response.json(snapshot, {
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function DELETE(): Promise<Response> {
  resetAggregator()
  return Response.json({ reset: true })
}
