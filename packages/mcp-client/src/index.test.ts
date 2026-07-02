import { expect, test, describe } from 'bun:test'
import { deref, flattenMcpSchema } from './schema-utils'

// Mirrors the actual Kapruka MCP server inputSchema shape for kapruka_search_products
const SEARCH_INPUT_SCHEMA = {
  $defs: {
    SearchProductsInput: {
      additionalProperties: false,
      properties: {
        q: { type: 'string', minLength: 3, maxLength: 200 },
        category: { anyOf: [{ type: 'string' }, { type: 'null' }], default: null },
        limit: { type: 'integer', default: 10, minimum: 1, maximum: 50 },
        cursor: { anyOf: [{ type: 'string' }, { type: 'null' }], default: null },
        in_stock_only: { type: 'boolean', default: false },
        sort: { type: 'string', default: 'relevance' },
        response_format: { type: 'string', default: 'markdown' },
      },
      required: ['q'],
      title: 'SearchProductsInput',
      type: 'object',
    },
  },
  properties: { params: { $ref: '#/$defs/SearchProductsInput' } },
  required: ['params'],
  title: 'kapruka_search_productsArguments',
  type: 'object',
}

// A tool that does NOT have the params wrapper (hypothetical)
const FLAT_SCHEMA = {
  type: 'object',
  properties: { order_number: { type: 'string' } },
  required: ['order_number'],
  additionalProperties: false,
}

// The update_session JSON schema (same shape as in index.ts)
const UPDATE_SESSION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    recipient: {
      type: 'object',
      properties: { name: { type: 'string' }, phone: { type: 'string' } },
      additionalProperties: false,
    },
    delivery: {
      type: 'object',
      properties: {
        address: { type: 'string' },
        city: { type: 'string' },
        date: { type: 'string' },
        location_type: { type: 'string', enum: ['house', 'apartment', 'office', 'other'] },
        instructions: { type: 'string' },
      },
      additionalProperties: false,
    },
    sender: {
      type: 'object',
      properties: { name: { type: 'string' }, anonymous: { type: 'boolean' } },
      additionalProperties: false,
    },
    gift_message: { type: 'string' },
    phase: {
      type: 'string',
      enum: ['browsing', 'cart', 'delivery', 'sender', 'gift', 'confirm', 'ordered'],
    },
  },
  additionalProperties: false,
}

describe('deref', () => {
  test('resolves $ref to inline definition', () => {
    const schema = {
      $defs: { Foo: { type: 'string' } },
      properties: { bar: { $ref: '#/$defs/Foo' } },
    }
    const result = deref(schema, schema) as any
    expect(result.properties.bar).toEqual({ type: 'string' })
  })

  test('drops $defs from output', () => {
    const schema = { $defs: { Foo: {} }, type: 'object' }
    const result = deref(schema, schema) as any
    expect(result.$defs).toBeUndefined()
  })

  test('handles nested $ref resolution', () => {
    const schema = {
      $defs: { Name: { type: 'string' } },
      properties: { nested: { properties: { x: { $ref: '#/$defs/Name' } } } },
    }
    const result = deref(schema, schema) as any
    expect(result.properties.nested.properties.x).toEqual({ type: 'string' })
  })
})

describe('flattenMcpSchema — params-wrapped tools', () => {
  test('detects wrapped schema', () => {
    const { wasWrapped } = flattenMcpSchema(SEARCH_INPUT_SCHEMA)
    expect(wasWrapped).toBe(true)
  })

  test('unwrapped schema has SearchProductsInput properties at top level', () => {
    const { schema } = flattenMcpSchema(SEARCH_INPUT_SCHEMA)
    const props = Object.keys((schema as any).properties ?? {})
    expect(props).toContain('q')
    expect(props).toContain('category')
    expect(props).toContain('limit')
    expect(props).toContain('in_stock_only')
  })

  test('unwrapped schema preserves required: ["q"]', () => {
    const { schema } = flattenMcpSchema(SEARCH_INPUT_SCHEMA)
    expect((schema as any).required).toEqual(['q'])
  })

  test('unwrapped schema has no $defs or $ref', () => {
    const { schema } = flattenMcpSchema(SEARCH_INPUT_SCHEMA)
    const str = JSON.stringify(schema)
    expect(str).not.toContain('$ref')
    expect(str).not.toContain('$defs')
  })
})

describe('flattenMcpSchema — non-wrapped tools', () => {
  test('wasWrapped is false for flat schema', () => {
    const { wasWrapped } = flattenMcpSchema(FLAT_SCHEMA)
    expect(wasWrapped).toBe(false)
  })

  test('schema passes through unchanged', () => {
    const { schema } = flattenMcpSchema(FLAT_SCHEMA)
    expect((schema as any).properties.order_number).toEqual({ type: 'string' })
  })
})

describe('update_session JSON schema', () => {
  test('has all five top-level fields', () => {
    const props = Object.keys(UPDATE_SESSION_JSON_SCHEMA.properties)
    expect(props).toContain('recipient')
    expect(props).toContain('delivery')
    expect(props).toContain('sender')
    expect(props).toContain('gift_message')
    expect(props).toContain('phase')
  })

  test('root has additionalProperties: false', () => {
    expect(UPDATE_SESSION_JSON_SCHEMA.additionalProperties).toBe(false)
  })

  test('has no required fields (all optional)', () => {
    expect((UPDATE_SESSION_JSON_SCHEMA as any).required).toBeUndefined()
  })

  test('phase enum has all seven values', () => {
    expect(UPDATE_SESSION_JSON_SCHEMA.properties.phase.enum).toHaveLength(7)
  })

  test('delivery location_type enum is correct', () => {
    expect(UPDATE_SESSION_JSON_SCHEMA.properties.delivery.properties.location_type.enum).toEqual([
      'house',
      'apartment',
      'office',
      'other',
    ])
  })
})
