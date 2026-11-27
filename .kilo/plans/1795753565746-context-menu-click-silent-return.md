# Plan: Fix context-menu configuration items clicking to nothing

**Branch to create:** `fix/context-menu-click-handler-args`
**Plan file:** `.kilo/plans/1795753565746-context-menu-click-silent-return.md`
**Scope:** Click path `chrome-menu-builder.mjs` → `context-menu.mjs` (`handleClick`) → `inject-value-request-handler.mjs`. Smallest change only; no permission broadening; no new dependencies.

## Objective and scope

Investigate why left-clicking configuration items (values from `template/config.json`) in the context menu appears to do nothing, while "Customise menus" and "Help/Support" work. Verify the actual cause in the click path rather than assuming the leading-slash script path or missing tab permissions. Treat "Operational mode" radio items separately. Make the smallest appropriate fix, add/update tests, and document the checks to run.

## Current state and findings (evidence-based)

Source files use `.mjs` (AGENTS.md/SPEC.md reference `.js`; actual source is `.mjs`). Tests are `test/**/*-spec.mjs`, run by `npm run test:unit` → `cross-env NODE_ENV=test jest` (`testMatch: ['**/*.spec.mjs']`).

**Click path (two `contextMenus.onClicked` listeners both fire on every click):**

1. Listener 1 — `chrome-menu-builder.mjs:337` (registered via `new ChromeMenuBuilder(browserAPI)` at `background.mjs:87`): calls `itemHandlers[itemId](tab.id, { menuId, value })` where `itemHandlers[itemId]` is `handleClick` (set by `processMenuObject` → `menuBuilder.menuItem(title, parentMenu, onClick=handleClick, value)`). **Correct shape** — matches `handleClick(tabId, value)` at `context-menu.mjs:45`.
2. Listener 2 — `background.mjs:306-319`: calls `EXTENSION_STATE.menuInstance.onClick(info, tab)` = `handleClick(info, tab)`. **Wrong shape** — `tabId=info` (click-info object), `value=tab` (tab object).

**`handleClick` behavior (`context-menu.mjs:45-153`):**
- With correct args `(tab.id, {menuId, value})`: `menuValue = value.value` (the config string), builds `requestValue = {_type:'literal', value: menuValue}`, calls `handlers['injectValue'](browserInterface, tabId, requestValue)` → `injectValueRequestHandler`.
- With wrong args `(info, tab)`: `menuValue = tab.value` = `undefined`; not in `menuValueCache` (cache was removed — "cacheMenuValue removed as part of refactor"); hits the silent early-return at lines 90-96 (`console.warn('No menu value found')` + `return`). **No `showMessage`, no rejection, nothing visible.**
- Error branch (lines 142-152): on handler rejection, calls `browserInterface.showMessage('Action failed: ...')` then rethrows — errors ARE surfaced, but only for rejections, not for resolved `{success:false}`.

**`inject-value-request-handler.mjs:9-19`:** `executeScript(tabId, '/content-scripts/inject-value.mjs')` then `sendMessage(tabId, requestValue)`; try/catch logs + rethrows on rejection.

**Content script (`template/content-scripts/inject-value.mjs`):** listens on `chrome.runtime.onMessage`, calls `executeRequest(request)` which targets `document.activeElement`. After a right-click, `document.activeElement` is typically `document.body` (not an input/textarea/contenteditable), so `injectValueToActiveElement` returns early and `sendMessage` resolves `{success: false}` — **resolved, not rejected, so `handleClick`'s catch block is not triggered and no `showMessage` is shown.**

**Why Customise/Help work but config items don't:**
- "Customise menus" → `browserInterface.openSettings` (ignores args, navigates). "Help/Support" → `() => openUrl(...)` (ignores args, navigates). Both work via listener 1.
- Config items → `handleClick` → `injectValueRequestHandler` → injects into `document.activeElement` (not focused) → no visible change, `sendMessage` resolves `{success:false}` silently.

**Verified — rules out the assumed causes:**
- Script path `/content-scripts/inject-value.mjs`: `template/content-scripts/inject-value.mjs` exists and is copied to `pack/content-scripts/inject-value.mjs` by `prepack-extension` (`copyfiles -u 1 template/**/* pack`). Chrome `scripting.executeScript` resolves root-relative file paths. Path is structurally valid. → NOT the cause (Chrome).
- Tab permissions: manifest grants `contextMenus`, `storage`, `tabs`, `activeTab`, `scripting`, `clipboardWrite`, `clipboardRead`, `notifications`. `activeTab` is activated by the context-menu gesture, so `scripting.executeScript` and `tabs.sendMessage` on the active tab are permitted. → NOT the cause.

**Operational mode radio items:** Do NOT exist in current code. `addStaticFooter` (`context-menu.mjs:314`) adds only separator + "Customise menus" + "Help/Support"; `addGenericMenus` was removed in the refactor; `handlerType` is fixed at `'injectValue'` and never changed. Their lack of visible feedback is **expected** — they were intentionally removed. References in `test/context-menu.spec.mjs` (e.g. "Operational mode" submenu, `menuBuilder.choice` calls) use a mocked menu builder and describe behavior not present in the real implementation (stale/aspirational assertions).

## Root cause

Two findings:

1. **Symptom cause (config items vs Customise/Help):** Config items route through `injectValueRequestHandler`, whose content script injects into `document.activeElement`, which is not focused after a right-click. `sendMessage` resolves `{success: false}` (not a rejection), so `handleClick` surfaces nothing — no `showMessage`, no visible change. Customise/Help work because their handlers ignore args and navigate. This is the actual reason config items "appear to do nothing."

2. **Click-path defect (separate, verifiable bug):** Listener 2 in `background.mjs` calls `handleClick(info, tab)` with wrong arguments, causing a silent early-return (no `showMessage`, no rejection). This is a real bug in the click path but does not explain the config-vs-Customise difference (listener 1 handles both correctly).

## Recommended approach

**Smallest fix:** Remove the duplicate, wrong-args `contextMenus.onClicked` listener from `background.mjs` (lines 306-319). This eliminates the defective `handleClick(info, tab)` path. Leave listener 1 (menu builder) as the single correct click dispatcher.

**Out of scope for this pass (documented as follow-up):** The `document.activeElement` targeting means config items may still produce no visible feedback if nothing is focused. Recommended follow-up: in `handleClick`, after awaiting the handler, check whether the result indicates failure (e.g. `{success: false}`) and call `browserInterface.showMessage`. Do not broaden permissions. Do not re-add operational mode UI. Do not touch the content script in this pass.

## Implementation tasks

All tasks sequential (single file change + tests). No parallel file conflicts.

### T-1: Remove duplicate wrong-args click listener
- **File:** `src/main/background.mjs`
- **Activity:** Delete the `browserAPI.contextMenus.onClicked.addListener((info, tab) => { ... EXTENSION_STATE.menuInstance.onClick(info, tab) ... })` block (lines 306-319). Keep `EXTENSION_STATE.menuInstance` assignment (harmless) — minimal change, remove only the listener block.
- **Acceptance:** The block is gone; no other reference to `menuInstance.onClick` remains; `EXTENSION_STATE.menuInstance` still assigned at line 376.
- **Risk:** Low — listener 2 was a no-op/silent-return for all items (listener 1 does the real work). Removal cannot break working items.

### T-2: Add `executeScript` and `sendMessage` to the `browserInterface` mock
- **File:** `test/context-menu.spec.mjs`
- **Activity:** Add `executeScript: jest.fn().mockResolvedValue([{ result: true }])` and `sendMessage: jest.fn().mockResolvedValue({ success: true })` to the `browserInterface` mock in `beforeEach`.
- **Acceptance:** Mock has both methods; existing tests still pass.

### T-3: Add click-path unit tests for `handleClick` via `contextMenu.onClick`
- **File:** `test/context-menu.spec.mjs`
- **Activity:** Add a new describe block:
  - `onClick(tabId, { menuId, value })` with `handlerType='injectValue'` calls `executeScript(tabId, '/content-scripts/inject-value.mjs')` and `sendMessage(tabId, { _type: 'literal', value })`.
  - Handler rejection → `showMessage` called with 'Action failed...' and promise rejects (errors surfaced, not silent).
  - `onClick` with missing/empty value → no `executeScript` call (documents current silent-return behavior at lines 90-96).
- **Acceptance:** All three assertions pass; no regressions in existing context-menu tests.

## Testing and acceptance criteria

- `npm run lint` (ESLint crockford over `src` and `test`) — must pass.
- `npm run test:unit` (jest, `test/**/*.spec.mjs`) — baseline before change, then post-change; new/updated context-menu tests pass; no regressions in `chrome-menu-builder-spec.mjs` / `inject-value-request-handler.spec.mjs`.
- `npm run test:e2e` if Playwright available — existing e2e specs reference stale IDs/imports and may not run; document rather than fix in this pass.
- Manual (post-implement, outside this session): load unpacked extension, right-click a page with a focused input, click a config item, confirm value injected; confirm Customise/Help still open; confirm no console errors from the removed listener.

## Dependencies, risks and parallelisation

- **Dependencies:** None external. Uses existing stack (jest, ESLint crockford).
- **Parallelisation:** None needed — single-file change plus tests in the same file.
- **Shared-file conflicts:** `test/context-menu.spec.mjs` is touched by T-2 and T-3 only; `src/main/background.mjs` by T-1 only. No cross-file conflicts.
- **Risks:**
  - Shell/test execution is blocked in this planning session; baseline test results were not captured. The implementer must run `npm run lint` and `npm run test:unit` and record before/after results.
  - Removing listener 2 fixes the click-path defect but does NOT resolve the `document.activeElement` visibility issue; config items may still show no visible feedback if nothing is focused. This is a documented remaining uncertainty / follow-up.
  - `test/inject-value-request-handler.spec.mjs` imports from non-existent `template/lib/inject-value-request-handler.mjs` (pre-existing broken import) — out of scope.
  - Firefox `executeScript` passes the path string as `code` (latent issue) — out of scope (Chrome-focused task).

## Readiness checklist

- [ ] Branch `fix/context-menu-click-handler-args` created from default branch.
- [ ] Root cause documented (symptom = `document.activeElement` targeting + silent `sendMessage` resolution; click-path defect = duplicate wrong-args listener).
- [ ] Fix scoped to removing listener 2 in `background.mjs`; no permission broadening.
- [ ] Tests specified for `handleClick` click-path (correct args, error surfacing, silent-return).
- [ ] Checks to run identified: `npm run lint`, `npm run test:unit`, optional `npm run test:e2e`, manual verification.
- [ ] Remaining uncertainty documented: `document.activeElement` follow-up; baseline test results not captured in this session.

## Open question for implementer

Whether to also address the `document.activeElement` visibility issue in this pass (e.g. surface `showMessage` in `handleClick` when `sendMessage` returns `{success:false}`) or defer it as a follow-up. The smallest fix (T-1 only) removes the click-path defect but may not fully resolve the user's "appears to do nothing" symptom if nothing is focused.
