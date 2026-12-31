# AI-Assisted Development Workflow

## What this covers

How day-to-day development is done in this repo with an AI coding agent (Claude Code) in a **consistent, reviewable** way: the canonical-patterns "genome", the two workflow commands (`/feature`, `/fix`), the feature docs (`docs/modules/`), the enforcement hooks, and the skills (`figma-to-ui`, `graphify`, `doc`, `store-submit`, `device-qa`, `api-probe`). The goal is that a feature written today and one written in three months read as if the same engineer wrote both — because both were written by copying the same documented patterns rather than improvising.

The machinery (commands, hooks, skills) is installed from the **`rn-workflow` plugin** (private `rn-dev-workflow` marketplace); the editable content (this file, `tech-dna.md`, `CLAUDE.md`, the doc templates) was scaffolded into this repo by `/init-dna` and is owned here. This is the process/tooling map. The patterns themselves live in [`../tech-dna.md`](../tech-dna.md); the non-negotiable rules index lives in [`../../CLAUDE.md`](../../CLAUDE.md) → **Hard Rules**.

## The pieces

| Piece | Source | Role |
| ----- | ------ | ---- |
| **Tech DNA** | `docs/tech-dna.md` (owned here) | The coding genome — canonical, copy-me patterns, a Forbidden list (§16) and a silent-failure index (§29). Read before writing any code. |
| **Hard Rules + Traps** | `CLAUDE.md` (owned here) | Scannable non-negotiable rules, the silent-failure traps, and the subsystem map; links the DNA. |
| **`/feature`** | `rn-workflow` plugin | End-to-end feature workflow: Plan → Build → QA & Verify → Ship → Compound, with three human gates. |
| **`/fix`** | `rn-workflow` plugin | Bugfix workflow: repro-first → minimal diff → verify → PR. No feature ceremony. |
| **Hooks** | `rn-workflow` plugin | Automatic guardrails the harness runs around tool calls (below). |
| **Skills** | `rn-workflow` plugin | `figma-to-ui` (design → RN UI on the tech-DNA patterns), `graphify` (codebase knowledge graph), `doc` (feature docs), `store-submit` (store submission review), `device-qa` (checking the real app from the terminal) and `api-probe` (proving fields against the live API). |
| **Team and area rules** | `.claude/rules/` (owned here, if installed) | Short rules for structure, UI, testing, Figma, CMS, environment and team workflow. Most load only when a matching file is touched. |
| **Feature docs** | `docs/modules/` (owned here) | One folder per feature: `spec.md` (questions & answers, decisions with who decided / approved / when, requirements, edge cases, bugs fixed, changelog) + `build.md` (design values, files, testIDs, plan, verification). Written by `/feature`, `/fix` and `/doc:new` · `/doc:update` · `/doc:check`. |
| **Project checks** | repo root (owned here, if installed) | ESLint rules, the `src/` structure test, Jest and Metro setup, native config tests, CI, git hooks and the secret scan — installed group by group by `/init-dna`. |
| **Code owners** | `.github/CODEOWNERS` (owned here, if set) | Who GitHub asks to review each PR. `/init-dna` asks for the names. |
| **Settings** | `.claude/settings.json` (owned here) | Denies destructive git + asks before `.env` edits (merged in by `/init-dna`). |
| **Memory + hookify** | Claude memory · `/hookify` | Where non-obvious discoveries and recurring-mistake preventions are captured. |

## How it works

### The genome is the source of truth for "how"

Every feature and every bugfix is written by **copying the patterns in `docs/tech-dna.md`** — the data pipeline (query → boundary fetch → Zod schema → mapper firewall → view-model → presentation), config-driven section rendering, Zustand+MMKV stores, token colours and scaled sizes, and the rest. A task that needs a pattern with no precedent doesn't get an improvised one: the pattern is designed, approved (at the feature plan gate or flagged in the fix PR), and **added to `docs/tech-dna.md` in the same PR**. The DNA evolves deliberately; it is never bypassed.

### `/feature` — five phases, three gates

Run `/feature "<name>"` to build a feature in one session:

1. **Plan** — explore read-only, pull Figma node specs (via the `figma-to-ui` skill), get the contract, ask the clarifying questions **one at a time, each with options**, and persist the feature's docs with the `doc` skill: `docs/modules/<module>/<feature>/spec.md` (what & why) + `build.md` (how). **▸ Gate A: spec approval** — the approver's name is recorded and the status becomes Approved.
2. **Build** — logic-first TDD; the data path through the pipeline; token colours and scaled sizes; a `testID` on every interactive/landmark element. **Nothing is committed** — the change stays uncommitted until Gate B.
3. **QA & Verify** (feature-scoped) — Jest+RTL branch/interaction tests, a green `yarn lint --max-warnings=0 && yarn typecheck && yarn test && yarn check:env`, driving the real app with a screenshot per designed state, a fresh-eyes review, and the docs diff. Device e2e is ask-first, scoped to the one feature spec, never automatic. **▸ Gate B: QA report + change approval — the commit gate.** The change is committed only after you approve it.
4. **Ship** — after Gate B: push and open the PR with the evidence bundle; the spec becomes **Shipped** in that same PR. Then it asks whether to review the PR: `/review-pr` runs five separate reviewers, fixes what you confirm, and pushes after your yes. **▸ Gate C: PR review.**
5. **Compound** — non-obvious discoveries → memory; recurring mistakes → a `/hookify` rule; new patterns → the DNA.

### `/fix` — repro-first, minimal diff

Run `/fix "<bug>"`: write a **failing test that captures the bug first** (no product-code edits before a repro exists), state the root cause with `file:line` + blast radius, make the smallest change that turns it green, sweep for sibling occurrences, verify with the green bar (lint `--max-warnings=0` + typecheck + jest), **present the uncommitted fix and commit only after you approve it**, record the fix in the feature's spec → Bugs fixed (who decided, who approved, when), and — when you ask — push and open a PR whose body carries the root-cause paragraph + repro test name. The repro test stays in the suite forever.

**Both commands stop and ask on any ambiguity** — one question at a time, with options — and build only to the answer. Nothing is written without the developer's confirmation.

### Hooks — the automatic guardrails

Declared in the plugin's `hooks/hooks.json`, run by the harness around tool calls (not by the agent):

| Hook | Event | What it does |
| ---- | ----- | ------------ |
| `protect-native.sh` | PreToolUse (Edit/Write) | Asks for confirmation before editing `ios/`, `android/`, or generated `graphify-out/`. |
| `post-edit.sh` | PostToolUse (Edit/Write) | Runs the project's local `eslint --fix` on the edited source file; a residual error feeds back. One run at a time — parallel edits queue (up to 30 s, else skip); stopped after 60 s. |
| `stop-test.sh` | Stop | Runs the project's local `jest --onlyChanged --bail` (2 workers, recycled above 512 MB) when a turn ends; a red suite blocks completion. Skipped when nothing changed since the last green run; stopped after 240 s. |
| `doc-check.sh` | Stop | When feature docs in `docs/modules/` changed, checks their format (both files, every section, unique IDs, who/when on every decision, index in sync); a problem blocks finishing. |
| `auto-learn.sh` | PostToolUseFailure + PostToolUse (Bash) | When lint / typecheck / tests / the env check / a native build fails (any package manager, `check:env` or `check-env`), and after a commit, nudges Claude to capture a non-obvious fix in memory or a `/hookify` rule. |

**Built so they can't freeze the machine** — even when the code is broken (an infinite render loop, runaway recursion). The heavy hooks (eslint, jest) go through `hooks/lib/run-bounded.mjs`, which:

- runs one copy at a time per project, so parallel edits or back-to-back turns never stack jest / eslint runs;
- caps each Node process's heap (`RN_WORKFLOW_NODE_MAX_MB`, default 2048), so a runaway crashes one worker with "heap out of memory" instead of eating all RAM;
- stops the command on its own time limit (below the hook's), and kills its **whole** process tree — on timeout, on cancel, or if the hook itself is killed — so no worker is left running in the background.

If the project wires its **own** copy of one of these hooks in `.claude/settings.json`, the plugin's copy steps aside, so the same check never runs twice. Override the jest flags with `RN_WORKFLOW_JEST_ARGS`.

`.claude/settings.json` also **denies** destructive git (`push --force`, `reset --hard`, `clean -f`) and **asks** before any `.env*` edit.

### Enforcement layers, in order

A rule is enforced at the earliest layer that can catch it:

1. **The DNA + Hard Rules** — what the agent reads before writing.
2. **ESLint / TypeScript / the structure test** — most style, type and folder rules; `post-edit.sh` applies eslint per edit.
3. **The Stop hook** — changed-file tests must be green to finish.
4. **Git hooks and CI** (if installed) — `lint-staged` on commit, a secret scan on push, then every check again on the PR.
5. **Human gates** — plan approval, QA report + commit approval (nothing is committed before a human approves it — tech-dna §17a), PR review.

## For a new developer

1. Read `docs/tech-dna.md` once — it's the shortest path to writing code that fits.
2. Skim `CLAUDE.md` → Hard Rules, **Traps** (the failures that are silent) and the subsystem map.
3. Build features with `/feature`, fix bugs with `/fix` — the commands walk the gates and enforce the patterns.
4. Let the hooks run; if one blocks you, it's pointing at a real lint/test failure — fix it, don't route around it.
5. When you discover something non-obvious, put it in memory; when a mistake could recur, add a `/hookify` rule. The workflow is meant to compound.
