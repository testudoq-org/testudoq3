# AGENTS.md

Shared instructions for Kilo Code and GitHub Copilot in this repository.

## Project overview

TestudoQ is a browser extension providing testing/development utilities, including a gremlins chaos-testing feature that simulates chaotic user interactions on web pages.

Core features:
- Context menu integration for testing utilities
- Value injection and clipboard operations
- Gremlins attack functionality for chaos testing
- Configuration management for test scenarios

Technical goals: robust extension functionality, Chrome + Firefox support, configurable testing utilities, chaos testing via gremlins.

Current focus: reactivating/improving gremlins attack — restore context menu integration, ensure gremlins view functionality, verify simulation components, test integration points.

## Tech stack and commands

- JavaScript (ES6+), browser extension (MV3), webpack bundling
- Gremlins.js (via unpkg.com / local gremlins.min.js)
- Tests: Jasmine + Testem (`test/**/*-spec.js`), `npm test` → `testem ci -R dot`
- Lint: ESLint crockford config, `npm run lint` (eslint src test)
- Build: `npm run build:dev` / `npm run build:prod`
- Browser test: `npm run test-browser` (testem interactive)

Commands:
- `npm run lint` — static analysis
- `npm test` — CI test run (pretest runs lint + cleans compiled)
- `npm run test-browser` — interactive Testem
- `npm run build:dev` / `npm run build:prod` — webpack builds

## Architecture and patterns

Handler-based architecture: each feature has a dedicated handler module registered with the context menu system. Common interface: `browserInterface`, `tabId`.

Key components:
- `src/lib/gremlins-attack-handler.js` — script injection, species/mogwai config, browser interface
- `template/options-gremlins-handler.js` — configuration UI, species selection, strategies, bookmarklet generation
- `src/lib/context-menu.js` — menu registration, handler type switching

Browser interface abstraction for Chrome/Firefox. Menu builder pattern (hierarchical, dynamic). Factory/observer/strategy patterns.

Data flow: UI → config object → storage → handler → browser interface → content script injection.

## Current focus

Gremlins attack functionality reactivation (see SPEC.md acceptance criteria SPEC-GM-*). Context menu integration restored; pending full testing cycle (menu visibility, click handling, script injection, species config, cross-browser).

## Working rules

- Evidence first: prefer repo evidence over assumptions.
- Smallest justified change; one SPEC item per pass.
- Do not weaken/skip/delete tests.
- No source/build changes unless SPEC requires.
- Follow existing stack (Jasmine/Testem/ESLint/webpack); no TypeScript or extra tools beyond the existing stack.

## Acceptance source of truth

See `SPEC.md` for acceptance criteria (SPEC-GM-*). Skills: `.kilo/skills/` (jasmine-testem, manual-browser, static-analysis). Modes: `.kilo/modes/` (spec, implement, verify).

Skill name mapping (renamed for discovery): vitest→jasmine-testem, playwright→manual-browser.
