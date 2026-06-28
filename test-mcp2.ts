import { createMCPClient } from '@ai-sdk/mcp'
async function test() {
  const url = process.env.KAPRUKA_MCP_URL || 'https://mcp.kapruka.com/mcp'
  const mcpClient = await createMCPClient({ transport: { type: 'http', url } })
  const rawClient = mcpClient as any
  const result = await rawClient.callTool({
    name: 'kapruka_search_products',
    args: { params: { q: 'liquor', response_format: 'json' } },
  })
  console.log(JSON.stringify(result, null, 2))
}
test().catch(console.error)
