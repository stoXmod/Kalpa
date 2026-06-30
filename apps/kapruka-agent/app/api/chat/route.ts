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
import { computeCostUsd, extractTokenUsage } from '@kapruka/routing'
import { emitTurnTelemetry } from '../../../lib/telemetry'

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

    if (isLikelyOffTopic(lastUserText)) {
      // Off-topic: SIMPLE tier (no MCP, cheap model)
      const simpleConfig = getModelForTierAndLanguage(registry, 'SIMPLE', 'en')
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

    // 4. Connect to Kapruka MCP
    const mcpClient = await connectToKaprukaMcp()
    const tools = await mcpClient.tools()

    // 5. Select model via registry (STANDARD tier until Phase 3 router is wired)
    // Phase 3 will call routeTurn() to determine tier + intent dynamically.
    // TODO(Phase 3): replace hardcoded 'STANDARD'/'en' with routeTurn() output.
    const modelConfig = getModelForTierAndLanguage(registry, 'STANDARD', 'en')

    // 6. Stream text with OpenRouter + MCP tools
    const result = streamText({
      model: openrouter(modelConfig.modelId),
      system: buildSystemPrompt(session),
      messages: await convertToModelMessages(standardMessages),
      tools,
      stopWhen: stepCountIs(3),
      maxOutputTokens: modelConfig.maxOutputTokens,
      maxRetries: 1,
      onFinish: async ({ totalUsage }) => {
        await mcpClient.close()
        const usage = extractTokenUsage(totalUsage)
        // Fire-and-forget telemetry — do NOT await before returning stream
        emitTurnTelemetry({
          requestId,
          language: 'en',
          script: 'romanized',
          tier: 'STANDARD',
          intent: 'unknown', // Phase 3 will populate from routeTurn()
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
