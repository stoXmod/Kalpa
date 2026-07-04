import process from 'node:process'
import type { ModelConfig, Tier, Language } from '@kapruka/types'

// Server-only config. The .server.ts suffix prevents Vite from bundling
// this file into the client — values here never reach the browser.
//
// On Cloudflare Workers, env binds at REQUEST time. Module-scope reads
// (e.g. `const x = process.env.X`) resolve to undefined — always read
// process.env INSIDE a function or handler.
//
// When to use which env-access pattern:
//   - .server.ts module (this file): server-only helpers reused across
//     handlers. Wrap reads in a function so they run per-request.
//   - inline process.env inside a createServerFn handler: one-off reads
//     not reused elsewhere.
//   - import.meta.env.VITE_FOO: PUBLIC config readable from both client
//     and server (analytics IDs, public URLs). Define in .env with the
//     VITE_ prefix. Never put secrets here — they ship to the browser.

export function getServerConfig() {
  return {
    nodeEnv: process.env.NODE_ENV,
    // Add server-only values here, e.g.:
    //   databaseUrl: process.env.DATABASE_URL,
    //   stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  }
}

/**
 * Tiered model routing registry.
 * Called per-request (inside handlers), NEVER at module scope.
 * Ensures Cloudflare Workers env binding works correctly.
 *
 * Real OpenRouter model IDs + prices must be verified live at build time.
 * See docs/kapruka-agent-tiered-model-routing-spec.md §10.
 */
export function getModelRegistry() {
  return {
    // Router config flags
    NORMALIZE_ROMANIZED: process.env.NORMALIZE_ROMANIZED !== 'false', // default ON
    ROUTER_LLM_FALLBACK: process.env.ROUTER_LLM_FALLBACK === 'true', // default OFF
    RETRIEVAL_TOP_K: parseInt(process.env.RETRIEVAL_TOP_K || '8', 10),
    RETRIEVAL_MAX_K: parseInt(process.env.RETRIEVAL_MAX_K || '20', 10),
    PER_TURN_INPUT_TOKEN_BUDGET: parseInt(process.env.PER_TURN_INPUT_TOKEN_BUDGET || '4000', 10),
    EMBEDDING_MODEL: process.env.EMBEDDING_MODEL || 'placeholder-multilingual',

    // Model registry: (tier) → ModelConfig
    // TODO: Confirm current OpenRouter model IDs + prices live before shipping.
    // Gemini 2.5 Flash has scheduled discontinuation; verify at release time.
    MODEL_REGISTRY: {
      SIMPLE: {
        tier: 'SIMPLE' as Tier,
        modelId: process.env.MODEL_SIMPLE || 'google/gemini-2.5-flash',
        inputCostPerM: 0.075, // $/M tokens (example; verify)
        outputCostPerM: 0.3,
        maxOutputTokens: 256,
        fallbackModelId: 'google/gemini-2.5-pro',
      } as ModelConfig,
      STANDARD: {
        tier: 'STANDARD' as Tier,
        modelId: process.env.MODEL_STANDARD || 'google/gemini-2.5-pro',
        inputCostPerM: 1.5,
        outputCostPerM: 6.0,
        maxOutputTokens: 1024,
        fallbackModelId: 'google/gemini-2.5-flash',
      } as ModelConfig,
      COMPLEX: {
        tier: 'COMPLEX' as Tier,
        modelId: process.env.MODEL_COMPLEX || 'google/gemini-2.5-pro',
        inputCostPerM: 1.5,
        outputCostPerM: 6.0,
        maxOutputTokens: 2048,
        fallbackModelId: 'google/gemini-2.5-flash',
      } as ModelConfig,
    } as Record<Tier, ModelConfig>,

    // Language-specific model overrides for COMPLEX tier
    // Maps (language) → ModelConfig to use if cheaper models fail eval
    LANGUAGE_MODEL_OVERRIDES: {
      si: {
        COMPLEX: process.env.MODEL_COMPLEX_SI || 'google/gemini-2.5-pro',
      },
      ta: {
        COMPLEX: process.env.MODEL_COMPLEX_TA || 'google/gemini-2.5-pro',
      },
    },
  }
}

/**
 * Convenience: select model for a given (tier, language) pair.
 * Looks up LANGUAGE_MODEL_OVERRIDES first, then falls back to MODEL_REGISTRY.
 */
export function getModelForTierAndLanguage(
  registry: ReturnType<typeof getModelRegistry>,
  tier: Tier,
  language: Language,
): ModelConfig {
  const override = (registry.LANGUAGE_MODEL_OVERRIDES as Record<string, Record<string, string>>)?.[
    language
  ]?.[tier]
  if (override) {
    return {
      tier,
      modelId: override,
      inputCostPerM: registry.MODEL_REGISTRY[tier].inputCostPerM,
      outputCostPerM: registry.MODEL_REGISTRY[tier].outputCostPerM,
      maxOutputTokens: registry.MODEL_REGISTRY[tier].maxOutputTokens,
      fallbackModelId: registry.MODEL_REGISTRY[tier].fallbackModelId,
    }
  }
  return registry.MODEL_REGISTRY[tier]
}
