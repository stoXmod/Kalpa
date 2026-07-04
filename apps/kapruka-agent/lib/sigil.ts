/**
 * Sigil SDK client singleton for AI observability.
 *
 * Guards on SIGIL_ENDPOINT — returns null when not configured,
 * making this a no-op in local dev.
 *
 * Must be imported only from server-side code (API routes, handle-turn).
 */
import { SigilClient } from '@grafana/sigil-sdk-js'

// Agent name constants — one per logical role (distinct prompt / tool set).
// These are the primary grouping key in the Sigil Agents tab.
export const AGENT_NAME_DEFLECTION = 'kalpa-deflection'
export const AGENT_NAME_GREETING = 'kalpa-greeting'
export const AGENT_NAME_SHOPPING = 'kalpa-shopping'

// Pulled from package.json at build time.
export const AGENT_VERSION = '0.1.0'

let _client: SigilClient | null = null
let _initialized = false

/**
 * Lazily creates and returns a SigilClient singleton.
 * Returns null when SIGIL_ENDPOINT is not set or initialisation fails.
 */
export function getSigilClient(): SigilClient | null {
  if (_initialized) return _client

  _initialized = true

  const endpoint = process.env.SIGIL_ENDPOINT
  if (!endpoint) {
    console.log('[sigil] SIGIL_ENDPOINT not set — Sigil instrumentation disabled')
    return null
  }

  try {
    _client = new SigilClient({
      // The SDK reads SIGIL_* env vars automatically for generation export config.
      // We only need to set api.endpoint explicitly (it defaults to localhost:8080).
      api: {
        endpoint,
      },
    })

    console.log(`[sigil] Client initialised — endpoint=${endpoint}`)
    return _client
  } catch (err) {
    console.error('[sigil] Failed to initialise client:', err instanceof Error ? err.message : err)
    _client = null
    return null
  }
}

/**
 * Gracefully shuts down the Sigil client (flushes pending exports).
 * Safe to call even if the client was never created.
 */
export async function shutdownSigil(): Promise<void> {
  if (_client) {
    try {
      await _client.shutdown()
      console.log('[sigil] Client shut down')
    } catch (err) {
      console.error('[sigil] Shutdown error:', err instanceof Error ? err.message : err)
    }
  }
}
