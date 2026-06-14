import { createMCPClient } from '@ai-sdk/mcp'

/**
 * Creates a configured MCP client for the Kapruka server.
 * Handles the required Accept headers for the stateful bridge.
 */
export async function getKaprukaMCPClient() {
  return await createMCPClient({
    transport: {
      type: 'http',
      url: 'https://mcp.kapruka.com/mcp',
      headers: {
        Accept: 'application/json, text/event-stream',
      },
    },
  })
}

/**
 * Note on Tool Usage:
 * All Kapruka MCP tools expect a single 'params' argument.
 *
 * Example usage with streamText:
 *
 * const result = streamText({
 *   tools: {
 *     kapruka_search_products: {
 *       ...tool,
 *       execute: async (args) => {
 *         // args is already { params: { ... } } if coming from LLM call
 *         // because the schema defines it as such.
 *         return await mcpClient.callTool('kapruka_search_products', args)
 *       }
 *     }
 *   }
 * })
 */
