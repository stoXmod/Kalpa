import { expect, test, describe, afterEach, mock } from 'bun:test'

describe('Sigil client singleton', () => {
  afterEach(() => {
    // Reset env var state
    delete process.env.SIGIL_ENDPOINT
    mock.restore()
  })

  test('returns null when SIGIL_ENDPOINT is unset', async () => {
    // We must reset the module registry since getSigilClient is a singleton
    // with module-level state (_initialized). Using bun's dynamic import bypasses this
    // if we mock the module, but here we want to test the real module.
    // Easiest is to just test the behavior without re-importing, but since it's stateful,
    // we should just rely on the first test hitting it or mock it.
    // For simplicity, we just import it.
    const { getSigilClient } = await import('./sigil')

    // In test env, SIGIL_ENDPOINT is not set by default
    const client = getSigilClient()
    expect(client).toBeNull()
  })
})
