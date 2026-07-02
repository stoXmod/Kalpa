import type { RetrievedItem, RetrievedContext } from '@kapruka/types'

/**
 * Rough token estimator: 4 characters ≈ 1 token.
 * Good enough for budget capping; no need for a real tokenizer.
 */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}

/**
 * Format a single search result into a compact single-line string for prompt injection.
 *
 * Format: [id] Name | LKR price | in_stock/out_of_stock | type: X | subtype: Y
 *
 * Kept terse so token budget goes further. The agent has full product details
 * available via kapruka_get_product if needed.
 */
export function formatResultLine(item: any): string {
  const id = item.id ?? ''
  const name = item.name ?? ''
  const price =
    item.price?.amount != null ? `LKR ${item.price.amount}` : (item.price ?? 'price unknown')
  const stock = item.in_stock === false ? 'out_of_stock' : 'in_stock'
  const type = item.category?.slug ?? item.attributes?.type ?? ''
  const subtype = item.attributes?.subtype ?? ''
  const attrs = [type, subtype].filter(Boolean).join('/')

  return `[${id}] ${name} | ${price} | ${stock}${attrs ? ` | ${attrs}` : ''}`
}

/**
 * Stage 2: Format raw search results into a token-budgeted retrieval context.
 *
 * - Takes at most `topK` results (hard cap: RETRIEVAL_MAX_K=20)
 * - Stops adding items once `tokenBudget` is reached
 * - Returns `RetrievedContext` ready for system prompt injection
 *
 * @param rawResults  Raw product array from kapruka_search_products
 * @param topK        Max items to include (from RETRIEVAL_TOP_K registry value)
 * @param tokenBudget Max tokens to spend on context (PER_TURN_INPUT_TOKEN_BUDGET)
 */
export function formatRetrievedContext(
  rawResults: any[],
  topK: number,
  tokenBudget: number,
): RetrievedContext {
  if (!rawResults || rawResults.length === 0) {
    return { items: [], tokenEstimate: 0, formattedText: '' }
  }

  const items: RetrievedItem[] = []
  const lines: string[] = []
  let usedTokens = 0

  const header = '## Relevant Products (pre-fetched for grounding)\n'
  usedTokens += estimateTokens(header)

  for (const raw of rawResults.slice(0, topK)) {
    const line = formatResultLine(raw)
    const lineTokens = estimateTokens(line + '\n')

    if (usedTokens + lineTokens > tokenBudget) break

    lines.push(line)
    usedTokens += lineTokens

    items.push({
      id: raw.id ?? '',
      name: raw.name ?? '',
      price: raw.price?.amount ?? 0,
      attributes: {
        type: raw.category?.slug ?? raw.attributes?.type ?? '',
        subtype: raw.attributes?.subtype ?? '',
        stock_level: raw.stock_level ?? '',
      },
      inStock: raw.in_stock !== false,
      score: raw.score ?? 1,
    })
  }

  const formattedText =
    lines.length > 0
      ? header +
        lines.join('\n') +
        '\n\nUse these products as grounding. Do NOT invent product IDs, names, or prices.'
      : ''

  return { items, tokenEstimate: usedTokens, formattedText }
}
