# Kalpa

Kalpa is an AI shopping assistant built for Kapruka.com, Sri Lanka's largest online gift and grocery delivery service. It is a full screen chat web app where a customer talks to an AI agent named Kalpa in English, Sinhala, or Tamil, browses gifts, flowers, cakes, hampers, and chocolates, checks delivery availability, adds items to a cart, and completes a checkout flow, all through natural conversation instead of clicking through a traditional storefront.

This repository is a Turborepo monorepo managed with Bun workspaces. It contains one application (the Next.js chat agent) and a set of shared packages that implement routing, persona prompts, security, MCP tooling, and shared types.

## Table of contents

1. Project overview
2. Repository layout
3. How the agent works end to end
4. The tiered model routing system
5. The persona and prompt system
6. MCP tools and the Kapruka integration
7. Session state and the shopping cart
8. Security and sanitisation
9. Getting started locally
10. Environment variables
11. Available scripts
12. Testing
13. Linting, formatting, and git hooks
14. Continuous integration
15. Branching, commits, and pull requests
16. Project documentation
17. Tech stack summary

## 1. Project overview

Kalpa exists to make online shopping conversational. Instead of a user searching categories and filters, they simply tell Kalpa what they want, for example "I need flowers for my mom tomorrow in Kandy", and the agent:

- Understands the language used (English, Sinhala, or Tamil, including romanized script)
- Classifies how complex the request is and routes it to an appropriately sized language model
- Searches the real Kapruka product catalog through a Model Context Protocol (MCP) server
- Shows product cards, comparisons, and recommendations inline in the chat
- Walks the user through adding items to cart, confirming delivery availability for a city and date, and collecting recipient, sender, and gift details
- Produces a final order summary and a secure checkout link

The project was built for the Kapruka Agent Challenge 2026. Full product and technical specifications live in the `docs/` folder.

## 2. Repository layout

```
kalpa/
  apps/
    kapruka-agent/        Next.js 16 application, the actual chat product
  packages/
    agent-persona/        System prompts, grounding rules, persona text (EN/SI/TA)
    mcp-client/           Connects to the Kapruka MCP server and exposes tools
    routing/              Tier and intent routing heuristics, input normalization
    security/             Sanitisation, rate limiting, prompt injection defenses
    session/              Session related test utilities (early stage package)
    types/                Shared Zod schemas and TypeScript types
    ui/                   Shared UI primitives
  docs/                    Product, technical, and UI specification documents
  tools/                   One off scripts, for example an MCP pipeline check
  .github/workflows/       CI and project board automation
  .husky/                  Git hooks (pre-commit, pre-push)
```

Everything under `apps/*` and `packages/*` is a Bun workspace, declared in the root `package.json`. Packages are referenced with the `@kapruka/` scope, for example `@kapruka/types`, and are consumed directly as TypeScript source, there is no build step between packages, each package's `main` and `types` fields point straight at `src/index.ts`.

### apps/kapruka-agent

This is the actual product, a Next.js 16 App Router application.

- `app/page.tsx`: the chat UI shell, owns the Zustand store wiring, session construction, and the `useChat` hook from the AI SDK
- `app/api/chat/route.ts`: the single POST endpoint the frontend talks to. It rate limits, validates and sanitises the request body against the `SessionSchema`, extracts the latest user message, strips internal markers, and hands everything to `handleTurn`
- `app/api/ping/route.ts`: a keep-alive endpoint for Railway's cron, gated by a shared secret so it does not leak information
- `app/api/telemetry/route.ts`: exposes an in-process snapshot of turn level cost, latency, and token telemetry, used by the eval harness
- `app/api/product/[id]/route.ts`: a thin proxy to the MCP `kapruka_get_product` tool, used for direct product detail fetches
- `lib/handle-turn.ts`: the orchestrator for a single chat turn, described in detail below
- `lib/config.server.ts`: server only configuration, including the tiered model registry, read per request so it works correctly on edge runtimes where environment bindings are request scoped
- `lib/session-utils.ts`: builds the final order payload once checkout is confirmed
- `lib/telemetry.ts`: an in-memory aggregator of cost and latency by language and tier
- `lib/sigil.ts`: integration with Grafana's Sigil SDK for LLM observability
- `components/kalpa/`: all the chat specific React components, product cards, the delivery status card, the carousel, the checkout summary card, and so on
- `state/kalpa-store.ts`: the Zustand store that is the single source of truth for cart, delivery, recipient, sender, and phase on the client
- `data/catalog.ts` and `data/i18n.ts`: a small local product registry cache and the UI copy for all three languages
- `eval/`: an offline evaluation harness with a dataset of test conversations and thresholds, runnable in CI

### packages/agent-persona

Contains the actual system prompt text that defines who Kalpa is, its tone, and every behavioural rule it must follow. This is described fully in section 5.

### packages/mcp-client

Connects to the real Kapruka MCP server at `https://mcp.kapruka.com/mcp` (overridable through `KAPRUKA_MCP_URL`) and exposes remote tools such as `kapruka_search_products`, `kapruka_get_product`, `kapruka_check_delivery`, `kapruka_list_delivery_cities`, `kapruka_create_order`, and `kapruka_track_order`. It also defines several tools locally, purely for structured state transitions inside the chat: `update_session`, `update_cart`, `ask_delivery_date`, and `show_order_summary`. These local tools do not call any external API, their job is to force the model to emit structured, validated arguments that the client can apply to the Zustand store, instead of asking the model to describe state changes in free text.

### packages/routing

Implements Stage 1 of the turn pipeline, a fast, synchronous, zero LLM call classifier. Given the normalized user text and how many turns deep the conversation is, it decides:

- The intent, one of `greeting_smalltalk`, `faq_policy`, `product_lookup`, `recommendation`, `persuasion_convert`, or `multi_step`
- The tier, `SIMPLE`, `STANDARD`, or `COMPLEX`
- Whether MCP tools are needed for this turn at all
- Whether a retrieval pre-fetch is needed (currently disabled in favor of letting the model call the search tool itself)

Classification is done with keyword and regex pattern sets per language, plus a small set of guard rules, for example a message is never classified as a greeting if it also contains clear product intent, and greetings occurring deep into a conversation are bumped up to `STANDARD` because they are far more likely to be a checkout confirmation like "yes" than an opening "hi".

### packages/security

Provides input sanitisation for anything that gets interpolated into a prompt (`sanitiseForPrompt`), rate limiting (`checkRateLimit`), message array sanitisation before they reach the model (`sanitizeMessagesForApi`), session sanitisation (`sanitizeSessionForApi`), and simple off topic deflection detection (`isLikelyOffTopic`, `getDeflectionMessage`) so the agent does not answer unrelated questions.

### packages/session

Currently a very small, early stage package. It only contains a test file (`tests/session.test.ts`) exercising `buildOrderPayload`, there is no `src/` directory or `package.json` yet. Treat this as a placeholder for future session domain logic that is expected to be extracted out of the main app.

### packages/types

The single source of truth for shared data shapes, defined with Zod so that runtime validation and static types come from the same definition. This includes `ShoppingSession`, `CartItem`, `DeliveryInfo`, `RecipientDetails`, `SenderDetails`, `Product`, `SearchResult`, `RoutingDecision`, `ModelConfig`, `Tier`, `Language`, and `CheckoutPhase`.

### packages/ui

Shared, framework level UI primitives that can be reused outside of the single Next.js app if the product ever grows additional surfaces.

## 3. How the agent works end to end

A single chat turn flows through five stages, all coordinated inside `handleTurn` (`apps/kapruka-agent/lib/handle-turn.ts`):

**Stage 0, normalize input.** The raw user text is run through `normalizeInput`, which detects the language (English, Sinhala, or Tamil), detects whether the script is native or romanized, and returns a confidence score. Romanized Sinhala or Tamil (for example "mata mal ona") can optionally be normalized, controlled by the `NORMALIZE_ROMANIZED` flag.

**Stage 1, route the turn.** The normalized text and conversation depth are passed into `routeTurn` (see section 4). This produces a tier, an intent, and flags for whether tools or retrieval are needed. There is one override on top of the heuristic, when the message is an internal add to cart notification and the router did not already request tools, the turn is force bumped to `STANDARD` with tools enabled, because the agent still needs full cart context and must run the upsell rule.

**Off topic deflection.** Before committing to a model, the turn is checked against a lightweight off topic detector. It is bypassed whenever the user is clearly mid conversation, for example when the cart already has items, or when a short reply arrives late in an already established conversation, since short replies at that point are almost always field answers (a city name, a yes or no, a phone number) and not random chatter.

**Stage 2, retrieval.** A pre-fetch step existed for calling the product search tool before the model is invoked. It is currently disabled for all tool enabled paths, the model calls `kapruka_search_products` itself when it needs to, through the normal tool calling loop.

**Stage 3, generate.** A stable system prompt (see section 5) plus a per-turn volatile suffix describing the current session state is combined and sent to `streamText` from the Vercel AI SDK, along with the MCP tools for that turn. The model is chosen based on tier and language through `getModelForTierAndLanguage`. `SIMPLE` turns get a single step and no tools at all, this is the main latency and cost saving of the whole architecture, a "hi" does not open an MCP connection. `STANDARD` and `COMPLEX` turns get a step budget of five, enough for a product search, a delivery check, and a retry if something comes back empty, without letting a turn run away.

A short, silent reminder is appended to the last user message on every STANDARD or COMPLEX turn. It restates the strict field collection order, warns the model not to narrate its own instructions back to the user, and, when the cart is currently empty, explicitly tells the model that its only job this turn is to show products, not to ask about delivery. This reminder is dynamically computed per turn from the actual session state, it is not a static string.

The turn also uses `experimental_repairToolCall` to defend against a real, observed failure mode, some models occasionally emit a tool name with trailing whitespace (for example `kapruka_search_products  `), which fails strict equality against the registered tool set. The repair function trims the name and retries the match before giving up, instead of burning the entire step budget on repeated failures.

**Stage 4, finish.** On completion, cost and token usage are computed and recorded to the in-process telemetry aggregator and to Sigil (if configured), fired and forgotten so it never blocks the response to the user.

## 4. The tiered model routing system

The core cost and latency strategy of Kalpa is to never use a large, expensive model for a simple message. Every intent maps to both a tier and to whether tools and retrieval are required.

| Intent             | Tier     | Needs tools | Needs retrieval |
| ------------------ | -------- | ----------- | --------------- |
| greeting_smalltalk | SIMPLE   | no          | no              |
| faq_policy         | STANDARD | yes         | no              |
| product_lookup     | STANDARD | yes         | yes             |
| recommendation     | COMPLEX  | yes         | yes             |
| persuasion_convert | COMPLEX  | yes         | yes             |
| multi_step         | COMPLEX  | yes         | yes             |

There are safety floors on top of the raw intent mapping. Conversations ten or more turns deep are never routed below `COMPLEX`, they are almost certainly deep into checkout. Conversations four or more turns deep are never routed below `STANDARD`, since a greeting that late in a conversation is treated as a checkout confirmation, not small talk. A message can also be bumped from `STANDARD` to `COMPLEX` if enough complexity signals are present at once, for example a budget constraint combined with an urgency phrase and a long message.

Each tier maps to a real model id and an output token budget, configured in `config.server.ts` and overridable per tier and per language through environment variables, so Sinhala and Tamil can use a different, possibly stronger, model for `COMPLEX` turns if the default model underperforms in eval for those languages.

## 5. The persona and prompt system

All of Kalpa's personality, tone, and behavioural rules live in `packages/agent-persona/src/index.ts`, split into a stable part and a volatile part so that the system prompt prefix stays cache friendly across turns.

**Stable prompt**, built once per language by `buildStableSystemPrompt`, contains:

- Identity, tone, and style guidance, one full copy for English, Sinhala, and Tamil, each written natively rather than translated mechanically, so Sinhala and Tamil responses read as casual native speech rather than stiff translated English
- A scope boundary, Kalpa only talks about Kapruka shopping categories and politely redirects anything else
- A large, numbered set of grounding rules that every response must follow
- Phase specific guidance for each checkout phase (`browsing`, `cart`, `delivery`, `sender`, `gift`, `icing`, `confirm`, `ordered`, `error`)

**Volatile suffix**, rebuilt on every single turn by `buildVolatileSuffix`, contains the actual current session state as plain text so the model always has ground truth to react to: today's date in Sri Lanka time, the selected language, the current phase, a rendered cart summary, recipient and sender fields, delivery city, date, address, and instructions, and a computed `Delivery confirmed: Yes/No` line.

The grounding rules cover, among other things:

- A strict, ordered checklist for collecting checkout information (city, date, a mandatory delivery availability check, recipient name, address, sender name, phone, icing text, special notes, sender email), one field at a time, one question per message
- A hard requirement to always show products before ever asking about delivery, cart first, browsing is the priority, delivery only after an item is actually in the cart
- A rule that any date mentioned anywhere, at any point in the conversation, even inside a product request and even before a city is known, must be resolved and saved immediately rather than dropped and re-asked for later
- A rule against calling the delivery check tool more than once for the same city and date pair, and against ever claiming delivery is confirmed unless the most recent real tool result actually said so, a suggested alternative date is not a confirmation until the user explicitly accepts it
- A rule that gates every delivery detail question (recipient, address, sender, phone) behind the computed `Delivery confirmed` flag described above, this flag is set automatically once the check tool actually returns available, the model cannot set it itself and cannot talk its way around it
- A rule against narrating its own internal instructions or reminders back to the user, the model must take the next action naturally, not describe its own rule following out loud

## 6. MCP tools and the Kapruka integration

Kalpa talks to the real Kapruka product and delivery system through the Model Context Protocol, using `@ai-sdk/mcp` and a live MCP server. `connectToKaprukaMcp` (in `packages/mcp-client`) opens the connection and returns a tool set for that request.

Remote tools, backed by the actual Kapruka service:

- `kapruka_search_products`: full text and category search
- `kapruka_get_product`: fetch one product by id, used for detail views and side by side comparisons
- `kapruka_list_delivery_cities`: fuzzy match a city name the user typed against real supported cities
- `kapruka_check_delivery`: the real availability and pricing check for a given city and date
- `kapruka_create_order`: places the order and returns a secure checkout link
- `kapruka_track_order`: order status lookup by reference

Local tools, defined purely to force structured, validated state transitions instead of free text:

- `update_session`: the only way the model can persist recipient, delivery, sender, gift message, or phase changes
- `update_cart`: the only way the model can add, remove, or change quantity of a cart item, always requires an exact product id
- `ask_delivery_date`: renders a calendar UI to the user instead of asking for a date in plain text, and instructs the model to stop and wait rather than asking follow up questions in the same turn
- `show_order_summary`: renders the full order summary card once every required field is present

## 7. Session state and the shopping cart

The single source of truth on the client is a Zustand store (`apps/kapruka-agent/state/kalpa-store.ts`), holding cart items, delivery info, recipient, sender, gift message, and the current phase. Every server side tool call the model makes that changes state (`update_session`, `update_cart`) is intercepted client side in `ToolResultRenderer.tsx`, which applies the validated arguments to the store. The server itself does not hold session state between requests, the full session is sent up with every request and validated again against `SessionSchema` before use.

Delivery confirmation is tracked per cart item as `delivery_confirmed`. It is only ever set to true by the actual delivery status component when a real `kapruka_check_delivery` call returns available for the current city and date, it is never set by the model directly. If the user later changes the city or date, every cart item's confirmation flag is reset back to false, so a stale confirmation can never leak into a later step.

## 8. Security and sanitisation

- All prompt-bound text (city names, addresses, product names) is passed through `sanitiseForPrompt`, which strips characters commonly used for prompt injection and known injection phrasing before it is ever interpolated into a system prompt
- Incoming chat history is trimmed and sanitised through `sanitizeMessagesForApi` before conversion into model messages
- The session payload itself is sanitised and re-validated against the Zod `SessionSchema` on every request, a malformed or tampered session is rejected with a 400 rather than silently accepted
- Basic IP based rate limiting is applied before any other work happens on a request
- The `/api/ping` keep-alive endpoint requires a shared secret and returns an empty 204 on any mismatch, so it never confirms or denies anything to an unauthenticated caller

## 9. Getting started locally

Requirements: Bun 1.2 or later (the exact version pinned in the root `package.json` is `1.2.20`), Node compatible runtime for tooling, and access to an OpenRouter API key.

```bash
# from the repository root
bun install

# copy and fill in the environment file for the app
cp apps/kapruka-agent/.env.local.example apps/kapruka-agent/.env.local   # if an example file exists, otherwise create one using section 10 below

# run everything through Turborepo
bun run dev
```

The Next.js app runs on port 4137 by default (`next dev -p 4137`), so once running it is reachable at `http://localhost:4137`.

## 10. Environment variables

All of these are read inside `apps/kapruka-agent/lib/config.server.ts` or directly where needed, always per request rather than at module load time, since the app is designed to also run correctly on edge runtimes where environment bindings are request scoped.

| Variable                                                                                          | Purpose                                                                      |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `OPENROUTER_API_KEY`                                                                              | Auth key for OpenRouter, used to call every tiered model                     |
| `MODEL_SIMPLE`                                                                                    | Model id override for the SIMPLE tier                                        |
| `MODEL_STANDARD`                                                                                  | Model id override for the STANDARD tier                                      |
| `MODEL_COMPLEX`                                                                                   | Model id override for the COMPLEX tier                                       |
| `MODEL_COMPLEX_SI`                                                                                | Optional COMPLEX tier override specifically for Sinhala                      |
| `MODEL_COMPLEX_TA`                                                                                | Optional COMPLEX tier override specifically for Tamil                        |
| `NORMALIZE_ROMANIZED`                                                                             | Set to `false` to disable romanized Sinhala/Tamil normalization, defaults on |
| `ROUTER_LLM_FALLBACK`                                                                             | Set to `true` to enable an LLM based routing fallback, defaults off          |
| `RETRIEVAL_TOP_K`                                                                                 | Number of results requested during retrieval                                 |
| `RETRIEVAL_MAX_K`                                                                                 | Upper bound on retrieval result count                                        |
| `PER_TURN_INPUT_TOKEN_BUDGET`                                                                     | Soft input token budget per turn                                             |
| `EMBEDDING_MODEL`                                                                                 | Embedding model identifier for retrieval, if enabled                         |
| `KAPRUKA_MCP_URL`                                                                                 | Overrides the default Kapruka MCP endpoint (`https://mcp.kapruka.com/mcp`)   |
| `PING_SECRET`                                                                                     | Shared secret required by the `/api/ping` keep-alive endpoint                |
| `SIGIL_ENDPOINT`, `SIGIL_PROTOCOL`, `SIGIL_AUTH_MODE`, `SIGIL_AUTH_TENANT_ID`, `SIGIL_AUTH_TOKEN` | Grafana Sigil SDK configuration for LLM call observability                   |
| `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS`                                       | OpenTelemetry exporter configuration                                         |
| `NEXT_PUBLIC_APP_VERSION`                                                                         | Public build version string shown in the UI                                  |

Never commit a filled in `.env.local`, it is already covered by `.gitignore`.

## 11. Available scripts

From the repository root, Turborepo fans these out to every workspace that defines them:

```bash
bun run dev          # start every dev task (the Next.js app on port 4137)
bun run build        # build every buildable workspace
bun run lint         # lint every workspace
bun run type-check   # type-check every workspace with a type-check script
bun run test         # run every workspace's test suite (vitest)
```

Inside `apps/kapruka-agent` specifically:

```bash
bun run dev          # next dev -p 4137
bun run build        # next build
bun run start        # next start -p 4137
bun run lint         # eslint
bun run eval         # runs the offline evaluation harness
bun run eval:ci      # same, but fails if the pass rate drops below 90 percent
```

## 12. Testing

Tests are written with Vitest and live alongside the source they test, for example `packages/routing/src/router.test.ts`, `packages/security/src/index.test.ts`, `apps/kapruka-agent/lib/session-utils.test.ts`, and `apps/kapruka-agent/lib/route.test.ts`. Run everything with:

```bash
bun run test
```

The `apps/kapruka-agent/eval` folder is a separate, higher level check, it runs a curated dataset of realistic conversations end to end and asserts a pass rate threshold, this is what CI and the `eval:ci` script use as a release gate rather than a unit test.

## 13. Linting, formatting, and git hooks

Formatting is Prettier, configured in `.prettierrc` with no semicolons, single quotes, two space indentation, trailing commas everywhere, and a print width of 100. Linting is ESLint with the recommended rule set plus warnings for unused variables and undefined references.

Two Husky hooks are installed:

- `pre-commit`: runs `lint-staged`, which runs Prettier and ESLint with autofix against staged files only
- `pre-push`: runs a full Prettier check, a full lint, and a full build across the repository, so nothing broken reaches the remote

## 14. Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request against `main`. It installs dependencies with a frozen lockfile using Bun, checks formatting, lints, runs the full test suite, and builds every workspace. `.github/workflows/project-automation.yml` drives the GitHub Projects board, moving issues and pull requests between columns automatically based on linking keywords and review state, this behaviour is documented in full inside `CLAUDE.md`.

## 15. Branching, commits, and pull requests

This repository follows a strict convention for branch names, commit messages, and pull request structure, all documented in `CLAUDE.md` at the repository root. In summary:

- Branches: `{type}/KP-{issue number}-{short description}`, for example `feat/KP-7-api-streaming-route`
- Commits: `{type}({scope}): {description} (#{issue number})`, imperative mood, under 72 characters
- Pull requests: always include a linking keyword (`Closes`, `Fixes`, or `Resolves`) on its own line, and follow the What, Why, How, Testing, Checklist template described in `CLAUDE.md`

Read `CLAUDE.md` in full before opening a branch, commit, or pull request against this repository.

## 16. Project documentation

Deeper specification documents live in `docs/`:

- `kapruka-agent-PRD.md`, the product requirements document
- `kapruka-agent-TRD.md`, the technical requirements document
- `kapruka-agent-UI-guidelines.md`, UI design guidelines used for the visual design of the chat interface
- `kapruka-agent-implementation-plan.md`, the full GitHub issue breakdown used to build this project
- `kapruka-agent-tiered-model-routing-spec.md`, the detailed specification for the routing, normalization, retrieval, and telemetry system described in sections 3 and 4 above

## 17. Tech stack summary

- Runtime and package manager: Bun, with Bun workspaces and Turborepo for the monorepo task graph
- Frontend and API: Next.js 16 (App Router), React 19, Tailwind CSS 4, Radix UI primitives, Zustand for client state
- AI: Vercel AI SDK (`ai`), OpenRouter as the model provider, Model Context Protocol for the real Kapruka product and delivery integration
- Validation: Zod, shared across client and server through `@kapruka/types`
- Observability: Grafana Sigil SDK and OpenTelemetry exporters
- Testing: Vitest
- Quality gates: ESLint, Prettier, Husky, and GitHub Actions CI
