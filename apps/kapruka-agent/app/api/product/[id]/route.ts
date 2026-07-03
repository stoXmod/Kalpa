import { NextResponse } from 'next/server'
import { connectToKaprukaMcp } from '@kapruka/mcp-client'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const mcp = await connectToKaprukaMcp()
    const tools = await mcp.tools()
    const getProductTool = tools['kapruka_get_product']

    if (!getProductTool) {
      throw new Error('Tool kapruka_get_product not found')
    }

    // @ts-expect-error - MCP tool type might not match exact signature
    const result = await getProductTool.execute({ product_id: id, response_format: 'json' })

    return NextResponse.json(result)
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
