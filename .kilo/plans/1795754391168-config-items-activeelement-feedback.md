# Plan: Fix config items silent failure when no element is focused

**Branch to create:** `fix/config-items-no-feedback-activeelement`
**Plan file:** `.kilo/plans/1795754391168-config-items-activeelement-feedback.md`
**Scope:** HandleClick result processing in `context-menu.mjs` — check handler result for `{success: false}` and surface feedback via `showMessage`. No permission changes; no new dependencies.

---

## Problem Statement

After the previous fix (removing duplicate wrong-args listener), config items still "appear to do nothing" when clicked after a right-click with no focused element.

**Root cause (documented follow-up from previous plan):**
1. Config items → `injectValueRequestHandler` → executes content script → `sendMessage`
2. Content script (`template/content-scripts/inject-value.mjs`) targets `document.activeElement`
3. After right-click, `document.activeElement` is typically `document.body` (not input/textarea/contenteditable)
4. `helpers.executeRequest()` returns `false` (line 92-94)
5. `sendResponse({ success: false })` — **resolves**, not rejects
6. `injectValueRequestHandler` returns `{success: false}`
7. `handleClick` only catches **rejections** (line 142), ignores resolved failures
8. Result: No `showMessage`, no visible feedback, silent return

---

## Current Flow

```
handleClick (context-menu.mjs:45)
  └─► handlers['injectValue'](browserInterface, tabId, requestValue)
        └─► injectValueRequestHandler (inject-value-request-handler.mjs:9)
              ├─► executeScript(tabId, '/content-scripts/inject-value.mjs')
              └─► sendMessage(tabId, requestValue)
                    └─► content script: executeRequest() → returns false → sendResponse({success: false})
                          └─► RESOLVES {success: false}
                            └─► handleClick returns {success: false} — NO showMessage, NO error
```

---

## Solution Options

### Option A: Fix in `handleClick` (Recommended — smallest change)
After awaiting handler result, check for `{success: false}` and call `showMessage`.

```javascript
// After line 131 in context-menu.mjs
const handlerResult = await handlers[handlerType](browserInterface, tabId, requestValue);
executionContext.markPhase('handlerEnd');

// NEW: Check for silent failure
if (handlerResult && handlerResult.success === false) {
    const msg = 'No editable element focused. Click an input/textarea first, then retry.';
    browserInterface.showMessage(msg);
    console.warn('[ContextMenu] Injection failed:', { ...executionContext, result: handlerResult });
    return handlerResult; // or throw to trigger existing error path
}
return handlerResult;
```

**Pros:** Minimal, centralized, handles all handlers uniformly, uses existing `showMessage`.
**Cons:** Assumes all handlers return `{success: false}` on failure (currently only injectValue).

### Option B: Fix in `injectValueRequestHandler`
Throw on `{success: false}` so existing catch block triggers `showMessage`.

```javascript
// In inject-value-request-handler.mjs
const result = await browserInterface.sendMessage(tabId, requestValue);
if (result && result.success === false) {
    throw new Error('No editable element focused');
}
return result;
```

**Pros:** Reuses existing error path, explicit failure signaling.
**Cons:** Changes handler contract, only fixes injectValue.

### Option C: Fix in content script
Reject instead of resolve on failure (requires async sendResponse pattern change).

**Pros:** Semantic correctness.
**Cons:** Larger change, affects message passing contract.

---

## Recommended Approach: Option A (Fix in `handleClick`)

**Rationale:**
- Single location handles all handler types
- Uses existing `showMessage` UI feedback mechanism
- Backward compatible — doesn't change handler return contracts
- Centralized logging for debugging
- Minimal code change (~8 lines)

---

## Implementation Tasks

### T-1: Add failure-result check in `handleClick`
- **File:** `src/lib/context-menu.mjs`
- **Location:** After `executionContext.markPhase('handlerEnd')` (line 132), before `console.log('Action completed')`
- **Change:** Check `handlerResult.success === false`, call `browserInterface.showMessage` with user-friendly message, log warning
- **Acceptance:** Config item click with no focused element shows alert "No editable element focused..."

### T-2: Add unit test for silent-failure case
- **File:** `test/context-menu.spec.mjs`
- **Activity:** Add test in `Click Handler (onClick)` describe block:
  - Mock `sendMessage` to resolve `{success: false}`
  - Call `onClick` with valid value
  - Assert `showMessage` called with expected message
  - Assert result is `{success: false}`
- **Acceptance:** New test passes; existing click-handler tests still pass

### T-3: Verify manual behavior
- **Manual test:** Load unpacked extension, right-click page (no focused input), click config item → should show alert
- **Regression test:** Right-click in focused input, click config item → value injected, no alert

---

## Testing and Acceptance Criteria

- `npm run lint` — passes
- `npm run test:unit` — new test passes; no regressions in context-menu click-handler tests
- Manual verification: alert shown when no element focused; value injected when element focused

---

## Dependencies, Risks, Parallelisation

- **Dependencies:** None external
- **Parallelisation:** T-1 and T-2 can be done sequentially in same session
- **Risks:**
  - `showMessage` uses `chrome.tabs.query({active:true})` — gets active tab, which is correct for context-menu gesture
  - Message text should be actionable ("Click an input/textarea first")
  - Don't break existing error path for true exceptions

---

## Open Questions

1. **Message text:** "No editable element focused. Click an input/textarea first, then retry." — OK?
2. **Return value:** Should `handleClick` return `{success: false}` or throw to reuse error logging? (Recommend: return, log warning)
3. **Handler contract:** Should we document that handlers should return `{success: false}` for expected failures? (Yes, in follow-up)

---

## Readiness Checklist

- [ ] Plan created and saved
- [ ] Root cause confirmed: resolved `{success: false}` not handled
- [ ] Fix scoped to `handleClick` result processing
- [ ] Test specified for silent-failure case
- [ ] Manual verification steps defined