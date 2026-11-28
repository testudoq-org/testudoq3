# Unified Browser Packaging (Chrome + Firefox) — Plan

## Goal

Produce browser-specific ZIP packages (Chrome and Firefox) from one common codebase build, with a single automated entry point and consistent, versioned output under `dist/`.

## Current state (evidence)

- `npm run build-extension` is the common build and outputs to `pack/`:
  `prepack-extension` (clean `pack/` + copy `template/**/*`) → `pack-extension` (`webpack.config.mjs`, ESM output, `outputModule: true`) → `copy-main-files` → `copy-lib-files` → `fix-imports` → `postpack-extension` (`clean-duplicates.mjs`) → `validate-build.mjs`.
- `pack/manifest.json` is **Chrome MV3**: `background.service_worker = background.mjs`, `background.type = module`, Chrome-style `content_security_policy` (object + `script-src` array with hashes), `content_scripts[].type = module`.
- The background bundle is **ESM** (validate-build asserts native `import`/`export`, no `__webpack_require__`).
- Existing scripts added earlier: `build:firefox` = `build-extension && web-ext build --source-dir pack --artifacts-dir dist`; `ff-build` similar. `web-ext` is **not installed**; `dist/` does not exist.
- No `.github/workflows/` build automation present.

## Key design decision (resolve first)

**Firefox MV3 does not support ESM background scripts** (`background.type: module` / `service_worker`). The current `background.mjs` is ESM, so a Firefox package built as-is will not load its background.

Recommended approach: **two webpack configs from the same entries** —
- `webpack.config.mjs` (unchanged) → Chrome ESM service worker in `pack/`.
- `webpack.firefox.config.mjs` (new) → Firefox background bundled as a **classic IIFE** (`background.js`, `outputModule:false`, `iife:true`) plus the same content scripts.

Firefox manifest transform (applied to a staging copy of `pack/`):
- `background` → `{ "scripts": ["background.js"] }` (drop `service_worker` and `type: module`).
- Add `browser_specific_settings.gecko = { "id": "<addon-id>", "strict_min_version": "<fw>" }`.
- `content_security_policy` → keep only the string `extension_pages` (drop Chrome `script-src`/`object-src` arrays).
- Keep `content_scripts` but drop `type: module` (Firefox content scripts are classic; the bundles must be non-module — see Risks).

## Packaging tool

Use **`jszip`** (pure-JS, cross-platform, no native deps) in a single Node script `package.mjs`. `web-ext` remains optional and only for signing (`web-ext sign`), not for the local ZIP.

## Output contract

```
dist/
  chrome/testudoq-<version>-chrome.zip     # zip of pack/ contents at archive root
  firefox/testudoq-<version>-firefox.zip   # zip of transformed staging dir at archive root
```
`<version>` read from `pack/manifest.json`.

## Ordered tasks

1. **Add deps**: add `jszip` to `devDependencies` (keep `web-ext` for optional signing).
2. **Add `webpack.firefox.config.mjs`**: same `entry`/loaders as `webpack.config.mjs`, but `output` = `{ path: <pack or staging>, filename: '[name]', module:false, iife:true }`, `experiments.outputModule:false`; emits classic `background.js` (and classic content scripts). Reuse `CopyWebpackPlugin` for `template/**/*` (same ignores).
3. **Add `package.mjs`** (the unified packager):
   - `mode = process.argv[2] || 'all'` (`chrome` | `firefox` | `all`).
   - Ensure `pack/` exists (assume `build-extension` ran; error clearly if missing).
   - Read `version` from `pack/manifest.json`.
   - **Chrome**: zip `pack/` → `dist/chrome/testudoq-<version>-chrome.zip` (entries relative to `pack/`, manifest at root).
   - **Firefox**: copy `pack/` → `dist/firefox/.staging/`; run/await the Firefox webpack build into the staging dir (or pre-build then copy `background.js`); transform `manifest.json` as above; zip staging → `dist/firefox/testudoq-<version>-firefox.zip`; remove staging.
   - Deterministic zip (sorted entries, fixed timestamps) for reproducible artifacts.
4. **Wire npm scripts** (replace the ad-hoc `build:firefox`/`ff-build`):
   - `"build:chrome": "npm run build-extension && node package.mjs chrome"`
   - `"build:firefox": "npm run build-extension && node package.mjs firefox"`
   - `"build:all": "npm run build-extension && node package.mjs all"`
   - `"package": "npm run build:all"`
   - Keep `"build-extension"` as the shared codebase build.
5. **Validate**: extend `validate-build.mjs` (or add `validate-package.mjs`) to assert both ZIPs exist, contain `manifest.json` at root, and that the Firefox manifest has `background.scripts` + `browser_specific_settings.gecko` and no `service_worker`.
6. **Automation (optional but recommended)**: add `.github/workflows/build.yml` — `npm ci` → `npm run build:all` → upload `dist/` as artifacts (tag/release on version bump).
7. **Docs**: update `AGENTS.md` build section with the new `build:chrome` / `build:firefox` / `build:all` commands and the `dist/` layout.

## Risks / open items

- **Firefox content scripts as modules**: `content_scripts[].type: module` is not honored by Firefox; the content-script bundles must be classic. Confirm the Firefox webpack config emits non-module content scripts (same IIFE setting) and drop `type` from the Firefox manifest content_scripts.
- **CSP hashes**: the Chrome `script-src` hashes are Chrome-specific; the Firefox manifest uses the plain `extension_pages` string, so hashes are dropped for Firefox.
- **Gecko id / signing**: `browser_specific_settings.gecko.id` is required for install; AMO signing (`web-ext sign`) needs credentials and is out of scope for local packaging.
- **Reproducibility**: fixed zip timestamps require a deterministic file walk; keep source order stable.

## Validation

- `npm run build:all` exits 0 and creates both ZIPs under `dist/`.
- `unzip -l` (or `tar -tf`) shows `manifest.json` at the archive root of each ZIP.
- Firefox ZIP manifest: `background.scripts` present, `service_worker` absent, `browser_specific_settings.gecko.id` present.
- Chrome ZIP manifest unchanged (service_worker + type module).
- `npm run lint` still passes.

## Out of scope

- AMO signing/submission.
- Source changes to extension logic (only build/packaging + Firefox manifest transform).
- CI secrets for signing.