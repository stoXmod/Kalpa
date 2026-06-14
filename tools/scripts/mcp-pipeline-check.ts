/**
 * Kapruka MCP Full Pipeline Verification
 *
 * Uses the @kapruka/mcp-client package.
 */

import { createKaprukaClient } from '../../packages/mcp-client/src/index.ts'

async function runPipeline() {
  console.log('🏁 INITIALIZING KAVI CLIENT...')
  const kavi = createKaprukaClient()

  try {
    const sessionId = await kavi.initialize()
    console.log(`✅ Session established: ${sessionId}`)

    // 1. Categories
    console.log('\n📂 TESTING: kapruka_list_categories')
    const categories = await kavi.callTool('kapruka_list_categories', { depth: 1 })
    console.log(`✅ Found ${categories.categories?.length || 0} categories.`)

    // Pick a product
    const productId = 'cake00ka002034'

    // 2. Search
    console.log('\n🔍 TESTING: kapruka_search_products')
    await kavi.callTool('kapruka_search_products', { q: 'cake', limit: 1 })
    console.log('✅ Search call completed')

    // 3. Product Detail
    console.log('\n📦 TESTING: kapruka_get_product')
    const product = await kavi.callTool('kapruka_get_product', { product_id: productId })
    console.log(`✅ Fetched: ${product.name}`)

    // 4. Delivery Check
    console.log('\n🚚 TESTING: kapruka_check_delivery')
    const delivery = await kavi.callTool('kapruka_check_delivery', {
      city: 'Colombo 03',
      product_id: productId,
    })
    console.log(`✅ Delivery Rate: LKR ${delivery.rate}`)

    // 5. Create Order
    console.log('\n💳 TESTING: kapruka_create_order')
    const order = await kavi.callTool('kapruka_create_order', {
      cart: [{ product_id: productId, quantity: 1, icing_text: 'Package Verify' }],
      recipient: { name: 'Test User', phone: '0771234567' },
      delivery: { address: '123 Galle Rd', city: 'Colombo 03', date: '2026-06-25' },
      sender: { name: 'Kavi Package', anonymous: false },
    })
    console.log(`✅ Order Ref: ${order.order_ref}`)
    console.log(`✅ Checkout URL: ${order.checkout_url.slice(0, 40)}...`)

    console.log('\n🌟 PACKAGE VERIFIED SUCCESSFULLY!')
  } catch (err: any) {
    console.error(`\n❌ VERIFICATION FAILED: ${err.message}`)
    process.exit(1)
  }
}

runPipeline()
