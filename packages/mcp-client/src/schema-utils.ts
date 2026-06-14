// Recursively resolve $ref pointers against the root schema, dropping $defs.
export function deref(node: unknown, root: Record<string, unknown>): unknown {
  if (!node || typeof node !== 'object') return node
  if (Array.isArray(node)) return node.map((n) => deref(n, root))
  const obj = node as Record<string, unknown>
  if ('$ref' in obj && typeof obj.$ref === 'string') {
    const path = obj.$ref.replace(/^#\//, '').split('/')
    let resolved: unknown = root
    for (const key of path) resolved = (resolved as Record<string, unknown>)?.[key]
    return deref(resolved ?? {}, root)
  }
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (k === '$defs') continue
    out[k] = deref(v, root)
  }
  return out
}

// MCP server wraps every tool's args in a `params` field:
// { required: ["params"], properties: { params: { $ref: "#/$defs/XxxInput" } } }
// Unwrap so the model sees a flat schema, and flag whether wrapping is needed on execute.
export function flattenMcpSchema(rawSchema: Record<string, unknown>): {
  schema: Record<string, unknown>
  wasWrapped: boolean
} {
  const props = rawSchema.properties as Record<string, unknown> | undefined
  const req = rawSchema.required as string[] | undefined
  const isWrapped = req?.length === 1 && req[0] === 'params' && props?.params

  if (isWrapped) {
    const inner = deref(props!.params, rawSchema)
    return { schema: inner as Record<string, unknown>, wasWrapped: true }
  }

  return { schema: deref(rawSchema, rawSchema) as Record<string, unknown>, wasWrapped: false }
}
