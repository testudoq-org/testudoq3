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
- Gremlins.js — bundled locally as `gremlins.min.js` and injected on demand (the `unpkg.com` CDN is referenced only by the user-run bookmarklet generator, not by the extension's host permissions)
- Tests: Jasmine + Testem (`test/**/*-spec.mjs`, bundled by `webpack.testem.config.js`), `npm test` → `testem ci -R dot`
- Lint: ESLint crockford config, `npm run lint` (eslint src test)
- Build: `npm run build-extension` (common codebase build → `pack/`); `npm run build:chrome` / `npm run build:firefox` / `npm run build:all` (run `build-extension` then package via `package.mjs`); `npm run package` (alias for `build:all`); `npm run validate-package` (asserts both ZIPs). Output: `dist/chrome/testudoq-<version>-chrome.zip` and `dist/firefox/testudoq-<version>-firefox.zip` (`pack/` and `dist/` are gitignored).
- Browser test: `npm run test-browser` (testem interactive)
- CI/automation (`.github/`): `workflows/ci.yml` (lint + jest unit/e2e + `build:all` on PR/push to `main`), `workflows/sbom.yml` (CycloneDX SBOM via pinned `@cyclonedx/cdxgen`, uploaded as a CI artifact only — never bundled), `workflows/dependabot-auto-merge.yml` (auto-merges semver-patch Dependabot PRs), and `dependabot.yml` (weekly grouped npm updates; webpack major ignored).
- Manifest permissions (narrowest set, v1.0.6): `contextMenus`, `storage`, `activeTab`, `scripting`, `clipboardRead`. `tabs`, `notifications`, and `clipboardWrite` were removed after a Chrome Web Store rejection; `test/manifest-permissions-spec.mjs` guards the exact set.

Commands:
- `npm run lint` — static analysis
- `npm test` — CI test run (pretest runs lint + cleans compiled; then jest unit/e2e + testem)
- `npm run test-browser` — interactive Testem
- `npm run build-extension` — shared codebase build (prepack → webpack → copy → fix-imports → postpack → validate) → `pack/`
- `npm run build:chrome` — `build-extension` then Chrome ZIP (`dist/chrome/`)
- `npm run build:firefox` — `build-extension` then Firefox ZIP (`dist/firefox/`)
- `npm run build:all` — `build-extension` then both Chrome + Firefox ZIPs
- `npm run package` — alias for `build:all`
- `npm run validate-package` — asserts both ZIPs contain a root `manifest.json`; Firefox manifest has `background.scripts` + `browser_specific_settings.gecko` and no `service_worker`; Chrome manifest keeps `service_worker` + `type: module`

### Testem setup notes

- `testem/jasmine2runner.mustache` loads `boot0.js` **and `boot1.js`** (after the spec bundles). `boot1.js` registers the `window.onload → env.execute()` hook; without it specs are defined but never run and `testem ci` hangs silently.
- `testem/chrome-shim.js` is served before the specs to provide `chrome.runtime.getManifest()` (used by `src/lib/logger.mjs`) in the plain test page. It augments the native `window.chrome` rather than replacing it.
- `testem.json` `serve_files` targets `./testem/compiled/**/*.mjs` (webpack output is `.mjs`).
- `test/chrome-menu-builder-spec.mjs` is excluded from the testem build (`EXCLUDED_SPECS` in `webpack.testem.config.js`) and quarantined in `jest.config.js`: it is a pre-existing spec out of sync with the current `ChromeMenuBuilder` API (legacy contexts/ids, `jasmine.any(Function)` handlers). Repair before re-enabling.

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
