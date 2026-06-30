import { streamText, stepCountIs, convertToModelMessages } from 'ai'
import { openrouter } from '@openrouter/ai-sdk-provider'
import { connectToKaprukaMcp } from '@kapruka/mcp-client'
import {
  checkRateLimit,
  isLikelyOffTopic,
  getDeflectionMessage,
  sanitizeMessagesForApi,
  sanitizeSessionForApi,
} from '@kapruka/security'
import { buildSystemPrompt } from '@kapruka/agent-persona'
import { SessionSchema, type ShoppingSession } from '@kapruka/types'
import { ZodError } from 'zod'
import { randomUUID } from 'node:crypto'
import { getModelRegistry, getModelForTierAndLanguage } from '../../../lib/config.server'
import { computeCostUsd, extractTokenUsage, normalizeInput, routeTurn } from '@kapruka/routing'
import { emitTurnTelemetry } from '../../../lib/telemetry'
import { retrieveProducts } from '../../../lib/retrieve'

export const maxDuration = 60

export async function POST(req: Request) {
  // Registry: read per-request (Cloudflare Workers env binds at request time)
  const registry = getModelRegistry()
  const requestId = randomUUID()
  const turnStartMs = Date.now()

  // 1. IP extraction and Rate Limiting
  const forwarded = req.headers.get('x-forwarded-for') ?? ''
  const ip = forwarded.split(',').at(-1)?.trim() || 'anonymous'
  if (!checkRateLimit(ip)) {
    return new Response('Too many requests', { status: 429 })
  }

  try {
    const body = await req.json()
    if (process.env.NODE_ENV === 'development') {
      console.log('API Request Body:', JSON.stringify(body, null, 2))
    }

    // 2. Zod Validation & Sanitization
    let session: ShoppingSession
    let messages: any[]

    try {
      // Frontend should send sanitized session, but we sanitize again defensively
      session = SessionSchema.parse(sanitizeSessionForApi(body.session))
      messages = sanitizeMessagesForApi(body.messages || [])
    } catch (err) {
      if (err instanceof ZodError) {
        if (process.env.NODE_ENV === 'development') {
          console.error('[Validation error]', err.issues)
        }
        return new Response('Invalid request payload', { status: 400 })
      }
      return new Response('Bad request', { status: 400 })
    }

    // 3. Off-topic deflection
    const userMessages = messages.filter((m) => m.role === 'user')
    const lastUserMessage = userMessages.length > 0 ? userMessages[userMessages.length - 1] : null

    let lastUserText = ''
    if (lastUserMessage) {
      if (Array.isArray(lastUserMessage.parts)) {
        lastUserText = lastUserMessage.parts
          .filter((p: any) => p.type === 'text')
          .map((p: any) => p.text ?? '')
          .join('')
      } else if (typeof lastUserMessage.content === 'string') {
        lastUserText = lastUserMessage.content
      }
    }

    // Defensive message part mapping (AI SDK v4+ compatibility)
    // convertToModelMessages expects standard UI messages with `parts` array.
    // If we pass objects without `parts`, it throws "Cannot read properties of undefined (reading 'map')".
    const standardMessages = messages.map((m) => {
      let parts = Array.isArray(m.parts) ? m.parts : [{ type: 'text', text: m.content || '' }]

      return {
        id: m.id,
        role: m.role,
        content: m.content || '',
        parts,
        ...(m.toolInvocations ? { toolInvocations: m.toolInvocations } : {}),
      }
    })

    // Stage 0: normalize input (language + script detection)
    const normalizedInput = normalizeInput(lastUserText, {
      normalizeRomanized: registry.NORMALIZE_ROMANIZED,
    })

    // Stage 1: heuristic routing (zero LLM calls)
    const historyLength = messages.filter((m: any) => m.role === 'user').length
    const routing = routeTurn(normalizedInput, historyLength)

    if (isLikelyOffTopic(lastUserText)) {
      // Off-topic: SIMPLE tier (no MCP, cheap model)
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
            language: 'en',
            script: 'romanized',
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

    // 4. Connect to Kapruka MCP (SIMPLE greetings skip this — no tools needed)
    const mcpClient = await connectToKaprukaMcp()
    const tools = await mcpClient.tools()

    // 5. Stage 2: Pre-fetch product context when router signals needsRetrieval
    // Results injected into system prompt → model is grounded before first token.
    // Failure is silent (returns empty context) → agent falls back to tool-call mode.
    const retrievedContext = routing.needsRetrieval
      ? await retrieveProducts(
          normalizedInput.normalizedText || lastUserText,
          registry.RETRIEVAL_TOP_K,
          tools,
          registry.PER_TURN_INPUT_TOKEN_BUDGET,
        )
      : null

    // 6. Select model via registry using dynamic routing decision
    const modelConfig = getModelForTierAndLanguage(registry, routing.tier, normalizedInput.language)

    // Tier-tuned step budget: SIMPLE=1, STANDARD=2, COMPLEX=3+
    // Keeps COMPLEX ≥ current hard-coded 3 so multi-step checkout flows don't regress.
    const stepBudget = routing.tier === 'SIMPLE' ? 1 : routing.tier === 'STANDARD' ? 2 : 3

    // Build system prompt: stable persona prefix + volatile session/context suffix
    // Stable prefix is cache-friendly; volatile suffix changes per turn.
    const baseSystemPrompt = buildSystemPrompt(session)
    const systemPrompt = retrievedContext?.formattedText
      ? `${baseSystemPrompt}\n\n${retrievedContext.formattedText}`
      : baseSystemPrompt

    // 7. Stream text with OpenRouter + MCP tools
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
        const usage = extractTokenUsage(totalUsage)
        // Fire-and-forget telemetry — do NOT await before returning stream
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
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[Stream Error]', msg)
        return process.env.NODE_ENV === 'development'
          ? msg
          : 'Something went wrong — please try again'
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    const stack = error instanceof Error ? error.stack : ''
    console.error('Chat error:', message, stack)
    return new Response('Internal server error', { status: 500 })
  }
}
