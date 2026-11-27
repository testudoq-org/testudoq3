# Migration Plan: RooCode → KiloCode (Copilot-compatible)

## 1. Objective and Scope

Make TestudoQ **KiloCode-first** while keeping **GitHub Copilot** working in VS Code.

- Move the interim `kilo/` folder into the canonical `.kilo/` config directory.
- Convert the generic spec/implement/verify modes and Vitest/Playwright/Codacy skills into valid KiloCode artefacts targeting the **actual** stack (Jasmine + Testem + ESLint + webpack).
- Fold the RooCode `memory-bank/` durable content into a root `AGENTS.md` and the living `SPEC.md`, then remove `memory-bank/`.
- Wire Copilot via `AGENTS.md` + `.github/copilot-instructions.md`, with `SPEC.md` as the shared source of truth.
- Add a minimal `kilo.json`.

**Out of scope:** source/`src` changes, build-system changes (already done), VS Code launch/task path changes (already correct), dependency changes.

## 2. Current State and Findings

- `kilo/` is **untracked** in git; it is the renamed `.kilo/`. `.kilo/` currently holds only an empty `plans/`.
- KiloCode loads config from `.kilo/` (canonical) and `.kilocode/` (legacy). Skills must be `.kilo/skills/<name>/SKILL.md` with `name`/`description` frontmatter; modes are `.kilo/modes/*.md`; commands `.kilo/command/*.md`; agents `.kilo/agent/*.md`. Instructions: `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`, plus `instructions` globs in `kilo.json`.
- Current `kilo/skills/*.md` are flat files with **no frontmatter** → they will **not** load as Kilo skills.
- Skills/modes reference **Vitest, Playwright, Codacy, Re:view MV3** — none used here. Real stack: **Jasmine + Testem** (`testem.json`, `test/**/*-spec.js`), **ESLint** (`crockford` config, `npm run lint`), **webpack** (`build:dev`/`build:prod`), no Playwright/Vitest/Codacy.
- `memory-bank/build-system-plan.md` and `memory-bank/vscode-config-update-plan.md` are **already implemented** (webpack.dev/prod/common exist; `config/version.*.json` exist; `.vscode/launch.json` + `tasks.json` already use `packages/dev-pack` and `build-dev`).
- No `AGENTS.md`, no `kilo.json`, no `.github/copilot-instructions.md` exist.
- Copilot reads `.github/copilot-instructions.md` and `AGENTS.md`; it does **not** read `.kilo/`. `SPEC.md` is already authored to be tool-independent (§8 "Working approach for AI coding tools").

## 3. Assumptions and Decisions

- D1: Fold memory-bank durable content into `AGENTS.md` + `SPEC.md`, then **remove** `memory-bank/`.
- D2: Convert skill/mode **format** (paths + frontmatter) **and rewrite content** for Jasmine/Testem/ESLint/webpack.
- D3: Copilot compatibility = root `AGENTS.md` + `.github/copilot-instructions.md`; `SPEC.md` is shared truth.
- D4: Create a minimal `kilo.json`.
- D5: `SPEC.md` is currently a blank template — it must be populated with TestudoQ acceptance criteria derived from memory-bank (gremlins attack, context menu, cross-browser).
- D6: The already-implemented plans (`build-system-plan`, `vscode-config-update-plan`) are folded as "done" context, not re-planned.
- D7: No source or build changes; this is a docs/config migration only.

## 4. Recommended Approach

Single KiloCode config root (`.kilo/`), one shared spec (`SPEC.md`), one shared instruction hub (`AGENTS.md`), Copilot pointed at the same spec. Rewrite the three skills to the project's real tooling and add frontmatter so KiloCode discovers them. Remove the interim `kilo/` folder and the RooCode `memory-bank/` after content is migrated.

## 5. Implementation Tasks

### Phase A — Create Kilo config root and core files

- **A1. Create `AGENTS.md`** (repo root).
  - Sections: Project overview (from `projectbrief.md`), Tech stack & commands (from `techContext.md` + `package.json`/`CONTRIBUTING.md`), Architecture & patterns (from `systemPatterns.md`), Current focus (from `activeContext.md`/`progress.md`), Build/test commands, and a pointer to `SPEC.md` as acceptance source of truth.
  - Acceptance: file exists; references `SPEC.md`; no RooCode-only terminology.
- **A2. Populate `SPEC.md`** (repo root, overwrite template).
  - Fill §2 Scope, §3 Acceptance criteria with stable IDs (e.g. `SPEC-GM-01` gremlins context-menu item appears; `SPEC-GM-02` script injection; `SPEC-GM-03` species/mogwai config; `SPEC-GM-04` Chrome; `SPEC-GM-05` Firefox), §4 constraints (MV3, Chrome/Firefox, gremlins.js), §5 gaps (pending test cycle from `progress.md`), §6 next target.
  - Acceptance: each criterion has Given/When/Then + Evidence; evidence names real commands (`npm test`, `npm run lint`, manual chrome://extensions).
- **A3. Create `kilo.json`** (repo root, minimal).
  - `instructions`: `["AGENTS.md", "SPEC.md"]`; `skills.paths`: `[".kilo/skills"]`; `default_agent`: `code`. No secrets.
  - Acceptance: valid JSON; KiloCode loads skills from `.kilo/skills`.

### Phase B — Move and convert modes

- **B1. Create `.kilo/modes/spec.md`, `.kilo/modes/implement.md`, `.kilo/modes/verify.md`** with YAML frontmatter (`description`, `mode: primary`/`subagent` as appropriate) and TestudoQ-specific evidence (Jasmine/Testem, ESLint, manual browser checks). Base on existing `kilo/modes/*` content, replacing Vitest/Playwright/Codacy references.
- **B2. Remove interim `kilo/modes/*`** (after B1 verified).
- Acceptance: three mode files load; no references to Vitest/Playwright/Codacy/Re:view.

### Phase C — Convert skills to valid KiloCode skills

- **C1. Create `.kilo/skills/vitest/SKILL.md` → rename to `.kilo/skills/jasmine-testem/SKILL.md`** (frontmatter `name`/`description`) describing Jasmine + Testem (`npm test`, `npm run test-browser`, `--Testudoq:test_filter`, `testem/compiled`).
- **C2. Create `.kilo/skills/playwright/SKILL.md` → `.kilo/skills/manual-browser/SKILL.md`** describing manual Chrome/Firefox extension load + chrome://extensions checks (no Playwright in repo).
- **C3. Create `.kilo/skills/static-analysis/SKILL.md`** describing `npm run lint` (ESLint crockford), scope to changed files, record rule ids.
- **C4. Remove interim `kilo/skills/*`** (after C1–C3 verified).
- Acceptance: each skill is `.kilo/skills/<name>/SKILL.md` with valid frontmatter; content matches real tooling.

### Phase D — Copilot compatibility

- **D1. Create `.github/copilot-instructions.md`**: point Copilot at `SPEC.md` + `AGENTS.md`, list real commands, restate "evidence-first, smallest change, don't weaken tests". No duplication of full spec.
- Acceptance: file exists; references `SPEC.md`; no `.kilo/`-only assumptions.

### Phase E — Remove superseded files

- **E1. Remove `memory-bank/`** (all 7 files) after A1/A2 capture durable content.
- **E2. Remove interim `kilo/`** folder (CONSTITUTION.md, README.md, SPEC.md, modes/, skills/, plans/) after Phases A–C. Optionally fold `CONSTITUTION.md` rules into `AGENTS.md` "Working rules" section first.
- Acceptance: `git status` shows only intended deletions/additions; no dangling references.

### Phase F — Validation

- **F1.** `npm run lint` still passes (no source touched).
- **F2.** `npm test` still passes (baseline unchanged).
- **F3.** KiloCode discovers 3 modes + 3 skills (no load errors); `kilo.json` valid.
- **F4.** Copilot: open `.github/copilot-instructions.md` + `SPEC.md` resolve; Copilot Chat reads them.
- **F5.** Grep repo for stale refs: `Vitest`, `Playwright`, `Codacy`, `Re:view`, `memory-bank`, `kilo/` (should be none outside historical notes).

## 6. Testing and Acceptance Criteria

- Automated: `npm run lint`, `npm test` (must remain green — no source changes).
- Config validation: `kilo.json` parses; skill frontmatter present; mode frontmatter present.
- Copilot: instruction files present and reference `SPEC.md`.
- Migration completeness: `memory-bank/` and interim `kilo/` removed; no broken references (F5 grep clean).

## 7. Dependencies, Risks and Parallelisation

- Sequence: A → B → C → D → E → F (E depends on A–D content being captured).
- Parallelisable: B and C and D can run in parallel after A (independent files).
- Risks:
  - R1: Deleting `memory-bank/` loses history → mitigated by folding into `AGENTS.md`/`SPEC.md` (D1); optionally keep in git history.
  - R2: Renamed skills (vitest→jasmine-testem, playwright→manual-browser) may surprise users → documented in `AGENTS.md`.
  - R3: `SPEC.md` template overwrite must preserve the tool-independent §8/§9 guidance → keep those sections, only fill §2–§6.
  - R4: KiloCode skill discovery requires exact `skills/<name>/SKILL.md` path + frontmatter → validated in F3.
- No shared-file conflicts (all new files except `SPEC.md` overwrite and deletions).

## 8. Readiness Checklist

- [x] Scope agreed (KiloCode-first, Copilot-compatible, no source changes).
- [x] memory-bank disposition: fold + remove.
- [x] Skills/modes: convert format + rewrite for real stack.
- [x] Copilot: AGENTS.md + .github/copilot-instructions.md.
- [x] kilo.json: minimal, created.
- [x] Acceptance criteria defined (§6).
- [x] Dependencies/sequence understood (§7).

**Ready to proceed when:**
- Scope and required decisions are agreed.
- Dependencies are understood.
- Acceptance criteria are defined.
- The plan is ready for Code Mode.