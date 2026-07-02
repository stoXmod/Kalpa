import type { ModelConfig, TokenUsage } from '@kapruka/types'

/**
 * Compute turn cost in USD from token usage + model config.
 *
 * Cost formula: (inputTokens / 1_000_000) * inputCostPerM
 *             + (outputTokens / 1_000_000) * outputCostPerM
 *
 * Cached input tokens are typically billed at ~25% of normal input cost.
 * We treat them as 0.25x input cost here; adjust if provider differs.
 */
export function computeCostUsd(usage: TokenUsage, config: ModelConfig): number {
  const billableInput = Math.max(0, usage.inputTokens - usage.cachedInputTokens)
  const cachedInput = usage.cachedInputTokens

  const inputCost = (billableInput / 1_000_000) * config.inputCostPerM
  const cachedCost = (cachedInput / 1_000_000) * config.inputCostPerM * 0.25
  const outputCost = (usage.outputTokens / 1_000_000) * config.outputCostPerM

  // Round to 8 decimal places to avoid floating-point noise
  return Math.round((inputCost + cachedCost + outputCost) * 1e8) / 1e8
}

/**
 * Extract a normalised TokenUsage from the AI SDK v6 LanguageModelUsage shape.
 *
 * AI SDK v6 usage fields:
 *   totalUsage.inputTokens               — total input tokens (includes cached)
 *   totalUsage.inputTokenDetails.cacheReadTokens — tokens served from cache
 *   totalUsage.outputTokens              — output tokens
 *   totalUsage.cachedInputTokens         — deprecated alias for cacheReadTokens
 */
export function extractTokenUsage(totalUsage: {
  inputTokens?: number | undefined
  outputTokens?: number | undefined
  inputTokenDetails?: { cacheReadTokens?: number | undefined } | undefined
  cachedInputTokens?: number | undefined
}): TokenUsage {
  return {
    inputTokens: totalUsage.inputTokens ?? 0,
    outputTokens: totalUsage.outputTokens ?? 0,
    cachedInputTokens:
      totalUsage.inputTokenDetails?.cacheReadTokens ?? totalUsage.cachedInputTokens ?? 0,
  }
}
