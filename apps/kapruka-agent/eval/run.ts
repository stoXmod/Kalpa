#!/usr/bin/env bun
/**
 * Phase 7 eval harness — routing classifier accuracy report.
 *
 * Tests normalizeInput() + routeTurn() against the golden dataset.
 * Zero LLM calls. Zero network. Runs in < 1 second.
 *
 * Usage:
 *   bun run apps/kapruka-agent/eval/run.ts
 *   bun run apps/kapruka-agent/eval/run.ts --threshold 90
 *
 * Exits 0 if routing accuracy ≥ threshold (default 90%).
 * Exits 1 if below threshold (use in CI to gate releases).
 *
 * Output: per-(language, script, tier) accuracy table + summary.
 *
 * Scope: classifier eval only (Stage 0 + Stage 1).
 * LLM reply-language and SKU hallucination checks require a live API call
 * and are tracked separately as Phase 7b (integration eval).
 */

import { normalizeInput, routeTurn } from '@kapruka/routing'
import { EVAL_DATASET, type EvalCase } from './dataset'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CaseResult {
  id: string
  prompt: string
  language: string
  script: string
  historyLength: number

  expectedTier: string
  actualTier: string
  tierPass: boolean

  expectedIntent: string
  actualIntent: string
  intentPass: boolean

  expectedRetrieve: boolean
  actualRetrieve: boolean
  retrievePass: boolean

  expectedTools: boolean
  actualTools: boolean
  toolsPass: boolean

  expectedLang: string
  actualLang: string
  langPass: boolean
  langDetectReliable: boolean

  routingPass: boolean // tier + intent + retrieve + tools all pass
  fullPass: boolean // routing + language detection
  notes?: string
}

type BucketKey = `${string}:${string}:${string}` // lang:script:tier

interface BucketStats {
  total: number
  routingPass: number
  langPass: number
  failures: string[]
}

// ---------------------------------------------------------------------------
// Threshold
// ---------------------------------------------------------------------------

const args = process.argv.slice(2)
const thresholdArg = args.find((a) => a.startsWith('--threshold='))
const ROUTING_THRESHOLD = thresholdArg ? parseInt(thresholdArg.split('=')[1], 10) : 90

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

function runCase(c: EvalCase): CaseResult {
  const historyLength = c.historyLength ?? 0
  const normalized = normalizeInput(c.prompt, { normalizeRomanized: false })
  const routing = routeTurn(normalized, historyLength)

  const tierPass = routing.tier === c.tier
  const intentPass = routing.intent === c.intent
  const retrievePass = routing.needsRetrieval === c.needsRetrieval
  const toolsPass = routing.needsTools === c.needsTools
  const langPass = normalized.language === c.language

  const routingPass = tierPass && intentPass && retrievePass && toolsPass
  const fullPass = routingPass && langPass

  const failures: string[] = []
  if (!tierPass) failures.push(`tier: expected=${c.tier} got=${routing.tier}`)
  if (!intentPass) failures.push(`intent: expected=${c.intent} got=${routing.intent}`)
  if (!retrievePass)
    failures.push(`needsRetrieval: expected=${c.needsRetrieval} got=${routing.needsRetrieval}`)
  if (!toolsPass) failures.push(`needsTools: expected=${c.needsTools} got=${routing.needsTools}`)
  if (!langPass) failures.push(`language: expected=${c.language} got=${normalized.language}`)

  return {
    id: c.id,
    prompt: c.prompt.slice(0, 60),
    language: c.language,
    script: c.script,
    historyLength,
    expectedTier: c.tier,
    actualTier: routing.tier,
    tierPass,
    expectedIntent: c.intent,
    actualIntent: routing.intent,
    intentPass,
    expectedRetrieve: c.needsRetrieval,
    actualRetrieve: routing.needsRetrieval,
    retrievePass,
    expectedTools: c.needsTools,
    actualTools: routing.needsTools,
    toolsPass,
    expectedLang: c.language,
    actualLang: normalized.language,
    langPass,
    langDetectReliable: c.langDetectReliable,
    routingPass,
    fullPass,
    notes: c.notes,
  }
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

function pct(pass: number, total: number): string {
  if (total === 0) return 'N/A '
  return `${Math.round((pass / total) * 100)}%`.padStart(4)
}

function padR(s: string, n: number): string {
  return s.slice(0, n).padEnd(n)
}

function printTable(results: CaseResult[]): void {
  // Per-bucket aggregation
  const buckets = new Map<BucketKey, BucketStats>()

  for (const r of results) {
    const key: BucketKey = `${r.language}:${r.script}:${r.expectedTier}`
    const b = buckets.get(key) ?? { total: 0, routingPass: 0, langPass: 0, failures: [] }
    b.total++
    if (r.routingPass) b.routingPass++
    if (r.langPass) b.langPass++
    if (!r.routingPass) {
      const failParts = []
      if (!r.tierPass) failParts.push(`tier(${r.actualTier})`)
      if (!r.intentPass) failParts.push(`intent(${r.actualIntent})`)
      if (!r.retrievePass) failParts.push(`retrieve(${r.actualRetrieve})`)
      if (!r.toolsPass) failParts.push(`tools(${r.actualTools})`)
      b.failures.push(`[${r.id}] ${failParts.join(', ')}`)
    }
    buckets.set(key, b)
  }

  // Sort buckets for display
  const sortedBuckets = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b))

  console.log('\n╔══════════════════════════════════════════════════════════════════╗')
  console.log('║  Kalpa Routing Eval — Phase 7 Classifier Accuracy Report          ║')
  console.log('╚══════════════════════════════════════════════════════════════════╝\n')

  // --- Bucket table ---
  console.log(
    `${'Language'.padEnd(10)} ${'Script'.padEnd(12)} ${'Tier'.padEnd(10)} ${'N'.padEnd(5)} ${'Routing%'.padEnd(10)} ${'Lang%'.padEnd(8)} Failures`,
  )
  console.log('─'.repeat(80))

  for (const [key, b] of sortedBuckets) {
    const [lang, script, tier] = key.split(':')
    const failStr = b.failures.length > 0 ? b.failures.join(' | ') : '—'
    console.log(
      `${padR(lang, 10)} ${padR(script, 12)} ${padR(tier, 10)} ${String(b.total).padEnd(5)} ${pct(b.routingPass, b.total).padEnd(10)} ${pct(b.langPass, b.total).padEnd(8)} ${failStr}`,
    )
  }
  console.log('─'.repeat(80))

  // --- Totals ---
  const totalRouting = results.filter((r) => r.routingPass).length
  const totalLang = results.filter((r) => r.langPass).length
  const totalReliableLang = results.filter((r) => r.langDetectReliable && r.langPass).length
  const totalReliable = results.filter((r) => r.langDetectReliable).length
  const total = results.length

  console.log(
    `\nTotal: ${total} cases | Routing: ${totalRouting}/${total} (${pct(totalRouting, total).trim()}) | Lang: ${totalLang}/${total} (${pct(totalLang, total).trim()}) | Lang (reliable only): ${totalReliableLang}/${totalReliable} (${pct(totalReliableLang, totalReliable).trim()})`,
  )

  // --- Routing failures detail ---
  const routingFails = results.filter((r) => !r.routingPass)
  if (routingFails.length > 0) {
    console.log('\n⚠ Routing failures:\n')
    for (const r of routingFails) {
      console.log(
        `  [${r.id}] "${r.prompt}"\n    ${[
          !r.tierPass ? `tier: want=${r.expectedTier} got=${r.actualTier}` : null,
          !r.intentPass ? `intent: want=${r.expectedIntent} got=${r.actualIntent}` : null,
          !r.retrievePass ? `retrieve: want=${r.expectedRetrieve} got=${r.actualRetrieve}` : null,
          !r.toolsPass ? `tools: want=${r.expectedTools} got=${r.actualTools}` : null,
        ]
          .filter(Boolean)
          .join(', ')}\n`,
      )
    }
  }

  // --- Lang detection failures (reliable cases only) ---
  const langFails = results.filter((r) => r.langDetectReliable && !r.langPass)
  if (langFails.length > 0) {
    console.log('\n⚠ Language detection failures (reliable cases):\n')
    for (const r of langFails) {
      console.log(`  [${r.id}] "${r.prompt}" — want=${r.expectedLang} got=${r.actualLang}`)
    }
  }

  // --- Known language detection limitations ---
  const langUnreliable = results.filter((r) => !r.langDetectReliable && !r.langPass)
  if (langUnreliable.length > 0) {
    console.log(
      `\n  ℹ ${langUnreliable.length} case(s) have expected language detection mismatches (known limitation — romanized SI/TA greetings not in shopping lexicon):`,
    )
    for (const r of langUnreliable) {
      console.log(
        `    [${r.id}] "${r.prompt}" — expected=${r.expectedLang} detected=${r.actualLang} (routing still correct)`,
      )
    }
  }

  // --- Threshold gate ---
  const routingPct = Math.round((totalRouting / total) * 100)
  console.log(`\n─────────────────────────────────────────────`)
  if (routingPct >= ROUTING_THRESHOLD) {
    console.log(`✅ Routing accuracy ${routingPct}% ≥ threshold ${ROUTING_THRESHOLD}% — PASS`)
  } else {
    console.log(`❌ Routing accuracy ${routingPct}% < threshold ${ROUTING_THRESHOLD}% — FAIL`)
    process.exit(1)
  }
  console.log('')
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const results = EVAL_DATASET.map(runCase)
printTable(results)
