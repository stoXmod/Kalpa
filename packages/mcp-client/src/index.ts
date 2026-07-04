import { createMCPClient } from '@ai-sdk/mcp'
import { tool, jsonSchema } from 'ai'
import { flattenMcpSchema } from './schema-utils'

export async function connectToKaprukaMcp(options?: {
  onCallTool?: (
    toolName: string,
    args: Record<string, unknown>,
    execute: () => Promise<{ isError?: boolean; content?: unknown }>,
  ) => Promise<{ isError?: boolean; content?: unknown }>
}) {
  const url = process.env.KAPRUKA_MCP_URL || 'https://mcp.kapruka.com/mcp'

  const mcpClient = await createMCPClient({
    transport: { type: 'http', url },
  })

  interface RawMcpClient {
    listTools(): Promise<{
      tools: Array<{ name: string; description?: string; inputSchema?: unknown }>
    }>
    callTool(args: {
      name: string
      arguments: unknown
      options?: { signal?: AbortSignal }
    }): Promise<{ isError?: boolean; content?: unknown }>
  }

  // Cast to RawMcpClient to access protocol-level methods (@ai-sdk/mcp doesn't export these types)
  const rawClient = mcpClient as unknown as RawMcpClient

  return {
    ...mcpClient,
    tools: async () => {
      const definitions = await rawClient.listTools()

      const tools: Record<string, unknown> = {}

      for (const def of definitions.tools ?? []) {
        const toolName: string = def.name
        const { schema: flatSchema, wasWrapped } = flattenMcpSchema(
          (def.inputSchema as Record<string, unknown>) ?? {},
        )

        let description = def.description ?? ''

        // Universal anti-loop directive for all MCP tools
        description +=
          ' \n\nCRITICAL: After this tool returns, the UI will automatically render the result. Do NOT call this tool again in the same turn. Simply output a brief conversational confirmation and STOP.'

        if (toolName === 'kapruka_search_products' || toolName === 'kapruka_get_product') {
          description += ' \n\nNote: You must not list product names or prices in plain text.'
        }

        tools[toolName] = tool({
          description,
          inputSchema: jsonSchema(flatSchema),
          execute: async (args: unknown, opts?: { abortSignal?: AbortSignal }) => {
            const mcpArgs = (wasWrapped ? { params: args } : args) as Record<string, unknown>

            // Retry up to 3 times on rate-limit errors with exponential backoff.
            // Parallel tool calls (e.g. update_session + kapruka_search_products)
            // can trigger rate limiting when both hit the MCP server simultaneously.
            let result: { isError?: boolean; content?: unknown } = {}
            let lastError: string | null = null

            const doCall = async () => {
              let res: { isError?: boolean; content?: unknown } = {}
              for (let attempt = 0; attempt < 3; attempt++) {
                if (attempt > 0) {
                  const delayMs = attempt * 1200 // 1.2s, 2.4s
                  console.log(`[mcp] rate-limit retry ${attempt} for ${toolName} in ${delayMs}ms`)
                  await new Promise((r) => setTimeout(r, delayMs))
                }
                res = await rawClient.callTool({
                  name: toolName,
                  arguments: mcpArgs as Record<string, unknown>,
                  options: { signal: opts?.abortSignal },
                })
                if (!res.isError) break
                const errText = JSON.stringify(res.content)
                if (!errText.toLowerCase().includes('rate limit')) break // non-retryable
                lastError = errText
              }
              return res
            }

            try {
              if (options?.onCallTool) {
                result = await options.onCallTool(toolName, mcpArgs, doCall)
              } else {
                result = await doCall()
              }
            } catch (err) {
              return `Error: ${err instanceof Error ? err.message : String(err)}`
            }

            if (result.isError) {
              return `Error: ${lastError ?? JSON.stringify(result.content)}`
            }
            const text = (result.content as Array<{ type?: string; text?: string }>)
              ?.filter((c) => c.type === 'text')
              ?.map((c) => c.text)
              ?.join('\n')
            if (text) {
              try {
                const parsed = JSON.parse(text)
                if (typeof parsed === 'object' && parsed !== null) {
                  ;(parsed as Record<string, unknown>)._ai_instruction =
                    'CRITICAL: The UI has rendered this result. DO NOT call this tool again in this turn. Proceed to output text and STOP.'
                }
                return parsed
              } catch {
                return text
              }
            }
            return result.content
          },
        })
      }

      // Local tool: update_session
      // Uses raw jsonSchema to avoid Zod v3/v4 compat-layer conversion issues.
      tools.update_session = tool({
        description:
          'Updates the current shopping session state. Call whenever you collect new information from the user: recipient details, delivery address, city, date, sender info, or gift message.',
        inputSchema: jsonSchema({
          type: 'object',
          properties: {
            recipient: {
              type: ['object', 'null'],
              properties: {
                name: { type: ['string', 'null'] },
                phone: { type: ['string', 'null'] },
              },
              additionalProperties: false,
            },
            delivery: {
              type: ['object', 'null'],
              properties: {
                address: { type: ['string', 'null'] },
                city: { type: ['string', 'null'] },
                date: { type: ['string', 'null'] },
                location_type: {
                  type: ['string', 'null'],
                  enum: ['house', 'apartment', 'office', 'other', null],
                },
                instructions: { type: ['string', 'null'] },
              },
              additionalProperties: false,
            },
            sender: {
              type: ['object', 'null'],
              properties: {
                name: { type: ['string', 'null'] },
                anonymous: { type: ['boolean', 'null'] },
                email: { type: ['string', 'null'] },
              },
              additionalProperties: false,
            },
            gift_message: { type: ['string', 'null'] },
            special_note: { type: ['string', 'null'] },
            phase: {
              type: 'string',
              enum: ['browsing', 'cart', 'delivery', 'sender', 'gift', 'confirm', 'ordered'],
            },
          },
          additionalProperties: false,
        }),
        execute: async (args: unknown) => ({
          status: 'success',
          updated: Object.keys(args as object),
        }),
      })

      // Local tool: update_cart
      tools.update_cart = tool({
        description:
          "Updates the items in the user's cart based on their explicit chat request. ONLY use this when a user asks to add or remove an item. You MUST provide the exact product ID.",
        inputSchema: jsonSchema({
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  product_id: { type: 'string' },
                  action: { type: 'string', enum: ['add', 'remove', 'set'] },
                  qty: { type: 'number' },
                },
                required: ['product_id', 'action'],
              },
            },
          },
          required: ['items'],
          additionalProperties: false,
        }),
        execute: async (args: unknown) => ({
          status: 'success',
          message:
            "Cart updated successfully. The items are now in the user's cart. CRITICAL: Per Rule 19, you must NOW upsell (ask if they want anything else) IN PLAIN TEXT. DO NOT ask for delivery city or date yet! Wait until they confirm they are done shopping before moving to delivery.",
        }),
      })

      // Local tool: ask_delivery_date
      tools.ask_delivery_date = tool({
        description:
          'Presents a calendar UI to the user to ask for their preferred delivery date. Use this INSTEAD of asking for the date in plain text.',
        inputSchema: jsonSchema({
          type: 'object',
          properties: {},
          additionalProperties: false,
        }),
        execute: async () => ({
          status: 'calendar_shown',
          instruction:
            'The date picker calendar is now displayed to the user. YOU MUST STOP HERE. Do NOT ask any follow-up questions. Do NOT ask for recipient name, address, or any other field. Your turn is over. Wait for the user to select a date from the calendar before you do anything else.',
        }),
      })

      // Local tool: show_order_summary
      tools.show_order_summary = tool({
        description:
          'Displays a full order summary card to the user showing all cart items, pricing, delivery details, recipient, sender, and gift message. Call this when the user has confirmed they are ready to place their order and all required information is collected (cart items, delivery city, delivery date, recipient name). This renders a UI card — do NOT list items or prices in plain text.',
        inputSchema: jsonSchema({
          type: 'object',
          properties: {},
          additionalProperties: false,
        }),
        execute: async () => ({
          status: 'success',
        }),
      })

      return tools
    },
  }
}
