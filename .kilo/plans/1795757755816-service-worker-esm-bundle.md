# Plan: Fix Chrome MV3 Service Worker Status 15 via Valid ESM Bundle

**Branch:** `fix/service-worker-bundle-status15`
**Plan file:** `.kilo/plans/1795757755816-service-worker-esm-bundle.md`
**Scope:** Webpack ESM output configuration, manifest `"type": "module"`, and build validation for the service worker entry.

---

## Problem Statement

Chrome Extension MV3 service worker fails to register with **Status code: 15** and console shows:
```
Uncaught TypeError: Cannot read properties of undefined (reading 'onClicked')
```

**Root cause:** The built `pack/background.mjs` uses webpack's legacy `__webpack_require__` module format (line 1: `/******/ var __webpack_modules__ = ({`), not native ES module syntax. The manifest declares `"type": "module"` for the background service worker, so Chrome attempts to parse the file as a native ES module. The legacy webpack bootstrap is valid JavaScript but not valid ES module syntax, causing registration to fail with Status 15.

## Current State and Findings

### `pack/background.mjs` (built output)
- 3495 lines, ~203 KiB, single bundled file — good
- **Zero** native `import`/`export` statements — bad for `"type": "module"`
- Uses `__webpack_require__`, `__webpack_require__.r`, `__webpack_require__.d` (legacy webpack runtime)
- Ends with `})()` (IIFE wrapper) — not a bare ES module
- `node --check` passes (valid JavaScript, but not valid ES module)

### `webpack.config.mjs`
- `output.library: { type: 'module' }` — adds a library wrapper that conflicts with a service worker entry's purpose (a service worker is not a library to be consumed by other scripts)
- `output.module: true`, `output.chunkFormat: 'module'` — correct for ESM output
- `experiments.outputModule: true` — correct for ESM output
- `output.environment: { module: true }` — unnecessary for ESM output
- `experiments.topLevelAwait: true` — unnecessary; source uses `.then()`/`.catch()`, not top-level `await`

### `template/manifest.json`
- `"type": "module"` was **removed** from `background` section in a prior change — must be restored per user decision (Option B)
- `script-src-elem` already removed — good
- `script-src` includes `'unsafe-inline'` and `'unsafe-eval'` — retained

### `validate-build.mjs`
- Line 68: `manifest.background.type === 'module'` — will fail now that `type` was removed; must be updated to validate the intended ESM configuration and built output

### `copy-files.mjs`
- `background.mjs` already removed from `filesToCopy` — webpack bundle is preserved, not overwritten by unbundled source

### `src/main/background.mjs` (source entry)
- 7 relative imports to `../lib/*.mjs` — all local, no node_modules dependencies
- No top-level `await`, no dynamic `import()`
- All lib files are self-contained within `src/lib`

## Assumptions and Decisions

| Decision | Rationale |
|----------|-----------|
| **Option B: Keep `"type": "module"` in manifest** | User explicitly preferred this route; Chrome MV3 service workers support ES modules natively |
| **Remove `output.library` from webpack config** | A service worker entry is not a library; `library.type: 'module'` adds a wrapper that conflicts with the worker's purpose as a standalone module |
| **Remove `output.environment.module`** | Not needed for ESM output; `chunkFormat: 'module'` + `outputModule: true` suffice |
| **Remove `experiments.topLevelAwait`** | Source uses promise chains (`.then()`/`.catch()`), not top-level `await` |
| **No dynamic `import()`** | Confirmed absent in source; Chrome service workers do not support dynamic import |
| **Single bundled file** | All 7 lib dependencies are local; webpack bundles them into `background.mjs` |

## Recommended Approach

### 1. `webpack.config.mjs` — Emit valid ESM service worker bundle
- Remove `output.library` entirely (no library wrapper for a service worker entry)
- Keep `output.module: true` and `output.chunkFormat: 'module'`
- Remove `output.environment: { module: true }`
- Keep `experiments.outputModule: true`
- Remove `experiments.topLevelAwait: true`
- Keep `optimization.splitChunks: false` and `optimization.runtimeChunk: false` (prevents auxiliary chunks service workers cannot fetch)
- Keep `filename: '[name]'` so entry key `background.mjs` → output `pack/background.mjs`

### 2. `template/manifest.json` — Restore `"type": "module"`
- Add `"type": "module"` back to `background` section alongside `service_worker: "background.mjs"`

### 3. `validate-build.mjs` — Validate intended ESM configuration
- Check `manifest.background.service_worker === 'background.mjs'`
- Check `manifest.background.type === 'module'`
- Check `pack/background.mjs` contains native `import` or `export` statements (ESM output)
- Check `pack/background.mjs` does NOT contain `__webpack_require__` (legacy format)
- Check `pack/background.mjs` does NOT contain `import(` (dynamic import)

## Implementation Tasks

| Task | File | Activities | Acceptance Criteria |
|------|------|------------|---------------------|
| T-1 | `webpack.config.mjs` | Remove `output.library`; remove `output.environment.module`; remove `experiments.topLevelAwait`; keep `output.module`, `output.chunkFormat`, `experiments.outputModule`, `splitChunks: false`, `runtimeChunk: false` | Webpack compiles successfully; `pack/background.mjs` contains native `import`/`export` |
| T-2 | `template/manifest.json` | Add `"type": "module"` to `background` section | Manifest JSON is valid; `background.type === 'module'` |
| T-3 | `validate-build.mjs` | Update manifest check to require `type === 'module'`; add checks for ESM output (`import`/`export` present, `__webpack_require__` absent, dynamic `import()` absent) | Validation passes on correct build; fails on legacy-format build |
| T-4 | Build pipeline | Run `npm run build-extension` | Build exits 0; `pack/background.mjs` is a single self-contained ESM file |
| T-5 | Chrome verification | Load `pack/` as unpacked extension; open Service Worker DevTools console | No Status 15; no `onClicked` undefined; initialization logs present; `chrome.contextMenus` accessible |

## Testing and Acceptance Criteria

- ✅ `pack/background.mjs` contains native `import`/`export` statements (ESM output)
- ✅ `pack/background.mjs` contains zero `__webpack_require__` references
- ✅ `pack/background.mjs` contains zero `import(` (dynamic import) calls
- ✅ `pack/background.mjs` is a single file (no auxiliary chunks)
- ✅ `template/manifest.json` `background.type === 'module'`
- ✅ `validate-build.mjs` passes on correct build
- ✅ `npm run build-extension` exits 0
- ✅ Chrome Service Worker console: no Status 15, no errors, initialization logs present
- ✅ `chrome.contextMenus` is defined and listeners register successfully

## Dependencies, Risks and Parallelisation

- **Sequential:** T-1 → T-4 → T-5 (webpack config must be correct before build and Chrome verification)
- **Parallel:** T-2 and T-3 can be done in parallel with T-1 (manifest and validation are independent of webpack config details)
- **Risk:** Webpack 5 ESM output may require tuning beyond the listed config changes; if `pack/background.mjs` still uses `__webpack_require__` after T-1, investigate `output.library` removal and `experiments.outputModule` interaction
- **Risk:** Chrome extension cache may retain old manifest; must reload extension in `chrome://extensions` after rebuild
- **Risk:** `node --check` validates JavaScript syntax but cannot confirm Chrome starts the service worker; Chrome verification (T-5) is required

## Readiness Checklist

- [ ] Root cause identified: legacy `__webpack_require__` format vs manifest `"type": "module"`
- [ ] Webpack config changes defined for valid ESM output
- [ ] Manifest change defined (restore `"type": "module"`)
- [ ] validate-build.mjs changes defined for ESM validation
- [ ] Chrome verification steps specified (T-5)
- [ ] Plan ready for implementation

---

**Ready to proceed when:**
- Scope and required decisions are agreed.
- The plan is ready for Code Mode to implement T-1 through T-4.
- Chrome verification (T-5) is scheduled in a Chrome-capable environment.