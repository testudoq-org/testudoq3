# Plan: Remove stale tool references from docs/config

## Objective

Audit documentation and config for references to Vitest, Playwright, Codacy, and Re:view MV3, and remove/replace them so all guidance reflects the actual stack: Jasmine + Testem, ESLint (Crockford), webpack.

## Scope

Docs/config only. No source or build changes.

## Tasks

1. `AGENTS.md` — replace "no TypeScript/Vitest/Playwright/Codacy" with "no TypeScript or extra tools beyond the existing stack".
2. `.github/copilot-instructions.md` — same replacement.
3. `.kilo/skills/manual-browser/SKILL.md` — remove "(no Playwright in repo)" from description.
4. `.kilo/skills/static-analysis/SKILL.md` — remove "No Codacy in this repo." line.
5. `.kilo/plans/1795752384505-roocode-to-kilocode-migration.md` — remove historical mentions of Vitest/Playwright/Codacy/Re:view MV3 where they appear as tool names; keep migration context. (Optional; historical record.)
6. Grep verification: no remaining mentions of Vitest/Playwright/Codacy/Re:view outside node_modules.

## Validation

- `npm run lint` (pre-existing failures unrelated).
- Grep clean.
- KiloCode still loads 3 modes + 3 skills.

## Out of scope

- Source code, build config, dependencies.
