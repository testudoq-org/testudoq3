---
name: jasmine-testem
description: Run and write Jasmine tests via Testem for TestudoQ. Use when verify or implement needs unit-test evidence.
---

# Skill: Jasmine + Testem

Unit tests with Jasmine run through Testem.

## Use when

Verify (or implement) needs evidence for pure logic, helpers, message handlers, or URL construction.

## Procedure

1. Locate test config (`testem.json`, `webpack.testem.config.js`).
2. Tests live under `test/**/*-spec.js`.
3. Run `npm test` (runs lint + cleans compiled, then `testem ci -R dot`).
4. For interactive: `npm run test-browser`.
5. Capture exit code and failing assertions as evidence.

## Rules

- Do not delete or skip tests to get green.
- Match the project’s module system (ESM where applicable).
- Use `--Testudoq:test_filter` if supported by testem config.

## Evidence to return

- Command run
- Pass/fail summary
- Relevant failure output (if any)
