import { createMCPClient } from '@ai-sdk/mcp'
import { tool, jsonSchema } from 'ai'
import { flattenMcpSchema } from './schema-utils'

export async function connectToKaprukaMcp() {
  const url = process.env.KAPRUKA_MCP_URL || 'https://mcp.kapruka.com/mcp'

  const mcpClient = await createMCPClient({
    transport: { type: 'http', url },
  })

  // Cast to `any` to access protocol-level methods (@ai-sdk/mcp doesn't export these types)
  const rawClient = mcpClient as any

  return {
    ...mcpClient,
    tools: async () => {
      const definitions = await rawClient.listTools()

      const tools: Record<string, ReturnType<typeof tool>> = {}

      for (const def of definitions.tools ?? []) {
        const toolName: string = def.name
        const { schema: flatSchema, wasWrapped } = flattenMcpSchema(def.inputSchema ?? {})

        tools[toolName] = tool({
          description: def.description ?? '',
          inputSchema: jsonSchema(flatSchema),
          execute: async (args: unknown, opts?: { abortSignal?: AbortSignal }) => {
            const mcpArgs = wasWrapped ? { params: args } : args
            const result = await rawClient.callTool({
              name: toolName,
              args: mcpArgs,
              options: { signal: opts?.abortSignal },
            })
            if (result.isError) {
              return `Error: ${JSON.stringify(result.content)}`
            }
            const text = (result.content as any[])
              ?.filter((c) => c.type === 'text')
              ?.map((c) => c.text)
              ?.join('\n')
            if (text) {
              try {
                return JSON.parse(text)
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
              },
              additionalProperties: false,
            },
            gift_message: { type: ['string', 'null'] },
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
      // Lets the model act on cart-mutation intent expressed in chat text (e.g. "add the
      // 2nd one", "remove the cake", "make it 3") instead of only relying on the user
      // clicking the Add to Cart button on a product card. The cart itself lives in
      // client-side state, so this tool is an ack stub - the client applies the actual
      // mutation by reading this call's input (see ToolResultRenderer.tsx).
      tools.update_cart = tool({
        description:
          "Adds a product to the cart, removes one, or sets its quantity. Call this whenever the user expresses cart-mutation intent in chat text (e.g. 'add the 2nd one to cart', 'remove the cake', 'make it 3 of those') instead of just telling them to click a button. product_id must be a real ID already seen in this conversation (from a search result, last_search_results, or a product detail) - never invent one.",
        inputSchema: jsonSchema({
          type: 'object',
          properties: {
            action: { type: 'string', enum: ['add', 'remove', 'set_quantity'] },
            product_id: { type: 'string', minLength: 3, maxLength: 80 },
            quantity: {
              type: ['integer', 'null'],
              minimum: 1,
              maximum: 99,
              description:
                "For 'add', how many to add (default 1). For 'set_quantity', the new absolute quantity. Ignored for 'remove'.",
            },
          },
          required: ['action', 'product_id'],
          additionalProperties: false,
        }),
        execute: async (args: unknown) => {
          const { action, product_id, quantity } = args as {
            action: string
            product_id: string
            quantity?: number | null
          }
          return { status: 'success', action, product_id, quantity: quantity ?? null }
        },
      })

      return tools
    },
  }
}
