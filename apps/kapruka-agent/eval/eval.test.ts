/**
 * Phase 7 eval harness — bun test integration.
 *
 * One describe block per case. Primary assertions: tier, intent,
 * needsRetrieval, needsTools. Language detection is asserted only for
 * cases where it's expected to be reliable (langDetectReliable=true).
 *
 * Run:
 *   bun test apps/kapruka-agent/eval/eval.test.ts
 *
 * Or as part of the full suite:
 *   bun test   (from monorepo root)
 */

import { describe, it, expect } from 'bun:test'
import { normalizeInput, routeTurn } from '@kapruka/routing'
import { EVAL_DATASET } from './dataset'

for (const c of EVAL_DATASET) {
  describe(`[${c.id}] "${c.prompt.slice(0, 50)}"`, () => {
    const historyLength = c.historyLength ?? 0
    const normalized = normalizeInput(c.prompt, { normalizeRomanized: false })
    const routing = routeTurn(normalized, historyLength)

    it(`tier → ${c.tier}`, () => {
      expect(routing.tier).toBe(c.tier)
    })

    it(`intent → ${c.intent}`, () => {
      expect(routing.intent).toBe(c.intent)
    })

    it(`needsRetrieval → ${c.needsRetrieval}`, () => {
      expect(routing.needsRetrieval).toBe(c.needsRetrieval)
    })

    it(`needsTools → ${c.needsTools}`, () => {
      expect(routing.needsTools).toBe(c.needsTools)
    })

    if (c.langDetectReliable) {
      it(`language → ${c.language}`, () => {
        expect(normalized.language).toBe(c.language)
      })
    }
  })
}
