# Kalpa — Claude Instructions

This file instructs Claude on all project conventions for branches, commits, PRs, and labels.
Follow these rules exactly whenever creating branches, writing commit messages, or opening PRs.

---

## 1. Branch Naming

Format: `{type}/KP-{issue#}-{short-description}`

| Type       | Use When                               |
| ---------- | -------------------------------------- |
| `feat`     | New feature or functionality           |
| `fix`      | Bug fix                                |
| `infra`    | Build tools, CI/CD, deployment, config |
| `test`     | Adding or updating tests               |
| `docs`     | Documentation only                     |
| `refactor` | Code improvement, no behavior change   |
| `chore`    | Dependency bumps, tooling, cleanup     |

```
feat/KP-7-api-streaming-route
fix/KP-12-hydration-mismatch
infra/KP-53-turborepo-setup
test/KP-44-order-payload-guards
docs/KP-6-agent-persona-prompts
```

**Rules:**

- Always lowercase, hyphens only (no underscores, no slashes in description)
- Keep description short — 3 to 5 words max
- Always include the issue number (prefixed with `KP-`)

---

## 2. Commit Messages

Format: `{type}({scope}): {description} (#{issue})`

| Type       | Use When                            |
| ---------- | ----------------------------------- |
| `feat`     | New functionality added             |
| `fix`      | Bug patched                         |
| `test`     | Tests added or updated              |
| `infra`    | Infrastructure or config change     |
| `docs`     | Documentation only                  |
| `refactor` | Restructure without behavior change |
| `chore`    | Deps, tooling, cleanup              |
| `perf`     | Performance improvement             |

**Scope** = the service or package affected:
`agent` · `types` · `security` · `session` · `persona` · `mcp` · `ui` · `ci`

```
feat(agent): implement streaming chat route with Groq (#7)
fix(ui): resolve hydration mismatch in AgentHeader (#12)
test(session): add validation guards for buildOrderPayload (#44)
infra: configure Bun workspaces and turbo tasks (#53)
docs: update TRD with icing_text field discovery (#3)
refactor(security): move sanitization logic to shared package (#4)
perf(agent): optimize prompt assembly memoization (#6)
```

**Rules:**

- Description is lowercase, imperative tense — "add" not "added", "fix" not "fixed"
- Always end with the issue number in parentheses
- Keep the full line under 72 characters
- No period at the end

---

## 3. PR Linking Keywords — Which One to Use

Always include a linking keyword in the PR body. This closes the issue on merge
AND triggers the kanban board automation.

| Keyword       | Use When                                                                     |
| ------------- | ---------------------------------------------------------------------------- |
| `Closes #N`   | Normal planned work — the issue is complete as originally designed           |
| `Fixes #N`    | A bug was discovered and patched (unplanned defect)                          |
| `Resolves #N` | The issue required investigation or a key decision before the path was clear |

**Rules:**

- Each keyword goes on its own line in the PR body
- If a PR only partially addresses an issue, write `Part of #N` instead
- Never use `Closes` for a bug fix — use `Fixes` so the history is readable

---

## 4. PR Body Template

Use this structure for every PR:

```markdown
## What

Brief description of what this PR does (1–3 sentences).

## Why

Why this change is needed. Reference the TRD or PRD section if applicable.

## How

Key implementation decisions or non-obvious approaches.

## Testing

How this was tested — unit tests, manual walkthrough, etc.

## Checklist

- [ ] All acceptance criteria in the issue are met
- [ ] Unit tests written and passing
- [ ] No lint errors (eslint --fix)
- [ ] Type checks pass (bun run type-check)
- [ ] Hydration safe (no SSR mismatches)

Closes #N
```

---

## 5. Labels — When to Apply

Apply labels when creating issues or PRs. Always include one from each group.

### Category label (pick the most relevant):

`svc:foundation` · `svc:feature` · `svc:component` · `svc:security` · `svc:test` · `svc:deploy` · `svc:polish` · `svc:bonus`

### Priority label (always apply one):

`P0:critical` · `P1:high` · `P2:medium` · `P3:low`

### Workflow label (apply to PRs only, not issues):

| Label      | Apply When                                                                         |
| ---------- | ---------------------------------------------------------------------------------- |
| `qa-ready` | Dev is complete, PR is ready for QA — this triggers the board to move to **In QA** |

---

## 6. Kanban Board Transitions

The board moves automatically via `.github/workflows/project-automation.yml`.

```
Issue created              →  Todo           (GitHub native)
PR opened                  →  In Progress    (workflow: Closes/Fixes/Resolves)
PR body edited to add      →  In QA          (workflow: auto-applies qa-ready label)
  Closes/Fixes/Resolves #N
PR approved                →  In Review      (workflow: reviewer approves)
PR merged                  →  Done           (workflow: PR merged)
PR closed without merge    →  Todo           (safety net)
PR changes requested       →  In Progress    (workflow: label removed)
```

---

## 7. Project Reference

```
Repo:       stoXmod/Kalpa
Project:    https://github.com/users/stoXmod/projects/7
Stack:      Turborepo + Bun · Next.js 16 · AI SDK · Groq · Radix UI · Zustand
MCP:        https://mcp.kapruka.com/mcp
```

## graphify

This project has a graphify knowledge graph at graphify-out/.

Rules:

- Before answering architecture or codebase questions, read graphify-out/GRAPH_REPORT.md for god nodes and community structure
- If graphify-out/wiki/index.md exists, navigate it instead of reading raw files
- After modifying code files in this session, run `graphify update .` to keep the graph current (AST-only, no API cost)
