import { describe, it, expect } from 'bun:test'
import { formatResultLine, formatRetrievedContext } from './retrieve'

const FLOWER = {
  id: 'p1',
  name: 'Red Rose Bouquet',
  price: { amount: 1500, currency: 'LKR' },
  in_stock: true,
  stock_level: 'high',
  category: { id: 'c1', name: 'Flowers', slug: 'flowers' },
  attributes: { type: 'flowers', subtype: 'roses' },
}

const CAKE = {
  id: 'p2',
  name: 'Chocolate Birthday Cake',
  price: { amount: 2500, currency: 'LKR' },
  in_stock: true,
  stock_level: 'medium',
  category: { id: 'c2', name: 'Cakes', slug: 'cakes' },
  attributes: { type: 'cakes', subtype: 'chocolate' },
}

const OUT_OF_STOCK = {
  id: 'p3',
  name: 'White Lily Arrangement',
  price: { amount: 1200, currency: 'LKR' },
  in_stock: false,
  stock_level: 'low',
  category: { id: 'c1', name: 'Flowers', slug: 'flowers' },
  attributes: { type: 'flowers', subtype: 'lilies' },
}

// ---------------------------------------------------------------------------
// formatResultLine
// ---------------------------------------------------------------------------

describe('formatResultLine', () => {
  it('includes id, name, price, stock, attrs', () => {
    const line = formatResultLine(FLOWER)
    expect(line).toContain('[p1]')
    expect(line).toContain('Red Rose Bouquet')
    expect(line).toContain('LKR 1500')
    expect(line).toContain('in_stock')
    expect(line).toContain('flowers')
  })

  it('marks out-of-stock items', () => {
    const line = formatResultLine(OUT_OF_STOCK)
    expect(line).toContain('out_of_stock')
    expect(line).not.toContain('in_stock')
  })

  it('handles missing price gracefully', () => {
    const line = formatResultLine({ id: 'x', name: 'Test', in_stock: true })
    expect(line).toContain('[x]')
    expect(line).toContain('price unknown')
  })

  it('handles missing id gracefully', () => {
    const line = formatResultLine({ name: 'No ID', price: { amount: 100 }, in_stock: true })
    expect(line).toContain('[]')
    expect(line).toContain('No ID')
  })
})

// ---------------------------------------------------------------------------
// formatRetrievedContext
// ---------------------------------------------------------------------------

describe('formatRetrievedContext', () => {
  it('returns empty context for empty results', () => {
    const ctx = formatRetrievedContext([], 8, 4000)
    expect(ctx.items).toHaveLength(0)
    expect(ctx.tokenEstimate).toBe(0)
    expect(ctx.formattedText).toBe('')
  })

  it('returns empty context for null results', () => {
    const ctx = formatRetrievedContext(null as any, 8, 4000)
    expect(ctx.formattedText).toBe('')
  })

  it('includes header in formattedText', () => {
    const ctx = formatRetrievedContext([FLOWER], 8, 4000)
    expect(ctx.formattedText).toContain('## Relevant Products')
  })

  it('includes anti-hallucination instruction', () => {
    const ctx = formatRetrievedContext([FLOWER], 8, 4000)
    expect(ctx.formattedText).toContain('Do NOT invent product IDs')
  })

  it('respects topK cap', () => {
    const ctx = formatRetrievedContext([FLOWER, CAKE, OUT_OF_STOCK], 2, 4000)
    expect(ctx.items).toHaveLength(2)
    expect(ctx.formattedText).not.toContain('p3')
  })

  it('respects token budget — stops before exceeding', () => {
    // Budget so tight only header fits (~12 tokens), no items
    const ctx = formatRetrievedContext([FLOWER, CAKE], 8, 15)
    expect(ctx.items).toHaveLength(0)
    expect(ctx.tokenEstimate).toBeLessThanOrEqual(15)
  })

  it('maps items to RetrievedItem shape', () => {
    const ctx = formatRetrievedContext([FLOWER], 8, 4000)
    expect(ctx.items[0]).toMatchObject({
      id: 'p1',
      name: 'Red Rose Bouquet',
      price: 1500,
      inStock: true,
    })
  })

  it('marks out-of-stock items in RetrievedItem', () => {
    const ctx = formatRetrievedContext([OUT_OF_STOCK], 8, 4000)
    expect(ctx.items[0].inStock).toBe(false)
  })

  it('tokenEstimate grows with result count', () => {
    const ctx1 = formatRetrievedContext([FLOWER], 8, 4000)
    const ctx2 = formatRetrievedContext([FLOWER, CAKE], 8, 4000)
    expect(ctx2.tokenEstimate).toBeGreaterThan(ctx1.tokenEstimate)
  })
})
