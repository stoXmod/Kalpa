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

    // @ts-ignore
    const result = await getProductTool.execute({ product_id: id, response_format: 'json' })

    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
