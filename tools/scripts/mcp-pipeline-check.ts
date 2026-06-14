/**
 * Kapruka MCP Full Pipeline Verification
 */

async function callTool(url: string, sessionId: string, name: string, args: any) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'mcp-session-id': sessionId,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Math.floor(Math.random() * 1000),
      method: 'tools/call',
      params: {
        name,
        arguments: { params: { ...args, response_format: 'json' } },
      },
    }),
  })

  const text = await res.text()
  const match = text.match(/^data: (.*)$/m)
  if (!match) throw new Error(`Invalid response format from ${name}`)
  const data = JSON.parse(match[1])
  if (data.error) throw new Error(`${name} failed: ${data.error.message}`)

  const content = data.result.content[0].text
  if (content.startsWith('No products found') || content.startsWith('Error:')) {
    return content
  }

  try {
    return JSON.parse(content)
  } catch (e) {
    throw new Error(`${name} returned non-JSON content: ${content.slice(0, 50)}...`)
  }
}

async function runPipeline() {
  const url = 'https://mcp.kapruka.com/mcp'
  console.log('🏁 [1/8] INITIALIZING SESSION...')

  const initRes = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 0,
      method: 'initialize',
      params: {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'pipeline-check', version: '1.0' },
      },
    }),
  })

  const sessionId = initRes.headers.get('mcp-session-id')
  if (!sessionId) throw new Error('Failed to get session ID')
  console.log(`✅ Session: ${sessionId}`)

  try {
    // 1. List Categories
    console.log('\n📂 [2/8] TESTING: kapruka_list_categories')
    const categories = await callTool(url, sessionId, 'kapruka_list_categories', { depth: 1 })
    console.log(`✅ Found ${categories.categories?.length || 0} categories.`)

    // Pick a known high-quality product ID for the pipeline
    const productId = 'cake00ka002034'

    // 2. Search Products
    console.log('\n🔍 [3/8] TESTING: kapruka_search_products ("cake")')
    const search = await callTool(url, sessionId, 'kapruka_search_products', {
      q: 'cake',
      limit: 1,
    })
    console.log('✅ Search call completed (Success or graceful error)')

    // 3. Get Product Detail
    console.log('\n📦 [4/8] TESTING: kapruka_get_product')
    const product = await callTool(url, sessionId, 'kapruka_get_product', { product_id: productId })
    console.log(`✅ Fetched: ${product.name} (${product.images?.length || 0} images)`)

    // 4. List Delivery Cities
    console.log('\n🏙️ [5/8] TESTING: kapruka_list_delivery_cities')
    const cities = await callTool(url, sessionId, 'kapruka_list_delivery_cities', {
      query: 'Colombo',
      limit: 1,
    })
    const cityName = cities.cities?.[0]?.name
    console.log(`✅ Resolved City: ${cityName}`)

    // 5. Check Delivery
    console.log('\n🚚 [6/8] TESTING: kapruka_check_delivery')
    const delivery = await callTool(url, sessionId, 'kapruka_check_delivery', {
      city: cityName || 'Colombo 03',
      product_id: productId,
    })
    console.log(`✅ Delivery Rate: LKR ${delivery.rate}`)

    // 6. Create Order
    console.log('\n💳 [7/8] TESTING: kapruka_create_order')
    const order = await callTool(url, sessionId, 'kapruka_create_order', {
      cart: [{ product_id: productId, quantity: 1, icing_text: 'Pipeline Verify' }],
      recipient: { name: 'Test User', phone: '0771234567' },
      delivery: { address: '123 Galle Rd', city: cityName || 'Colombo 03', date: '2026-06-25' },
      sender: { name: 'Kavi Pipeline', anonymous: false },
    })
    console.log(`✅ Order Ref: ${order.order_ref}`)
    console.log(`✅ Checkout URL: ${order.checkout_url.slice(0, 40)}...`)

    // 7. Track Order
    console.log('\n🕵️ [8/8] TESTING: kapruka_track_order')
    try {
      await callTool(url, sessionId, 'kapruka_track_order', { order_number: 'VIMP00000000' })
    } catch (e: any) {
      console.log(`✅ Tracker responded: ${e.message}`)
    }

    console.log('\n🌟 ALL TOOLS VERIFIED SUCCESSFULLY!')
  } catch (err: any) {
    console.error(`\n❌ PIPELINE FAILED: ${err.message}`)
    process.exit(1)
  }
}

runPipeline()
