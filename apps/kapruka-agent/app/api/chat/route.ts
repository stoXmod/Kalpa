import { createKaprukaClient } from '@kapruka/mcp-client'
import { groq } from '@ai-sdk/groq'
import {
  convertToModelMessages,
  streamText,
  stepCountIs,
  createDataStreamResponse,
  type UIMessage,
} from 'ai'
import { SessionSchema, type ShoppingSession } from '@kapruka/types'
import { buildSystemPrompt } from '@kapruka/agent-persona'
import { checkRateLimit, isLikelyOffTopic, getDeflectionMessage } from '@kapruka/security'
import { ZodError } from 'zod'

export const maxDuration = 60
export const runtime = 'nodejs'

export async function POST(req: Request) {
  // 1. Rate limiting
  const forwarded = req.headers.get('x-forwarded-for') ?? ''
  const ip = forwarded.split(',').at(-1)?.trim() || 'unknown'
  if (!checkRateLimit(ip)) {
    return new Response('Too many requests', { status: 429 })
  }

  // 2. Parse + validate body
  let session: ShoppingSession
  let messages: UIMessage[]

  try {
    const body = await req.json()
    session = SessionSchema.parse(body.session) as ShoppingSession
    messages = body.messages as UIMessage[]
  } catch (err) {
    if (err instanceof ZodError) {
      return new Response('Invalid request format', { status: 400 })
    }
    return new Response('Bad request', { status: 400 })
  }

  // 3. Off-topic pre-check
  const lastUserText =
    messages
      .filter((m) => m.role === 'user')
      .at(-1)
      ?.parts?.filter((p: any) => p.type === 'text')
      ?.map((p: any) => p.text ?? '')
      ?.join('') ?? ''

  if (isLikelyOffTopic(lastUserText)) {
    return createDataStreamResponse({
      execute: (dataStream) => {
        dataStream.writeTextDelta(getDeflectionMessage())
      },
      onError: () => 'Something went wrong — please try again',
    })
  }

  // 4. Connect to Kapruka MCP
  const kaviClient = createKaprukaClient()

  try {
    const sdkClient = await kaviClient.getSDKClient()
    const rawTools = await sdkClient.tools()

    // Wrap tools to use our robust stateful caller
    const tools: any = {}
    for (const [name, tool] of Object.entries(rawTools)) {
      tools[name] = {
        ...tool,
        execute: async (args: any) => {
          // 'args' will already be { params: { ... } } from the LLM based on schema
          // kaviClient.callTool expects the inner params
          return await kaviClient.callTool(name, args.params || args)
        },
      }
    }

    const result = streamText({
      model: groq('llama-3.3-70b-versatile'),
      system: buildSystemPrompt(session),
      messages: await convertToModelMessages(messages),
      tools,
      stopWhen: stepCountIs(10),
      providerOptions: {
        groq: { parallelToolCalls: true },
      },
      onFinish: async () => {
        // cleanup if needed
      },
      onError: (error) => {
        console.error('[Stream error]', error)
      },
    })

    return result.toUIMessageStreamResponse({
      onError: (err) => {
        console.error('[UIMessageStream error]', err)
        return "Something didn't go through — let me try again."
      },
    })
  } catch (err) {
    console.error('[Route error]', err)
    return new Response('Service unavailable — MCP connection failed', { status: 503 })
  }
}
