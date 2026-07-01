/**
 * handleTurn — Stage 0→4 orchestrator for a single chat turn.
 *
 * Extracted from route.ts so the Next.js handler stays thin
 * (rate-limit + parse → handleTurn → Response).
 *
 * Stages:
 *   0  normalizeInput   — language + script detection (no LLM)
 *   1  routeTurn        — tier + intent heuristic (no LLM)
 *   2  retrieveProducts — pre-fetch MCP search (only when needsRetrieval)
 *   3  streamText       — model selected via registry; SIMPLE skips MCP entirely
 *   4  onFinish         — cost accounting + TurnTelemetry (fire-and-forget)
 *
 * SIMPLE turns (greeting_smalltalk at depth 0–3) NEVER open an MCP connection —
 * that's the primary latency + cost saving of the tiered routing architecture.
 */

import { streamText, stepCountIs, convertToModelMessages } from 'ai'
import { openrouter } from '@openrouter/ai-sdk-provider'
import { connectToKaprukaMcp } from '@kapruka/mcp-client'
import { isLikelyOffTopic, getDeflectionMessage } from '@kapruka/security'
import { buildStableSystemPrompt, buildVolatileSuffix } from '@kapruka/agent-persona'
import type { ShoppingSession } from '@kapruka/types'
import { normalizeInput, routeTurn, computeCostUsd, extractTokenUsage } from '@kapruka/routing'
import { getModelForTierAndLanguage } from './config.server'
import type { getModelRegistry } from './config.server'
import { emitTurnTelemetry } from './telemetry'
// import { retrieveProducts } from './retrieve' // disabled — see Stage 2 comment above

export interface HandleTurnParams {
  session: ShoppingSession
  messages: any[]
  lastUserText: string
  standardMessages: any[] // defensive-mapped messages for convertToModelMessages
  requestId: string
  turnStartMs: number
  registry: ReturnType<typeof getModelRegistry>
}

export async function handleTurn({
  session,
  messages,
  lastUserText,
  standardMessages,
  requestId,
  turnStartMs,
  registry,
}: HandleTurnParams): Promise<Response> {
  // ── Stage 0: Normalize input ──────────────────────────────────────────────
  const normalizedInput = normalizeInput(lastUserText, {
    normalizeRomanized: registry.NORMALIZE_ROMANIZED,
  })

  // ── Stage 1: Route turn ───────────────────────────────────────────────────
  const historyLength = messages.filter((m: any) => m.role === 'user').length
  const routing = routeTurn(normalizedInput, historyLength)

  // Stable system prompt prefix — same across turns, cache-friendly.
  // Volatile suffix (session state) appended after; retrieved context appended last.
  const stablePrompt = buildStableSystemPrompt()

  // ── Off-topic deflection (pre-routing gate) ───────────────────────────────
  if (isLikelyOffTopic(lastUserText)) {
    const simpleConfig = getModelForTierAndLanguage(registry, 'SIMPLE', normalizedInput.language)
    const deflectionResult = streamText({
      model: openrouter(simpleConfig.modelId),
      system: `You are Kavi, an AI shopping guide for Kapruka.com.
The user has asked something off-topic.
Please politely deflect them back to shopping for cakes, flowers and gifts.
Suggested message: ${getDeflectionMessage()}`,
      messages: await convertToModelMessages(standardMessages),
      maxOutputTokens: simpleConfig.maxOutputTokens,
      maxRetries: 1,
      onFinish: async ({ totalUsage }) => {
        const usage = extractTokenUsage(totalUsage)
        emitTurnTelemetry({
          requestId,
          language: normalizedInput.language,
          script: normalizedInput.script,
          tier: 'SIMPLE',
          intent: 'off_topic_deflection',
          reply: '',
          modelUsed: simpleConfig.modelId,
          usage,
          costUsd: computeCostUsd(usage, simpleConfig),
          latencyMs: Date.now() - turnStartMs,
          cacheHit: usage.cachedInputTokens > 0,
        })
      },
    })
    return deflectionResult.toUIMessageStreamResponse()
  }

  // ── SIMPLE path: greeting / small-talk — NO MCP, no retrieval ─────────────
  // Key cost + latency saving: skip connectToKaprukaMcp() entirely.
  if (!routing.needsTools) {
    const simpleConfig = getModelForTierAndLanguage(registry, 'SIMPLE', normalizedInput.language)
    const volatileSuffix = buildVolatileSuffix(session)
    const simpleResult = streamText({
      model: openrouter(simpleConfig.modelId),
      system: `${stablePrompt}\n\n${volatileSuffix}`,
      messages: await convertToModelMessages(standardMessages),
      maxOutputTokens: simpleConfig.maxOutputTokens,
      stopWhen: stepCountIs(1),
      maxRetries: 1,
      onFinish: async ({ totalUsage }) => {
        const usage = extractTokenUsage(totalUsage)
        emitTurnTelemetry({
          requestId,
          language: normalizedInput.language,
          script: normalizedInput.script,
          tier: 'SIMPLE',
          intent: routing.intent,
          reply: '',
          modelUsed: simpleConfig.modelId,
          usage,
          costUsd: computeCostUsd(usage, simpleConfig),
          latencyMs: Date.now() - turnStartMs,
          cacheHit: usage.cachedInputTokens > 0,
        })
      },
    })
    return simpleResult.toUIMessageStreamResponse({
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[Stream Error — SIMPLE]', msg)
        return process.env.NODE_ENV === 'development'
          ? msg
          : 'Something went wrong — please try again'
      },
    })
  }

  // ── Full path: MCP + optional retrieval + selected model ──────────────────

  // Stage 3 setup: open MCP
  const mcpClient = await connectToKaprukaMcp()
  const tools = await mcpClient.tools()

  // Stage 2: pre-fetch disabled for tool-enabled paths.
  // Pre-fetching with the raw user sentence produces poor MCP search queries
  // and injects irrelevant products into the system prompt. The LLM then calls
  // kapruka_search_products itself with a refined query — causing a two-step
  // wrong-answer-then-apology pattern. Let the LLM drive search via tools.
  // Pre-fetch can be re-enabled here once query extraction is implemented.

  // Model + step budget
  const modelConfig = getModelForTierAndLanguage(registry, routing.tier, normalizedInput.language)
  // SIMPLE=1 (handled above).
  // STANDARD=1: product search never needs sequential steps — the AI calls
  //   update_session + kapruka_search_products in parallel within one step.
  //   AI SDK creates a NEW message per step, so stepCountIs(2) produces two
  //   separate chat bubbles with duplicated content.
  // COMPLEX=3: checkout needs sequential steps (check_delivery → confirm →
  //   create_order), so preserve ≥ current depth.
  const stepBudget = routing.tier === 'STANDARD' ? 1 : 3

  // System prompt: stable prefix (cacheable) + volatile session
  const volatileSuffix = buildVolatileSuffix(session)
  const systemPrompt = `${stablePrompt}\n\n${volatileSuffix}`

  // Stage 3: stream
  const result = streamText({
    model: openrouter(modelConfig.modelId),
    system: systemPrompt,
    messages: await convertToModelMessages(standardMessages),
    tools,
    stopWhen: stepCountIs(stepBudget),
    maxOutputTokens: modelConfig.maxOutputTokens,
    maxRetries: 1,
    onFinish: async ({ totalUsage }) => {
      await mcpClient.close()
      // Stage 4: telemetry — fire-and-forget, never block the stream
      const usage = extractTokenUsage(totalUsage)
      emitTurnTelemetry({
        requestId,
        language: normalizedInput.language,
        script: normalizedInput.script,
        tier: routing.tier,
        intent: routing.intent,
        reply: '',
        modelUsed: modelConfig.modelId,
        usage,
        costUsd: computeCostUsd(usage, modelConfig),
        latencyMs: Date.now() - turnStartMs,
        cacheHit: usage.cachedInputTokens > 0,
      })
    },
  })

  return result.toUIMessageStreamResponse({
    // Do not forward thinking tokens to the client — Gemini 2.5 generates
    // reasoning parts that would otherwise render visibly in the chat UI.
    sendReasoning: false,
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[Stream Error]', msg)
      return process.env.NODE_ENV === 'development'
        ? msg
        : 'Something went wrong — please try again'
    },
  })
}
