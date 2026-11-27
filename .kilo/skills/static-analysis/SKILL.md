---
name: static-analysis
description: Run ESLint (crockford config) on changed files for TestudoQ. Use when verify asks for hygiene evidence.
---

# Skill: Static analysis

Lint with ESLint using the project's crockford config.

## Use when

Verify asks for hygiene evidence on changed files, or the SPEC requires a clean static pass.

## Procedure

1. Run `npm run lint` (`eslint src test`).
2. Scope to changed files when the tool supports it.
3. Treat only new issues on touched code as blockers unless the SPEC says otherwise.
4. Record rule ids and file locations for failures.

## Rules

- Do not disable rules to pass a single change without SPEC agreement.

## Evidence to return

- Command run
- Issue count and top findings on changed files
- Confirmation of clean result when passing
