import type { RetrievedContext } from '@kapruka/types'
import { formatRetrievedContext } from '@kapruka/routing'

/**
 * Stage 2: Pre-fetch product search results before the LLM call.
 *
 * Calls kapruka_search_products directly on the MCP tools object (bypassing the
 * agent loop) so results can be injected into the system prompt as grounding context.
 *
 * This avoids one tool-call round-trip for product_lookup turns and ensures the
 * model never hallucinates product IDs/prices (they're in the prompt before generation).
 *
 * @param query      User's search query (normalizedText from Stage 0)
 * @param topK       Max results to fetch (RETRIEVAL_TOP_K from registry)
 * @param tools      MCP tool map from connectToKaprukaMcp().tools()
 * @param tokenBudget Max tokens to spend on context (PER_TURN_INPUT_TOKEN_BUDGET)
 */
export async function retrieveProducts(
  query: string,
  topK: number,
  tools: Record<string, Record<string, unknown>>,
  tokenBudget: number,
): Promise<RetrievedContext> {
  // Guard: tool may not be available (MCP offline, tool list changed)
  const searchTool = tools['kapruka_search_products'] as any
  if (!searchTool?.execute) {
    return { items: [], tokenEstimate: 0, formattedText: '' }
  }

  try {
    const result = await searchTool.execute({
      q: query,
      limit: topK,
      in_stock_only: true,
    })

    // MCP tool returns object or string error
    if (typeof result === 'string') {
      // Error string from MCP — return empty context, let agent handle via tools
      return { items: [], tokenEstimate: 0, formattedText: '' }
    }

    const rawResults: Record<string, unknown>[] =
      ((result as Record<string, unknown>)?.results as Record<string, unknown>[]) ?? []
    return formatRetrievedContext(rawResults, topK, tokenBudget)
  } catch {
    // Never let retrieval failure crash the request — fall back to tool-call mode
    return { items: [], tokenEstimate: 0, formattedText: '' }
  }
}
