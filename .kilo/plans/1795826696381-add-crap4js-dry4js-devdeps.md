# Plan: Add crap4js and dry-4-js as devDependencies (Revised)

**Branch:** `chore/add-crap4js-dry4js-devdeps` (created from `main`)
**Plan file:** `.kilo/plans/1795826696381-add-crap4js-dry4js-devdeps.md`

## 1. Objective and Scope

Install `crap4js` (CRAP risk metric) and `dry-4-js` (structural duplication detector) as devDependencies and wire them into npm scripts. Configure Jest to emit LCOV so crap4js can score functions. Configure dry4js to scan `src/` with sensible exclusions.

## 2. Current State

- Branch created; packages installed (`crap4js ^1.0.1-beta.8`, `dry-4-js ^0.5.0-alpha.5`).
- Scripts added: `lint:crap`, `lint:dry`, `quality`.
- `npm run lint` passes.
- `lint:dry` passes (binary is `dry4js`).
- `lint:crap` needs Jest LCOV coverage; Jest config currently has no coverage reporters.

## 3. Decisions

- Use Jest (not vitest) for coverage; add `coverageReporters: ['text','lcov']` and `coverageDirectory: 'coverage'` to `jest.config.js`.
- Add a `crap` config block to `package.json` with `coverageCommand`, `coverageDir`, `sourceGlob` targeting `src/`.
- dry4js scans `src/` only; exclude tests and build artifacts via `--exclude`.
- Keep tools opt-in (not in `npm test`).

## 4. Implementation Tasks

| ID | Objective | Activities | Files | Acceptance |
|----|-----------|------------|-------|------------|
| T1 | Configure Jest LCOV | Add coverageReporters + coverageDirectory to jest.config.js | jest.config.js | `npx jest --coverage` produces `coverage/lcov.info` |
| T2 | Add crap config block | Add `"crap": { coverageCommand, coverageDir, sourceGlob }` to package.json | package.json | `npm run lint:crap` exits 0 and reports scores (not N/A) |
| T3 | Fix script binary names | `lint:crap` uses crap4js; `lint:dry` uses dry4js | package.json | both scripts run |
| T4 | Tune dry4js scope | `lint:dry`: `dry4js src --exclude 'src/**/*.test.*'` (and test dirs) | package.json | scan completes, reports duplicates |
| T5 | Verify | Run `npm run lint`, `npm run lint:crap`, `npm run lint:dry`, `npm run quality` | — | all pass |
| T6 | (User-gated) Commit | Commit package.json, package-lock.json, jest.config.js | — | clean tree |

## 5. Testing and Acceptance

- `npm run lint` exits 0.
- `npm run lint:crap` produces CRAP scores (not all N/A).
- `npm run lint:dry` runs and reports.
- `npm run quality` runs all three sequentially.
- No source/test regressions.

## 6. Risks

- Jest coverage may be slow; keep `--passWithNoTests` where appropriate.
- dry4js may flag legitimate structural similarity; review before acting.
- LCOV path mismatches: use `CRAP4JS_DEBUG_LCOV=1` if needed.

## 7. Readiness

Ready for Code Mode once user approves Jest config change and dry4js scope.
