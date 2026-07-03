# Kapruka AI Shopping Agent — Tiered Model Routing Spec

**Component:** Model routing + input normalization + retrieval grounding + telemetry
**Version:** 1.0 — June 2026 (reconciled against the live codebase)
**Status:** Draft — confirm §14 decisions before building
**Audience:** Implementation agent (Claude Code) + human reviewer

> This spec adapts the vendor draft "Tiered Model Routing — Technical Spec" to the
> **actual** Kapruka stack. The draft assumed NestJS + an existing vector store + an
> OpenRouter client. Only the OpenRouter assumption was correct. §2 documents every
> reconciliation; §11 lists the blockers that would otherwise stall the build.

---

## Table of contents

1. [Goals & non-negotiable constraints](#1-goals--non-negotiable-constraints)
2. [Reconciliation with the existing system](#2-reconciliation-with-the-existing-system)
3. [High-level architecture](#3-high-level-architecture)
4. [Stage 0 — Input normalization](#4-stage-0--input-normalization)
5. [Stage 1 — Router (heuristic-first)](#5-stage-1--router-heuristic-first)
6. [Stage 2 — Retrieval (MCP-backed)](#6-stage-2--retrieval-mcp-backed)
7. [Stage 3 — Agent execution](#7-stage-3--agent-execution)
8. [Stage 4 — Response & telemetry](#8-stage-4--response--telemetry)
9. [Interfaces (contracts)](#9-interfaces-contracts)
10. [Configuration & model registry](#10-configuration--model-registry)
11. [Blockers & gotchas (read before coding)](#11-blockers--gotchas-read-before-coding)
12. [Eval harness](#12-eval-harness)
13. [Implementation phases](#13-implementation-phases)
14. [Resolved decisions](#14-resolved-decisions)
15. [Out of scope](#15-out-of-scope)
16. [Critical files & verification](#16-critical-files--verification)

---

## 1. Goals & non-negotiable constraints

**Goal:** Route each user turn to the cheapest model that can handle it well, in the
user's language, grounded in real product data, with predictable per-turn cost.

**Why now:** Today every turn — a "hi", a price lookup, a multi-constraint gift
recommendation — hits the same model (`google/gemini-2.5-pro`) with no cost visibility.
There is no language detection on input, no intent/tier classification, and no telemetry.

**Hard constraints:**

1. Exactly three languages: English, Sinhala, Tamil. No others.
2. Must handle **romanized** SI/TA (Latin script), not only Unicode. Real users type
   "mata mal ekak ona", not the Unicode equivalent. Primary requirement, not an edge case.
3. Recommendations must be grounded in retrieved product data — the model never invents
   SKUs, prices, or stock.
4. Per-turn cost must be logged and capped. No unbounded context growth.
5. Model selection must be swappable via config (provider/model churn is expected).

> ⚠️ **Model churn:** OpenRouter model IDs and prices change; some models have scheduled
> discontinuation. Confirm current IDs/prices from OpenRouter at implementation time and
> populate the registry (§10). Treat every model string in this doc as an example.

---

## 2. Reconciliation with the existing system

Verified against the repo (Turborepo + Bun workspaces, Next.js 16 App Router).

| Draft assumption                          | Reality in this repo                                                                                                                                                                                                                                                                | Consequence                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| OpenRouter client exists                  | ✅ `@openrouter/ai-sdk-provider` ^2.10.0; `apps/kapruka-agent/app/api/chat/route.ts:82,98` → `openrouter(process.env.OPENROUTER_MODEL ?? 'google/gemini-2.5-pro')`                                                                                                                  | Keep OpenRouter; make model selection registry-driven.                                     |
| NestJS modules                            | ❌ Next.js 16 API route handler (`app/api/chat/route.ts`); shared logic in `@kapruka/*` packages                                                                                                                                                                                    | Routing logic lives in framework-agnostic packages; the orchestrator is the route handler. |
| Existing vector store                     | ❌ None. Product search = remote MCP keyword tool `kapruka_search_products`. `apps/kapruka-agent/data/catalog.ts` is only a client-side cache (`registerProducts` / `byId`) of returned results.                                                                                    | **Retrieval (Stage 2) = the existing MCP search** in v1. No vector DB.                     |
| Multilingual embedding model              | ❌ N/A in v1                                                                                                                                                                                                                                                                        | Deferred; interface kept so a vector store can slot in later.                              |
| Language auto-detected                    | ❌ Manual UI toggle. `Lang = 'en' \| 'si' \| 'ta'` (`apps/kapruka-agent/data/i18n.ts:1`), `store.language` / `setLanguage` (`state/kalpa-store.ts`). `hasSinhala()` exists (`packages/security/src/core.ts:90`, Unicode only). No Tamil detect, no romanized detect, no confidence. | Stage 0 is genuinely new.                                                                  |
| Router exists                             | ❌ None. Only `isLikelyOffTopic()` (`packages/security/src/core.ts:82`) → a deflection `streamText` using the same model (`route.ts:80–90`).                                                                                                                                        | Stage 1 is new; the off-topic branch is the one existing "alternate route".                |
| Telemetry / cost                          | ❌ None. `onFinish` (`route.ts:103`) only closes the MCP connection.                                                                                                                                                                                                                | Stage 4 is new.                                                                            |
| Confirmation gate on side-effectful tools | ✅ Partial — cart writes go through UI buttons + the local `update_cart` tool; `kapruka_create_order` is gated by grounding rule 1 + explicit user confirmation.                                                                                                                    | Preserve; never auto-execute side-effectful tools.                                         |

**Workspace packages** (`package.json` workspaces `apps/*`, `packages/*`):
`@kapruka/agent-persona`, `@kapruka/mcp-client`, `@kapruka/security`, `@kapruka/types`,
`@kapruka/ui`, and the app `kapruka-agent`.

**MCP tools** (via `@kapruka/mcp-client` `connectToKaprukaMcp().tools()`): remote
`kapruka_search_products`, `kapruka_get_product`, `kapruka_check_delivery`,
`kapruka_list_delivery_cities`, `kapruka_list_categories`, `kapruka_create_order`,
`kapruka_track_order`; local `update_session`, `update_cart`, `ask_delivery_date`.
Side-effectful: `kapruka_create_order`, `update_cart`.

---

## 3. High-level architecture

```
User turn
  │
  ▼
[ Stage 0 ] normalizeInput()      ← @kapruka/routing, NON-LLM
  • detect language (en|si|ta) + confidence
  • detect script (unicode|romanized|mixed)
  • optional transliterate romanized SI/TA → Unicode
  │
  ▼
[ Stage 1 ] routeTurn()           ← @kapruka/routing, NON-LLM (heuristic)
  • classify intent
  • score complexity → tier (SIMPLE|STANDARD|COMPLEX)
  • decide: retrieval needed? tools needed?
  │
  ▼
[ Stage 2 ] retrieve() (conditional)  ← wrapper over @kapruka/mcp-client search
  • MCP kapruka_search_products → compact, token-budgeted context block
  │
  ▼
[ Stage 3 ] runAgent()            ← model from registry → openrouter(), MCP tools
  • cacheable system prompt prefix + volatile session/context suffix
  • model chosen by (tier, language)
  │
  ▼
[ Stage 4 ] response + telemetry  ← onFinish (fire-and-forget)
  • reply in user's language
  • log {lang, script, tier, model, tokens, costUsd, latencyMs, cacheHit}
```

Stages 0 and 1 spend **zero LLM tokens**. Cost is incurred only at Stage 2 (MCP search,
cheap) and Stage 3 (the one agent call). **SIMPLE/greeting turns must not open an MCP
connection** — mirror the existing off-topic "no-MCP" branch.

---

## 4. Stage 0 — Input normalization

**Where:** new `@kapruka/routing` package (framework-agnostic, unit-testable like
`@kapruka/security`). **Responsibility:** raw text → `NormalizedInput`, no LLM call.

**Language detection:**

- Unicode fast path: Sinhala block `U+0D80–U+0DFF` ⇒ `si` (reuse `hasSinhala`); add
  `hasTamil` for Tamil block `U+0B80–U+0BFF` ⇒ `ta`.
- Latin-only text: run a lightweight language-ID step, then apply a **romanized SI/TA
  shopping-term lexicon override** (romanized low-resource languages frequently
  misclassify as English — e.g. "mata", "ekak", "ona", "mal", "කේක්"→"cake"). Seed the
  lexicon from the existing `SHOPPING_SIGNALS` list in `packages/security/src/core.ts`.
- Output `language ∈ {en, si, ta}` + `languageConfidence ∈ 0..1`.

**Script detection:** `unicode | romanized | mixed`, by majority of word tokens.

**Transliteration (conditional):** if `script = romanized` and `language ∈ {si, ta}`,
optionally transliterate to Unicode before retrieval/model input. Gated by
`NORMALIZE_ROMANIZED` (default ON); the eval (§12) measures quality ON vs OFF.

**Interaction with the existing UI toggle:** per §14, the manual `store.language` toggle
remains the source of truth for **reply** language. Stage 0 detection feeds **routing,
SI/TA model overrides, and telemetry**. If the toggle is at default and detection is
high-confidence, detection may set the working language.

---

## 5. Stage 1 — Router (heuristic-first)

**Where:** `@kapruka/routing`. **Output:** `RoutingDecision`. No LLM call by default.

**Intent classes** (per-language keyword/regex sets + light signals):

| Intent               | Tier     | Retrieval | Tools     |
| -------------------- | -------- | --------- | --------- |
| `greeting_smalltalk` | SIMPLE   | no        | no        |
| `faq_policy`         | STANDARD | yes       | maybe     |
| `product_lookup`     | STANDARD | yes       | yes (MCP) |
| `recommendation`     | COMPLEX  | yes       | yes       |
| `persuasion_convert` | COMPLEX  | yes       | yes       |
| `multi_step`         | COMPLEX  | yes       | yes       |

**Complexity signals** (combine → tier): message length / number of constraints;
conversation depth (turn count / follow-up — available from `history` and the zustand
session); whether MCP tool use is implied; whether the turn asks for comparison,
reasoning, or persuasion.

**Reuse:** `isLikelyOffTopic()` for the deflection branch (keeps the existing behavior;
deflection is itself a fixed low-cost route).

**Ambiguity fallback** (`ROUTER_LLM_FALLBACK`, default **OFF**): if the heuristic score
sits in a configured "uncertain" band, make **one** call to the cheapest registry model to
classify intent. The only place a routing LLM call is permitted.

---

## 6. Stage 2 — Retrieval (MCP-backed)

**v1 has no vector store.** Retrieval is a thin wrapper over the existing MCP keyword
search; it returns the same `RetrievedContext` a future embedding backend would, so
callers never change.

- When `decision.needsRetrieval`, call `kapruka_search_products` via
  `@kapruka/mcp-client` (always `response_format: "json"`, per existing grounding rule 11).
- Format results as a terse, token-budgeted block (id, name, price, key attrs, stock) —
  never dump full catalog rows. Reuse the shaping already in
  `apps/kapruka-agent/components/kalpa/ToolResultRenderer.tsx` / `data/catalog.ts`.
- `RETRIEVAL_TOP_K` default 8, hard cap 20 (`RETRIEVAL_MAX_K`).
- The model still has the MCP search tool directly for agentic follow-ups; Stage 2 is the
  pre-fetched grounding context, not a replacement for tool calls.

**Future (out of scope now):** swap the backing call for a multilingual embedding search
so SI/TA queries match EN product data cross-lingually. Interface stays identical.

---

## 7. Stage 3 — Agent execution

- **Model selection** from the registry by `(tier, language)`. A tier's `(tier, si)` /
  `(tier, ta)` cell may override to a stronger model if the eval shows the default
  underperforms in that language.
- **Cacheable system prompt:** split `buildSystemPrompt` (`packages/agent-persona`) into a
  **stable prefix** (persona + scope + grounding rules — identical every turn) and a
  **volatile suffix** (session state, retrieved context) placed _after_ the prefix, so
  prompt caching applies to the prefix. (Today the whole prompt is rebuilt per turn with
  session state inlined — see Blocker 8.)
- Inject retrieved context + MCP tool definitions. **Side-effectful tool calls
  (`update_cart`, `kapruka_create_order`) must be surfaced for confirmation, never
  auto-executed.** This is already enforced via UI buttons + grounding rule 1; preserve it.
- **Tool-loop depth:** `stopWhen: stepCountIs(n)` — tune per tier (SIMPLE = 1, STANDARD/
  COMPLEX higher). Keep COMPLEX ≥ the current hard-coded `3` (`route.ts:102`) so
  multi-step checkout/search flows don't regress.
- **Reply language:** add an explicit instruction to answer in `input.language`. v1 does
  **not** hard-regenerate on mismatch (incompatible with streaming — Blocker 7); it logs a
  mismatch flag in telemetry instead.
- **Fallback:** on provider error/timeout, retry once on `fallbackModelId`, then fail
  gracefully with a localized message. Don't leak the MCP connection on the retry path.

---

## 8. Stage 4 — Response & telemetry

Emit `TurnTelemetry` per turn from `streamText`'s `onFinish` (AI SDK provides token
`usage` there). **Fire-and-forget** — never await telemetry before returning the stream.

```
{ requestId, language, script, tier, intent,
  modelUsed, usage{inputTokens, outputTokens, cachedInputTokens},
  costUsd, latencyMs, cacheHit }
```

Aggregate cost + latency by `(language, script, tier)` for a per-tier spend breakdown.
Per-call USD cost may require OpenRouter generation metadata (or `usage.cost` if exposed)
— confirm at build (Blocker 6).

---

## 9. Interfaces (contracts)

Implement these verbatim; don't invent fields. Place in `@kapruka/types`. **Reuse the
existing `Lang` type as `Language`** — do not duplicate.

```typescript
export type Language = Lang // 'en' | 'si' | 'ta' (from @kapruka/types / i18n)
export type Script = 'unicode' | 'romanized' | 'mixed'
export type Tier = 'SIMPLE' | 'STANDARD' | 'COMPLEX'

export interface NormalizedInput {
  raw: string
  language: Language
  languageConfidence: number // 0..1
  script: Script
  normalizedText: string // transliterated if applicable, else raw
}

export interface RoutingDecision {
  tier: Tier
  intent: string // one of the §5 intent classes
  needsRetrieval: boolean
  needsTools: boolean
  routedBy: 'heuristic' | 'llm_fallback'
  reason: string // human-readable, for telemetry/debugging
}

export interface RetrievedItem {
  id: string
  name: string
  price: number
  attributes: Record<string, string>
  inStock: boolean
  score: number // relevance
}
export interface RetrievedContext {
  items: RetrievedItem[]
  tokenEstimate: number
}

export interface ModelConfig {
  tier: Tier
  modelId: string // OpenRouter model string
  inputCostPerM: number
  outputCostPerM: number
  maxOutputTokens: number
  fallbackModelId?: string
}

export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  cachedInputTokens: number
}

export interface AgentResult {
  reply: string
  modelUsed: string
  usage: TokenUsage
  costUsd: number
  latencyMs: number
  cacheHit: boolean
}

export interface TurnTelemetry extends AgentResult {
  requestId: string
  language: Language
  script: Script
  tier: Tier
  intent: string
}
```

**Core functions** (`@kapruka/routing`, except the orchestrator which is the route handler):

```typescript
normalizeInput(raw: string): Promise<NormalizedInput>;
routeTurn(input: NormalizedInput, history: ChatTurn[]): RoutingDecision;   // sync, no LLM
selectModel(tier: Tier, language: Language): ModelConfig;                  // registry lookup
retrieve(input: NormalizedInput, decision: RoutingDecision): Promise<RetrievedContext>;
runAgent(req: AgentRequest): Promise<AgentResult>;                         // registry → openrouter()
handleTurn(raw, history): Promise<{ result: AgentResult; telemetry: TurnTelemetry }>;  // orchestrator = route handler
```

---

## 10. Configuration & model registry

Single source of truth. Extend `apps/kapruka-agent/lib/config.server.ts` with a
`getModelRegistry()` function. **Read it per-request inside the handler — never at module
scope** (Blocker 1; the file already documents this Cloudflare Workers constraint).

```jsonc
{
  "NORMALIZE_ROMANIZED": true,
  "ROUTER_LLM_FALLBACK": false,
  "RETRIEVAL_TOP_K": 8,
  "RETRIEVAL_MAX_K": 20,
  "PER_TURN_INPUT_TOKEN_BUDGET": 4000,
  "MODEL_REGISTRY": {
    "SIMPLE": { "modelId": "<cheapest viable>", "fallbackModelId": "<...>" },
    "STANDARD": { "modelId": "<cheap strong-multilingual>", "fallbackModelId": "<...>" },
    "COMPLEX": { "modelId": "<strong reasoning + SI/TA>", "fallbackModelId": "<...>" },
  },
  "LANGUAGE_MODEL_OVERRIDES": {
    "si": { "COMPLEX": "<best-in-Sinhala model>" },
    "ta": { "COMPLEX": "<best-in-Tamil model>" },
  },
  "EMBEDDING_MODEL": "<placeholder — unused in v1>",
}
```

**Candidate models to evaluate** (confirm IDs/prices live on OpenRouter): DeepSeek and
Gemini Flash family score well on SI/TA at low cost — lead candidates for STANDARD/COMPLEX;
a Flash-Lite / free distill for SIMPLE; a premium model (Gemini Pro / Claude Sonnet)
reserved for COMPLEX-in-SI/TA only if cheaper models fail the eval (§14.3). GPT-family
tested poorly in Tamil — do not default to it. Final picks come from the eval table (§12),
not reputation.

---

## 11. Blockers & gotchas (read before coding)

1. **Cloudflare Workers env binds per-request.** `config.server.ts` already documents this:
   `process.env` / registry reads at **module scope resolve to `undefined`** on Workers.
   `getModelRegistry()` must run inside the request handler, never cached at import.
   **#1 footgun.**
2. **No vector store.** Don't let "embedding search" wording trigger a multi-week vector-DB
   build. Retrieval = MCP search in v1 (§6). Catalog ingestion is out of scope (§15).
3. **AI SDK v6 tool-part shape.** Static tool parts carry the tool name in `part.type`
   (`"tool-kapruka_search_products"`), **not** a top-level `toolName`; dynamic tools differ.
   Derive names the way `MessageBubble.tsx` / `ToolResultRenderer.tsx` already do
   (`toolName ?? type.replace('tool-', '')`). Telemetry/orchestration must match.
4. **`convertToModelMessages` requires a `parts` array.** `route.ts:68–78` already maps
   `content` → `[{type:'text'}]` defensively. The refactored orchestrator must preserve it.
5. **MCP connection lifecycle.** `connectToKaprukaMcp()` opens per request, closed in
   `onFinish` (`route.ts:93,104`). SIMPLE/greeting turns must skip MCP entirely (the
   off-topic branch shows the pattern). Don't leak the connection on the fallback-retry path.
6. **OpenRouter per-call cost.** AI SDK `onFinish` gives token `usage`; USD cost may need
   OpenRouter generation metadata or `usage.cost` — confirm at build. Telemetry is
   fire-and-forget; never block the stream on it.
7. **Reply-language regenerate can't work cleanly mid-stream** with
   `toUIMessageStreamResponse`. v1 relies on the prompt instruction + a telemetry mismatch
   flag; a hard regenerate would require buffering (losing streaming). Defer.
8. **Prompt caching needs a stable prefix.** `buildSystemPrompt(session)` currently inlines
   cart/phase, so the prefix changes per turn and caching can't reuse it. Split persona +
   rules (stable) from the session block (volatile). OpenRouter caching support varies by
   model — confirm per chosen model.
9. **Model churn.** Confirm OpenRouter model IDs + prices live at build (Gemini 2.5 Flash
   has a scheduled discontinuation). Registry values here are examples only.
10. **`stepCountIs(3)` is hard-coded today.** Tier-tuning tool-loop depth changes behavior;
    keep COMPLEX ≥ 3 so multi-step checkout/search flows don't regress.
11. **Next.js is heavily customized** (see `apps/kapruka-agent/AGENTS.md`). Read
    `node_modules/next/dist/docs/` before touching route/runtime APIs.

---

## 12. Eval harness

A runnable eval that gates releases — a deliverable, not an afterthought. Lives in
`apps/kapruka-agent/eval/`, runnable via one `bun` command alongside `bun test`.

**Dataset:** ≥50 prompts × 3 languages × 2 scripts (Unicode + romanized for SI/TA) of real
shopping intents (greetings, lookups, comparisons, objections, multi-step). Author
natively or have native speakers review — avoid machine-translated prompts.

**Assertions per case:**

- `language(reply) == language(prompt)` (no drift to English)
- correct tier chosen (vs. labeled expected tier)
- retrieved items relevant (recall@k vs. labeled gold items)
- no hallucinated SKU/price/stock (every product fact traces to a retrieved item)
- per-turn cost ≤ budget; report cost distribution per tier
- romanized cases pass within X% of their Unicode equivalents

**Output:** an accuracy + cost table per `(language, script, tier)`. This is how final
registry models are chosen — by data, not reputation.

---

## 13. Implementation phases

Build in order; don't start a phase until the prior phase's acceptance passes.

- **Phase 0 — Types + registry + config.** Add §9 contracts to `@kapruka/types`;
  `getModelRegistry()` in `config.server.ts` (per-request). _Done when:_ the registry
  resolves a `ModelConfig` for every `(tier, language)`, read inside a handler, with real
  OpenRouter IDs.
- **Phase 1 — Normalization.** `normalizeInput` + `hasTamil` + romanized lexicon in
  `@kapruka/routing`. _Done when:_ language + script detection ≥ target on eval prompts,
  including romanized SI/TA.
- **Phase 2 — OpenRouter wrapper + telemetry plumbing.** Registry-driven selection,
  token/cost accounting, single-retry fallback, `onFinish` telemetry. _Done when:_ a
  request to any registry model returns accurate tokens + cost + cacheHit in `TurnTelemetry`.
- **Phase 3 — Router.** `routeTurn` heuristic (+ gated fallback, default OFF). _Done when:_
  tier/intent accuracy ≥ target on the labeled set, with zero LLM calls when fallback OFF.
- **Phase 4 — Retrieval wrapper.** MCP-search-backed `retrieve` + compact context + top-k
  caps. _Done when:_ recall@k meets target and context stays within the token budget.
- **Phase 5 — Orchestration.** Refactor `route.ts` into `handleTurn` over Stages 0–4;
  cacheable split prompt; SIMPLE skips MCP; preserve confirmation gate + defensive `parts`
  mapping. _Done when:_ an end-to-end turn works in all three languages with grounded,
  cost-logged replies.
- **Phase 6 — Telemetry aggregation.** Per-tier/language cost + latency breakdown
  (log/dashboard). _Done when:_ a per-tier cost breakdown is visible.
- **Phase 7 — Eval harness.** §12 runnable as one command; build can gate on thresholds.
  _Done when:_ the report generates and threshold gating works.

---

## 14. Resolved decisions

These were open in the draft (§11); resolved here against the real system. Flag if any is
wrong before Phase 0.

1. **Retrieval = MCP keyword search for v1.** No vector store / embedding / ingestion. The
   `RetrievedContext` interface keeps a future vector backend drop-in.
2. **Language: UI toggle wins for reply language; detection drives routing + telemetry +
   SI/TA overrides.** Stage 0 still fully detects (incl. romanized). Revisit
   "detection overrides toggle" after eval.
3. **Premium escalation ALLOWED for `(COMPLEX, si|ta)`, eval-gated and cost-capped.**
4. **`ROUTER_LLM_FALLBACK` OFF** by default; **`NORMALIZE_ROMANIZED` ON** (eval measures both).
5. **Stack:** Next.js 16 + Turborepo/Bun + OpenRouter (existing) + MCP (existing). New
   logic in a new `@kapruka/routing` package + `@kapruka/types` contracts.
6. **Confirmation UX:** existing — UI buttons + `update_cart` + grounding-rule gate on
   `kapruka_create_order`. Preserved unchanged.

---

## 15. Out of scope

Front-end chat UI, auth, the MCP server itself, the product-catalog ingestion/embedding
pipeline (does not exist; deferred with the vector store), and order fulfilment. This spec
covers normalization → routing → retrieval → model execution → telemetry only.

---

## 16. Critical files & verification

**Files to create / modify:**

- `packages/routing/**` — NEW: `normalizeInput`, `routeTurn`, `selectModel`.
- `packages/types/src/index.ts` — add §9 contract types; reuse `Lang` as `Language`.
- `apps/kapruka-agent/lib/config.server.ts` — add `getModelRegistry()` (per-request).
- `apps/kapruka-agent/app/api/chat/route.ts` — refactor into the `handleTurn` orchestrator.
- `packages/agent-persona/src/index.ts` — split `buildSystemPrompt` into stable/volatile.
- `packages/mcp-client/src/index.ts` — reuse `connectToKaprukaMcp` + tools for Stage 2.
- `apps/kapruka-agent/eval/**` — NEW eval harness + golden dataset.

**Verification:**

- `bun test` from repo root stays green (43 tests today) + new unit tests for
  `normalizeInput` / `routeTurn` / `selectModel` (pure functions, no network).
- `bunx tsc --noEmit` in `apps/kapruka-agent` — no new type errors vs. baseline.
- Live: `bun run dev -- -p 4137`; `curl -X POST /api/chat` with EN / SI-Unicode /
  SI-romanized / TA prompts; parse the SSE stream; confirm each turn logs `TurnTelemetry`
  with `{tier, modelUsed, tokens, costUsd}` and that SIMPLE turns pick the cheap model and
  skip MCP.
- Run the eval harness; confirm the `(language, script, tier)` accuracy + cost table
  generates and threshold gating works.
