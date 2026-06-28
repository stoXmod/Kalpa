import { createMCPClient } from '@ai-sdk/mcp'
async function test() {
  const url = process.env.KAPRUKA_MCP_URL || 'https://mcp.kapruka.com/mcp'
  const mcpClient = await createMCPClient({ transport: { type: 'http', url } })
  const rawClient = mcpClient as any
  const definitions = await rawClient.listTools()
  console.log(JSON.stringify(definitions, null, 2))
}
test().catch(console.error)
