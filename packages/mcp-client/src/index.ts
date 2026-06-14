import { createMCPClient } from '@ai-sdk/mcp'

/**
 * Robust wrapper for the Kapruka MCP server.
 * Encapsulates session management, header requirements, and parameter wrapping.
 */
export class KaprukaMCPClient {
  private url = 'https://mcp.kapruka.com/mcp'
  private sessionId: string | null = null

  /**
   * Initializes the stateful session with the Kapruka bridge.
   */
  async initialize() {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 0,
        method: 'initialize',
        params: {
          protocolVersion: '2025-11-25',
          capabilities: {},
          clientInfo: { name: 'kapruka-agent', version: '1.0.0' },
        },
      }),
    })

    this.sessionId = res.headers.get('mcp-session-id')
    if (!this.sessionId) throw new Error('Failed to establish Kapruka MCP session')
    return this.sessionId
  }

  /**
   * Calls an MCP tool with automatic parameter wrapping and session tracking.
   */
  async callTool<T = any>(name: string, args: any): Promise<T> {
    if (!this.sessionId) await this.initialize()

    const res = await fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'mcp-session-id': this.sessionId!,
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Math.floor(Math.random() * 1000),
        method: 'tools/call',
        params: {
          name,
          // Kapruka tools expect arguments wrapped in a 'params' object
          arguments: { params: { ...args, response_format: 'json' } },
        },
      }),
    })

    const text = await res.text()
    const match = text.match(/^data: (.*)$/m)
    if (!match) throw new Error(`Invalid response format from ${name}: ${text.slice(0, 100)}`)

    const data = JSON.parse(match[1])
    if (data.error) throw new Error(`${name} failed: ${data.error.message}`)

    const content = data.result.content[0].text
    try {
      return JSON.parse(content) as T
    } catch {
      // Return raw text if not JSON
      return content as unknown as T
    }
  }

  /**
   * Returns a standard Vercel AI SDK compatible client for tools discovery.
   * Note: For actual tool execution, use this.callTool() for stateful stability.
   */
  async getSDKClient() {
    return await createMCPClient({
      transport: {
        type: 'http',
        url: this.url,
        headers: {
          Accept: 'application/json, text/event-stream',
        },
      },
    })
  }

  getSessionId() {
    return this.sessionId
  }
}

/**
 * Factory for the Kapruka Client
 */
export const createKaprukaClient = () => new KaprukaMCPClient()
