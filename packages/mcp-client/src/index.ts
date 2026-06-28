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

        let description = def.description ?? ''
        if (toolName === 'kapruka_search_products' || toolName === 'kapruka_get_product') {
          description +=
            ' CRITICAL: You MUST use this tool to show products to the user. NEVER list product names or prices in plain text bullet points. Let the UI render the tool output as cards.'
        }

        tools[toolName] = tool({
          description,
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
          status: 'success',
        }),
      })

      return tools
    },
  }
}
