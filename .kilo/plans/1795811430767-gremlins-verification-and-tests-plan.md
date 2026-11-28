# Gremlins Attack Reactivation - Updated Project Plan

**Project:** TestudoQ Browser Extension  
**Focus:** Reactivate/improve gremlins attack functionality (SPEC-GM-*)  
**Created:** 2026-11-27  
**Updated:** 2026-11-28  
**Status:** Implementation Complete — Manual Verification & Test Coverage Pending

---

## 1. Objective and Scope

### Objective
Complete the gremlins chaos-testing feature reactivation by:
- Performing manual browser verification in Chrome and Firefox (SPEC-GM-01 through SPEC-GM-05)
- Creating missing unit test files for Firefox menu builder and context menu integration
- Updating SPEC.md to reflect verified status (no checkboxes marked without manual evidence)
- Resolving contradiction between SPEC.md checkboxes and Known gaps section

### Scope
**In Scope:**
- Manual browser testing in Chrome and Firefox for all SPEC-GM-* criteria
- Create `test/firefox-menu-builder-spec.mjs` and `test/context-menu-integration-spec.mjs`
- Update SPEC.md with manual test evidence and corrected Known gaps
- Run full test suite (`npm test`) successfully

**Out of Scope:**
- Source code changes (implementation is complete)
- New dependencies
- Performance monitoring, attack statistics

---

## 2. Current State Summary

### Implementation Status: ✅ COMPLETE
All gremlins attack functionality has been implemented:

| Component | Status | Evidence |
|-----------|--------|----------|
| `gremlins-attack-handler.mjs` | ✅ Implemented | Validation, execution, stop logic complete |
| `context-menu.mjs` | ✅ Integrated | `addGremlinsAttackMenu()` at lines 356-378, called in `rebuildMenu()` |
| `background.mjs` | ✅ Integrated | Message handling for start/stop gremlins |
| `gremlins-handler.mjs` (content script) | ✅ Implemented | Script loading, horde creation, message handling |
| `options-gremlins-bookmarklet-handler.mjs` | ✅ Implemented | Configuration UI with checkboxes |
| `manifest.json` | ✅ Configured | `gremlins.min.js` in `web_accessible_resources` |
| `firefox-menu-builder.mjs` | ✅ Fixed | `separator()` accepts `options.contexts` (lines 52-60) |
| `test/gremlins-attack-handler-spec.mjs` | ✅ Created | 20 test cases covering validation, start/stop, config |

### Verification Status: ❌ NOT DONE
No manual browser testing has been performed. SPEC.md checkboxes were marked based on code inspection only, violating the rule: "Do not claim a criterion is complete without evidence. If a check cannot be automated, record the manual check and its result."

### Test Coverage Status: ⚠️ PARTIAL
- ✅ `gremlins-attack-handler-spec.mjs` (20 tests)
- ✅ `chrome-menu-builder-spec.mjs` (existing)
- ❌ `firefox-menu-builder-spec.mjs` (planned, not created)
- ❌ `context-menu-integration-spec.mjs` (planned, not created)

### SPEC.md Contradiction
- **Checkboxes:** All SPEC-GM-01 through SPEC-GM-05 marked `[x]` with code-only evidence
- **Known gaps (line 66):** "Full testing cycle pending (menu visibility, click handling, script injection, species config, cross-browser)"
- **Must resolve:** Uncheck all SPEC-GM-* items; update Known gaps to reflect actual state

---

## 3. Remaining Tasks

### Task V-01: Manual Browser Verification — Chrome
| Field | Value |
|-------|-------|
| **Objective** | Verify all SPEC-GM-* criteria in Chrome MV3 |
| **Activities** | 1. Build extension (`npm run build:prod`)<br>2. Load unpacked in Chrome (`chrome://extensions`)<br>3. Test SPEC-GM-01: Right-click page/selection/link/editable → verify "Gremlins attack" visible<br>4. Test SPEC-GM-02: Click menu item → verify no CSP errors, `gremlins` object initializes, horde unleashes<br>5. Test SPEC-GM-03: Open options → select species/mogwais/strategy → run attack → verify config used<br>6. Test SPEC-GM-04: Full cycle (menu → click → injection → attack → stop) on various page types<br>7. Record evidence: screenshots, console logs, Chrome version, date |
| **Files** | All gremlins-related files |
| **Dependencies** | None |
| **Acceptance Criteria** | All 4 criteria verified in Chrome with documented evidence |
| **Testing** | Manual browser testing |
| **Risk** | Medium — CSP or service worker issues possible |
| **Effort** | Medium |

### Task V-02: Manual Browser Verification — Firefox
| Field | Value |
|-------|-------|
| **Objective** | Verify all SPEC-GM-* criteria in Firefox MV3 |
| **Activities** | 1. Build extension (`npm run build:prod`)<br>2. Load temporary in Firefox (`about:debugging`)<br>3. Test SPEC-GM-01: Right-click all contexts → verify menu item visible<br>4. Test SPEC-GM-02: Click menu item → verify no CSP errors, `gremlins` initializes<br>5. Test SPEC-GM-03: Options page → configure → run attack → verify config propagation<br>6. Test SPEC-GM-05: Full cycle on various page types<br>7. Verify Firefox-specific APIs (`browser.menus`, `browser.runtime`)<br>8. Record evidence: screenshots, console logs, Firefox version, date |
| **Files** | All gremlins-related files; `firefox-browser-interface.mjs`, `firefox-menu-builder.mjs` |
| **Dependencies** | V-01 (can run in parallel) |
| **Acceptance Criteria** | All 4 criteria verified in Firefox with documented evidence |
| **Testing** | Manual browser testing |
| **Risk** | Medium — Firefox MV3 differences |
| **Effort** | Medium |

### Task T-01: Create Firefox Menu Builder Unit Tests
| Field | Value |
|-------|-------|
| **Objective** | Create `test/firefox-menu-builder-spec.mjs` covering FirefoxMenuBuilder |
| **Activities** | 1. Model after `chrome-menu-builder-spec.mjs`<br>2. Test `rootMenu`, `subMenu`, `separator` (with/without contexts), `menuItem`, `choice`, `removeAll`, `selectChoice`<br>3. Test separator `contexts` parameter (the fix from GM-02)<br>4. Test context-specific standard menu items (page, selection, link, editable)<br>5. Use `FakeBrowserAPI` from `test/utils/fake-chrome-api.mjs` (works for Firefox too)<br>6. Run `npm run lint` and ensure tests execute in testem |
| **Files** | New: `test/firefox-menu-builder-spec.mjs` |
| **Dependencies** | None |
| **Acceptance Criteria** | All FirefoxMenuBuilder methods tested; separator contexts verified; lint passes |
| **Testing** | `npm test` (testem CI) |
| **Risk** | Low |
| **Effort** | Small |

### Task T-02: Create Context Menu Integration Unit Tests
| Field | Value |
|-------|-------|
| **Objective** | Create `test/context-menu-integration-spec.mjs` testing ContextMenu with gremlins handler |
| **Activities** | 1. Test `ContextMenu` constructor registers `gremlinsAttack` handler<br>2. Test `rebuildMenu()` calls `addGremlinsAttackMenu()`<br>3. Test gremlins menu item created with correct ID (`testudo-gremlins-attack`) and contexts<br>4. Test click handler calls `gremlinsAttackHandler.start()` with browserInterface, tabId, config<br>5. Test error handling in click handler (showMessage called on failure)<br>6. Test handler switching doesn't affect gremlins menu item<br>7. Use `FakeBrowserAPI` and mock `menuBuilder` |
| **Files** | New: `test/context-menu-integration-spec.mjs` |
| **Dependencies** | T-01 (can run in parallel) |
| **Acceptance Criteria** | Context menu integration with gremlins handler fully tested; lint passes |
| **Testing** | `npm test` (testem CI) |
| **Risk** | Low |
| **Effort** | Small |

### Task D-01: Update SPEC.md with Verified Status
| Field | Value |
|-------|-------|
| **Objective** | Correct SPEC.md to reflect actual verification state |
| **Activities** | 1. Change all SPEC-GM-01 through SPEC-GM-05 checkboxes from `[x]` to `[ ]`<br>2. Update evidence notes to say "Pending manual browser verification" or record actual results after V-01/V-02<br>3. Update Known gaps section (line 66) to match: either "Manual verification in progress" or "Verified in Chrome/Firefox on YYYY-MM-DD"<br>4. Update Delivery order (line 71) to reflect current target<br>5. Update SPEC-GM-07 evidence to note tests written but not yet executed in CI<br>6. Ensure Definition of Done (section 7) criteria are honestly assessed |
| **Files** | `SPEC.md` |
| **Dependencies** | V-01, V-02 (for evidence), T-01, T-02 (for test coverage) |
| **Acceptance Criteria** | No checkboxes marked without manual evidence; Known gaps consistent with checkboxes; Definition of Done accurately reflected |
| **Testing** | Review SPEC.md completeness |
| **Risk** | Low |
| **Effort** | Small |

### Task C-01: Run Full Test Suite & CI Validation
| Field | Value |
|-------|-------|
| **Objective** | Ensure `npm test` passes (lint + unit + testem) |
| **Activities** | 1. Run `npm run lint` — must pass<br>2. Run `npm run test:unit` — must pass (Jest with passWithNoTests)<br>3. Run `npm run test:e2e` — must pass<br>4. Run `npm run test-browser` or `testem ci -l Chrome` — must pass with new test files<br>5. Fix any test failures or timeouts<br>6. Run `npm run build-extension` — must pass |
| **Files** | All test files, config files |
| **Dependencies** | T-01, T-02 |
| **Acceptance Criteria** | `npm test` exits 0; all new tests execute and pass |
| **Testing** | `npm test` |
| **Risk** | Medium — testem CI has been timing out |
| **Effort** | Medium |

---

## 4. Task Dependencies & Parallelisation

```
V-01 (Chrome verification) ──────────────────────┐
                                                  ├─→ D-01 (SPEC.md update)
V-02 (Firefox verification) ─────────────────────┘

T-01 (Firefox menu builder tests) ───────────────┐
                                                  ├─→ C-01 (Full test suite)
T-02 (Context menu integration tests) ───────────┘
```

**Parallelisation:**
- V-01 and V-02 can run in parallel (different browsers)
- T-01 and T-02 can run in parallel (independent test files)
- Test creation (T-01, T-02) can run in parallel with manual verification (V-01, V-02)

---

## 5. Definition of Done

**This work is complete when ALL of the following are true:**

### Manual Verification
- [ ] V-01: Chrome verification complete with evidence (screenshots/console logs, Chrome version, date)
- [ ] V-02: Firefox verification complete with evidence (screenshots/console logs, Firefox version, date)
- [ ] SPEC-GM-01 through SPEC-GM-05 checkboxes updated with manual test evidence only

### Test Coverage
- [ ] T-01: `test/firefox-menu-builder-spec.mjs` created, lint passes, tests execute in testem
- [ ] T-02: `test/context-menu-integration-spec.mjs` created, lint passes, tests execute in testem
- [ ] C-01: `npm test` exits 0 (lint + unit + testem all pass)

### Documentation
- [ ] D-01: SPEC.md Known gaps section consistent with checkbox states
- [ ] D-01: No acceptance criterion marked complete without manual browser evidence
- [ ] D-01: Delivery order and Next target accurately reflect remaining work

### Quality Gates
- [ ] `npm run lint` exits 0
- [ ] `npm run build-extension` exits 0
- [ ] No `test.only` or `test.skip` in any test file
- [ ] Existing behaviour preserved (inject value, paste, copy, options page)

### Branching
- [ ] All work done on a chore branch (e.g., `chore/gremlins-verification-and-tests`)
- [ ] No commits to `main` until Definition of Done fully met
- [ ] PR created for review before merge

---

## 6. Branching Strategy

**Required:** All remaining work must be done on a dedicated chore branch.

```
main
  └── chore/gremlins-verification-and-tests
        ├── V-01: Chrome manual verification
        ├── V-02: Firefox manual verification
        ├── T-01: Firefox menu builder tests
        ├── T-02: Context menu integration tests
        ├── D-01: SPEC.md updates
        └── C-01: CI validation
```

**Rationale:**
- Current `main` has implementation commits but no verification
- Branch protection (from dependency automation plan) requires PR + status checks
- Isolates verification work from other development
- Enables clean rollback if issues found during manual testing
- PR provides review checkpoint before merging to `main`

---

## 7. Immediate Next Steps

1. **Create chore branch:** `git checkout -b chore/gremlins-verification-and-tests`
2. **Start V-01 and V-02 in parallel:** Build extension, load in both browsers
3. **Create T-01:** `test/firefox-menu-builder-spec.mjs` (model on chrome-menu-builder-spec.mjs)
4. **Create T-02:** `test/context-menu-integration-spec.mjs` (test ContextMenu + gremlins handler)
5. **Run `npm run lint` and `npm run build-extension`** to establish baseline
6. **After manual verification:** Update SPEC.md (D-01) with actual evidence
7. **Run `npm test`** (C-01) — fix any failures
8. **Open PR** for review and merge to `main`

---

## 8. Open Questions

1. **Testem timeout:** The testem CI run has been timing out (5+ minutes). Should we:
   - Investigate and fix the timeout first?
   - Run tests in headed mode for debugging?
   - Reduce test scope for CI?

2. **Firefox testing environment:** Is Firefox available for manual testing, or should we document as "not verified"?

3. **SPEC-GM-07 status:** The unit tests are written but not executed in CI. Should SPEC-GM-07 remain `[x]` with a note, or be unchecked until CI passes?

4. **Evidence format:** What format for manual test evidence? Screenshots in repo? Console logs in SPEC.md? External document?

---

*Plan saved to: `.kilo/plans/1795811430767-gremlins-verification-and-tests-plan.md`*