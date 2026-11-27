# Plan: Fix Chrome Extension MV3 Service Worker Bundle Failure (Status 15)

**Branch:** `fix/service-worker-bundle-status15`
**Plan file:** `.kilo/plans/1795755939454-service-worker-bundle-fix.md`
**Scope:** Webpack bundle configuration and manifest CSP to produce a single self-contained service worker file.

---

## Problem Statement

Chrome Extension MV3 service worker fails to register with **Status code: 15** and console shows:
```
Uncaught TypeError: Cannot read properties of undefined (reading 'onClicked')
```

**Root cause:** The built `pack/background.mjs` contains unresolved ES module `import` statements. Chrome MV3 service workers **cannot resolve relative imports at runtime** — all dependencies must be bundled into a single self-contained file. Additionally, the CSP `script-src-elem: ["self"]` directive may block module script evaluation in the service worker context.

---

## Evidence

### Current `pack/background.mjs` (lines 1-26):
```javascript
import ContextMenu from './lib/context-menu.mjs';
import processMenuObject from './lib/process-menu-object.mjs';
import GremlinsAttackHandler from './lib/gremlins-attack-handler.mjs';
import FirefoxMenuBuilder from './lib/firefox-menu-builder.mjs';
import ChromeMenuBuilder from './lib/chrome-menu-builder.mjs';
import FirefoxBrowserInterface from './lib/firefox-browser-interface.mjs';
import ChromeBrowserInterface from './lib/chrome-browser-interface.mjs';
```

### Current `webpack.config.mjs`:
- Creates **23 separate entry points** (one per file in `src/main` and `src/lib`)
- Outputs each as a separate ES module file with imports intact
- No code splitting disabled (`splitChunks: false`, `runtimeChunk: false` missing)
- Service worker entry is not isolated as a single bundle

### Current `template/manifest.json` CSP:
```json
"script-src-elem": ["self"]
```
This restricts script element loading to `'self'` only, which can block module execution in service workers.

---

## Solution

### 1. Fix Webpack Config (`webpack.config.mjs`)
- Make `background.mjs` the **only bundled entry point** that includes all its dependencies
- Other main files (`inject-value.mjs`, `options.mjs`, `paste.mjs`) remain as separate entries (they're injected/executed separately, not as service workers)
- Lib files become dependencies bundled into `background.mjs`, not separate entries
- Add `optimization.splitChunks: false` and `runtimeChunk: false` to prevent code splitting

### 2. Fix Manifest CSP (`template/manifest.json`)
- Remove `"script-src-elem": ["self"]` directive entirely
- The `"script-src"` array already includes `"self"` and necessary hashes

### 3. Rebuild and Verify
- Run `npm run build-extension`
- Verify `pack/background.mjs` contains **zero `import`/`export` statements**
- Load unpacked extension in Chrome
- Open Service Worker DevTools console — confirm no errors
- Verify `chrome.contextMenus` is defined during initialization

---

## Implementation Tasks

### T-1: Modify `webpack.config.mjs` for single-file service worker bundle
- **File:** `webpack.config.mjs`
- **Changes:**
  - Replace dynamic `buildEntries()` with explicit entries object
  - Only `background.mjs` as bundled entry; other main files as separate entries
  - Remove `lib` files from entries (they become dependencies)
  - Add `optimization.splitChunks: false` and `runtimeChunk: false`

### T-2: Modify `template/manifest.json` CSP
- **File:** `template/manifest.json`
- **Change:** Remove `"script-src-elem": ["self"]` from `content_security_policy`

### T-3: Rebuild extension and verify bundle
- **Command:** `npm run build-extension`
- **Verification:** `pack/background.mjs` has no imports; file size increased (bundled deps)

### T-4: Manual verification in Chrome
- Load `pack/` as unpacked extension
- Open Service Worker DevTools → Console
- Confirm: No "status 15", no "onClicked undefined", `chrome.contextMenus` accessible

---

## Acceptance Criteria

- ✅ `pack/background.mjs` contains **no `import` or `export` statements**
- ✅ Service worker registers without Status 15
- ✅ Service Worker DevTools console shows initialization logs, no errors
- ✅ `chrome.contextMenus` is defined and listeners register successfully
- ✅ Extension context menu appears and functions on right-click

---

## Risk Assessment

| Risk | Mitigation |
|------|------------|
| Other main entries (`inject-value.mjs`, etc.) may need their deps bundled too | They're content scripts / injected scripts — loaded via `executeScript` or content_scripts, not as service workers. Keep as separate entries. |
| Firefox may need different bundle | Firefox also supports MV3 service workers; single bundle works for both. `isFirefox` runtime detection preserved. |
| CSP hashes may need updating | Only removing `script-src-elem`; existing `script-src` hashes unchanged. |

---

## Readiness Checklist

- [x] Root cause identified: unresolved imports in service worker bundle
- [x] CSP blocking factor identified: `script-src-elem`
- [x] Webpack config changes defined
- [x] Manifest changes defined
- [x] Verification steps specified