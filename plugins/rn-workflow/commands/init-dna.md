---
description: 'Set up a project — tech-DNA docs, settings, and (asked per group) lint rules, structure test, test setup, CI, git hooks and Claude rules, plus the code owners.'
---

You are scaffolding the **rn-workflow tech-DNA** into the current project. The plugin ships the *machinery* (the `/feature`, `/fix`, `/review-pr` commands, the guardrail hooks, the `figma-to-ui`, `graphify`, `doc`, `store-submit`, `device-qa` and `api-probe` skills) — those are already active once the plugin is installed. This command copies in the *editable content* the project must own: `CLAUDE.md`, the `docs/` tree, the project-level settings snippet and — group by group, only on a yes — the ready-made project files that enforce the rules (lint, structure test, CI, git hooks, `.claude/rules/`).

**Golden rule: never clobber.** This project may already have a `CLAUDE.md`, a `docs/` tree, or a `.claude/settings.json`. Copy-if-absent; for anything that already exists, report it and ask before overwriting or merging. The scaffold is a *starting point*, not a reset.

The scaffold payload lives at `${CLAUDE_PLUGIN_ROOT}/scaffold/`.

## Steps

### 1. Survey what already exists

Run (from the project root):

```bash
echo "PLUGIN_SCAFFOLD=${CLAUDE_PLUGIN_ROOT}/scaffold"
ls -la "${CLAUDE_PLUGIN_ROOT}/scaffold" 2>/dev/null || echo "MISSING scaffold dir"
echo "--- project state ---"
[ -f CLAUDE.md ] && echo "HAS CLAUDE.md" || echo "no CLAUDE.md"
[ -d docs ] && echo "HAS docs/" || echo "no docs/"
[ -f docs/tech-dna.md ] && echo "HAS docs/tech-dna.md (already scaffolded?)" || echo "no docs/tech-dna.md"
[ -f .claude/settings.json ] && echo "HAS .claude/settings.json" || echo "no .claude/settings.json"
```

If `docs/tech-dna.md` already exists, this project was likely scaffolded before — **STOP and ask** the user whether they want to (a) skip, (b) diff against the current template, or (c) overwrite specific files. Do not proceed blindly.

### 2. Copy the docs tree (copy-if-absent)

Copy every file under `${CLAUDE_PLUGIN_ROOT}/scaffold/docs/` to `./docs/`, **skipping any file that already exists**, and copy `scaffold/CLAUDE.md` to `./CLAUDE.md` only if absent:

```bash
SRC="${CLAUDE_PLUGIN_ROOT}/scaffold"
# docs/ — create dirs, copy only missing files, list what was created vs skipped
while IFS= read -r f; do
  rel="${f#"$SRC"/}"
  if [ -e "./$rel" ]; then
    echo "SKIP (exists): $rel"
  else
    mkdir -p "./$(dirname "$rel")"
    cp "$f" "./$rel"
    echo "CREATE: $rel"
  fi
done < <(find "$SRC/docs" -type f)

# CLAUDE.md at project root
if [ -e ./CLAUDE.md ]; then
  echo "SKIP (exists): CLAUDE.md — see step 4 to merge the Hard Rules block"
else
  cp "$SRC/CLAUDE.md" ./CLAUDE.md
  echo "CREATE: CLAUDE.md"
fi
```

### 3. Merge the settings snippet into `.claude/settings.json`

`scaffold/settings.snippet.json` carries **project-level** permissions (deny destructive git; ask before `.env` edits). The workflow *hooks* come from the plugin — do **not** copy them here.

- If `.claude/settings.json` is absent: create `.claude/` and copy the snippet's `permissions` block into a new `settings.json` (drop the `//` comment key).
- If it exists: read it, **union** the snippet's `permissions.deny` and `permissions.ask` arrays into the existing ones (dedupe, don't remove anything already there), write it back. Preserve every other key. Show the user the before/after `permissions` block.

Do this as a careful read-merge-write (you are executing this, so use `node`/`jq` or read+edit) — never overwrite an existing settings file wholesale.

**Check for a second copy of the workflow hooks.** A repo set up before it used the plugin may wire its own copies in `.claude/settings.json` (or `settings.local.json`):

```bash
grep -n -E "hooks/(protect-native|post-edit|stop-test|doc-check|auto-learn)\.sh" .claude/settings.json .claude/settings.local.json 2>/dev/null
```

If any match, the plugin's copy of that hook steps aside (so a check never runs twice), and the project's copy runs instead — without the plugin's memory cap, time limit and one-at-a-time lock, which is what lets jest / eslint freeze a machine. Show the user the matching hook entries and ask **one** question:

- **Remove the project's copies (Recommended)** — delete just those hook entries from `settings.json` so the plugin's bounded hooks run. Keep every other hook and key; leave the `.claude/hooks/*.sh` files on disk unless the user also asks to delete them.
- **Keep the project's copies** — change nothing; the plugin's copies stay out of the way.

Never change the hooks block without that answer. Show the before/after of the `hooks` block.

**Set the plugin up for this project, not only this machine.** Check where it is installed:

```bash
claude plugin list
grep -n -E "rn-workflow@|rn-dev-workflow" .claude/settings.json 2>/dev/null || echo "not set up for this project"
```

If the project's `settings.json` doesn't enable it, ask **one** question:

- **For this project (Recommended)** — the repo itself says it uses this workflow, so the whole team uses the same one. Run both commands from the project root; they add to `.claude/settings.json` and keep what is there. Show the resulting diff.

  ```bash
  claude plugin marketplace add parthil-savaliya-devx/rn-dev-workflow --scope project
  claude plugin install rn-workflow@rn-dev-workflow --scope project
  ```

  Tell the user to commit `.claude/settings.json`, and that **each teammate runs the install command once per clone**: the file turns the plugin on but doesn't download it. Someone who doesn't want it sets it to `false` in their own `.claude/settings.local.json`.

- **Only on my machine** — change nothing.

If a command fails, show its output and give the user the command to run; don't write the keys by hand. A global copy may stay as it is: never uninstall it yourself, only mention `claude plugin uninstall rn-workflow@rn-dev-workflow --scope user` for a user who wants it in chosen projects only.

### 4. If `CLAUDE.md` already existed

Don't overwrite it. Instead, open `${CLAUDE_PLUGIN_ROOT}/scaffold/CLAUDE.md`, and propose merging its **Hard Rules** index and the **link to `docs/tech-dna.md`** into the project's existing `CLAUDE.md` — show the diff and let the user approve. The rest of their `CLAUDE.md` (subsystem map, project specifics) stays as-is.

### 5. Map the project's scripts (never assume names)

The workflow uses six canonical commands: `lint`, `typecheck`, `test`, `check:env`, `ios:dev`, `android:dev`. Read the project's real script names and its package manager:

```bash
node -e "console.log(JSON.stringify(require('./package.json').scripts || {}, null, 2))" 2>/dev/null || echo "no package.json"
ls yarn.lock package-lock.json pnpm-lock.yaml bun.lockb 2>/dev/null
```

For each canonical command, find the project's equivalent (for example `check-env` for `check:env`, or `ios` / `ios-uat` for `ios:dev`). Show the user the mapping, then ask — one question at a time, with options — which they want:

- **(a) Add alias scripts** to `package.json` (e.g. `"check:env": "yarn check-env"`), as a careful read-merge-write that never changes or removes an existing script; or
- **(b) Keep the project's own names**, and write them into the `CLAUDE.md` → **Commands** block in place of the defaults.

If a command has no equivalent at all (e.g. no `typecheck` script), list it and offer the standard one (`"typecheck": "tsc --noEmit"`). Skip `check:env` if the project has no `.env.*` files. Write every command with the project's package manager (from the lockfile), not `yarn` by default.

The hooks don't depend on these names: they run the project's local `eslint` / `jest` binaries, and the learning hook recognises yarn / npm / pnpm and both `check:env` and `check-env`. This step keeps `/feature`, `/fix` and the docs pointing at commands that really exist.

### 6. Offer the ready-made project files, one group at a time

They live in `${CLAUDE_PLUGIN_ROOT}/scaffold/project/<group>/`; each group folder mirrors the project root. Ask **one question per group** (Install / Skip), in this order, and finish a group before asking about the next. Say in one line what it adds.

| Group | Adds | Also needed |
| ----- | ---- | ----------- |
| `lint-structure` | `.eslintrc.js` (raw sizes, colour codes, `ENV.*` and React Native's own `Pressable` fail lint), Prettier + EditorConfig, `src/theme/metrics.ts` (scale functions), `scripts/check-env-drift.js`, `__tests__/structure/srcLayout.test.js` | dev deps `eslint-plugin-import`, `eslint-import-resolver-typescript`, `babel-plugin-module-resolver`, `@babel/plugin-transform-export-namespace-from`; scripts `check:env` → `node scripts/check-env-drift.js`, `format`, `format:check`; the `@/` alias (below) |
| `test-setup` | `jest.config.js`, `jest.setup.js` and `__mocks__/` for the baseline native libraries; `metro.config.js` that keeps `src/mocks/` out of release builds, with its test; native tests for backups and the light / portrait / iPhone locks; Android's backup rules file | dev dep `@testing-library/react-native`; the native settings in `${CLAUDE_PLUGIN_ROOT}/scaffold/project/native-setup.md` |
| `claude-rules` | `.claude/rules/*.md` (structure, ui, testing, figma, cms, environment, workflow) and `.claude/claude-security-guidance.md` | — |
| `git-hooks` + `secret-scan` | `.husky/pre-commit` (lint-staged), `.husky/pre-push` (gitleaks on the pushed commits), `.gitleaks.toml` | dev deps `husky`, `lint-staged`; a `lint-staged` block; `"postinstall": "husky"` for Yarn 2+ (it never runs `prepare`), `"prepare": "husky"` otherwise |
| `ci` + `secret-scan` | GitHub Actions: lint, types, tests + coverage, Prettier, secret scan, dependency audit; SwiftLint + Detekt when native code changes | GitHub only; `.nvmrc`; scripts `typecheck`, `test:coverage`, `format:check`; a `coverageThreshold` in `jest.config.js` |
| `figma` | `.mcp.json` — connects Claude to Figma for everyone who opens the project; each person signs in once with `/mcp` | designs in Figma. If `.mcp.json` exists, add only the `figma` entry and keep the rest |

**Copying a group** (never overwrites):

```bash
GROUP=lint-structure   # then secret-scan with git-hooks or ci
SRC="${CLAUDE_PLUGIN_ROOT}/scaffold/project/$GROUP"
find "$SRC" -type f | while IFS= read -r f; do
  rel="${f#"$SRC"/}"
  if [ ! -e "./$rel" ]; then
    mkdir -p "./$(dirname "$rel")" && cp -p "$f" "./$rel" && echo "CREATE: $rel"
  elif cmp -s "$f" "./$rel"; then echo "SAME: $rel"
  else echo "DIFFERS (kept yours): $rel"; fi
done
```

- **`DIFFERS`** — show the diff and ask: keep theirs, merge the workflow's rules in, or replace. A brand-new React Native app already has its own `.eslintrc.js`, `.prettierrc.js`, `jest.config.js` and `metro.config.js`; recommend *replace* there, *merge* anywhere else (never lose a project's own Metro or Jest settings).
- **`package.json`, Babel, `tsconfig.json`, Jest** — show the exact additions, then ask before writing or installing. Add only what is missing; never change an existing script. Use the project's package manager.

**What to add where** (only what is missing):

```jsonc
// package.json → scripts
"format": "prettier --write --no-error-on-unmatched-pattern \"src/**/*.{ts,tsx,js,jsx,json,md}\" \"__tests__/**/*.{ts,tsx,js,jsx}\"",
"format:check": "prettier --check --no-error-on-unmatched-pattern \"src/**/*.{ts,tsx,js,jsx,json,md}\" \"__tests__/**/*.{ts,tsx,js,jsx}\"",
"test:coverage": "jest --coverage"
// package.json → lint-staged
"*.{ts,tsx,js,jsx}": ["eslint --fix", "prettier --write"], "*.{json,md}": ["prettier --write"]
// tsconfig.json → compilerOptions
"paths": { "@/*": ["./src/*"] }
```

```js
// babel.config.js → plugins ('react-native-worklets/plugin', once installed, stays LAST)
'@babel/plugin-transform-export-namespace-from', // zod 4 doesn't bundle without it
['module-resolver', { root: ['./src'], alias: { '@': './src' } }]
// jest.config.js — already in the test-setup group
moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.claude/'], // Claude Code worktrees hold copies of the tests
modulePathIgnorePatterns: ['<rootDir>/.claude/'],
```

- **`.gitignore` must cover env files** — a new React Native app's doesn't: add `.env`, `.env.*`, `!.env.example`, plus `/coverage` and `graphify-out/` if missing. If a `.env` file is already tracked (`git ls-files '.env*'`), tell the user; don't untrack it yourself.
- **npm needs `--` before a flag:** `npm run lint -- --max-warnings=0`. Without it npm drops the flag and warnings pass. Apply this in the CI files and in `CLAUDE.md` → Commands; `.husky/pre-commit` becomes `npx lint-staged`.
- **`.nvmrc`** missing → offer to create it with the Node major the team uses (it must satisfy `engines.node`).

**Then fit the group to the project:**

- `lint-structure`: ask for the Figma frame size and set `guidelineBaseWidth` / `Height` in `metrics.ts` and the scale base in tech-dna §8. If `src/theme/index.ts` already exists, add the scale-function export to it. Add the project's existing feature areas to `AREAS`.
- `test-setup`: ask **one question at a time** whether the app is light-only, portrait-only and iPhone-only, and set `LOCKS` in `lightPortraitLock.test.js` to match. Then follow `native-setup.md`: show each `ios/` / `android/` edit and apply it only on a yes. The native tests fail until those settings are in; if the user skips an edit, turn its lock off, or for backups say plainly that the test stays red. Fill the env keys in `jest.setup.js`. In an app that already has a root `__mocks__/` file for a library, keep theirs.
- `ci`: ask which branches PRs target and set them in both workflows. Replace `yarn` with the project's package manager (and `--lockfile=yarn.lock` in the audit job). Set the coverage floor about two points under the measured value — ask first.
- `claude-rules`: delete `cms.md` if nothing comes from a CMS (ask).

**On a brand-new app,** the template's own files break the new rules: run `lint` with `--fix`, then change `__tests__/App.test.tsx` to named imports (`import { act, create } from 'react-test-renderer'`). Finish only when `lint --max-warnings=0`, `typecheck`, `test` and `format:check` all pass.

**On a project that already has code, check before you finish.** Run `lint` and the structure test. If they fail on existing files, report the counts, change no app code, and ask: keep the check and fix the files later as separate work, or leave that check out. Never leave a failing CI gate behind without saying so.

If a group is skipped, remove the claims it backs from `CLAUDE.md` and tech-dna ("ESLint fails both", "`srcLayout.test.js` fails CI") — show the edit first.

**Code owners — always ask, but the answer is optional.** Ask *"Who is the code owner?"* (more than one is fine), with **Skip for now** as the last option. On skip, write no `CODEOWNERS` file and go on:

1. Offer real GitHub usernames as the options. Read them with `gh api 'repos/{owner}/{repo}/collaborators' --jq '.[] | select(.permissions.push) | .login'`. If that fails (no `gh`, no remote, no access), ask the user to type the username. Never guess one from a git name or an email. A team is written `@org/team`.
2. If there is more than one owner, ask whether they all own everything or one of them owns only the sensitive paths.
3. Copy `code-owners/.github/CODEOWNERS`, replace every `__OWNERS__` with the answer (`@username`, separated by spaces), show the file, and write it on a yes. If the project already has a `CODEOWNERS` (root, `.github/` or `docs/`), show it and ask whether it is still right; never replace it unasked.
4. Tell the user two things: the file only *requests* a review until **Require review from Code Owners** is on in the branch's protection rules, and nobody can approve their own PR — so with one owner, that owner's PRs need a second person.

**Last question — companion plugins.** Offer to enable `pr-review-toolkit`, `commit-commands` and `security-guidance` (all `@claude-plugins-official`) for the team, by adding them to `enabledPlugins` in `.claude/settings.json`. They give `/feature` and `/review-pr` specialised review agents (both work without them) and commit commands, and `security-guidance` reads `.claude/claude-security-guidance.md`.

### 7. Report + hand off the placeholders

Print a summary: files created, files skipped, the settings merge result, whether the plugin is set up for the project or only this machine, which groups were installed or skipped, who the code owners are (or that this was skipped), and the result of the checks you ran. Then list the `<FILL IN …>` placeholders the user must complete — grep for them so the list is exact:

```bash
grep -rn "FILL IN" ./CLAUDE.md ./docs ./.claude/rules ./.github ./src/theme ./jest.setup.js 2>/dev/null || echo "no FILL IN markers found"
```

Tell the user, in this order:

1. **The machinery is already live** — `/rn-workflow:feature`, `/rn-workflow:fix`, the hooks, and the `figma-to-ui` / `graphify` / `doc` / `device-qa` / `api-probe` skills work now (the plugin is installed). Feature docs go in `docs/modules/` — `/feature` writes them, or start one with `/doc:new <module> <feature>`.
2. **Fill the `<FILL IN>` slots** in `docs/tech-dna.md` and `CLAUDE.md` — the backend boundary, env keys, subsystem map, brand tokens, and any project-specific rules. The RN best-practice rules are already written; you tighten the project-specific parts.
3. **Commands are mapped** — say which option from step 5 was applied (aliases added, or the project's names written into `CLAUDE.md` → Commands). The hooks use the project's local `eslint` / `jest` and no-op safely if either isn't installed.
4. **Set up the doc index files** — `docs/decisions/README.md` and `docs/architecture/README.md` are seeded; add rows as you write ADRs / architecture docs.

**Do not commit** — leave the scaffold staged for the user to review and commit themselves.
