# Gremlins Attack Reactivation - Project Plan

**Project:** TestudoQ Browser Extension  
**Focus:** Reactivate/improve gremlins attack functionality (SPEC-GM-*)  
**Created:** 2026-11-27  
**Status:** Planning Phase

---

## 1. Objective and Scope

### Objective
Reactivate and verify the gremlins chaos-testing feature in the TestudoQ browser extension, ensuring:
- Context menu integration works correctly
- Gremlins script injection functions properly
- Species/mogwai configuration is respected
- Cross-browser compatibility (Chrome + Firefox) is maintained

### Scope (from SPEC.md)
**In Scope:**
- Gremlins attack functionality reactivation: context menu integration, script injection, species/mogwai configuration, cross-browser (Chrome + Firefox)
- Parts affected: `src/lib/gremlins-attack-handler.mjs`, `template/options-gremlins-bookmarklet-handler.mjs`, `src/lib/context-menu.mjs`, manifest web_accessible_resources
- Compatibility: MV3, Chrome + Firefox

**Out of Scope:**
- Source/build changes beyond gremlins reactivation
- New dependencies
- Performance monitoring, attack statistics (future improvements)

---

## 2. Current State and Findings

### Completed Components
| Component | Status | Notes |
|-----------|--------|-------|
| `gremlins-attack-handler.mjs` | ✅ Implemented | Validation, execution, stop logic complete |
| `context-menu.mjs` | ✅ Integrated | Handler registered in `handlers` object |
| `background.mjs` | ✅ Integrated | Message handling for start/stop gremlins |
| `gremlins-handler.mjs` (content script) | ✅ Implemented | Script loading, horde creation, message handling |
| `options-gremlins-bookmarklet-handler.mjs` | ✅ Implemented | Configuration UI with checkboxes for species/mogwais/strategies |
| `manifest.json` | ✅ Configured | `gremlins.min.js` in `web_accessible_resources` |
| `gremlins.min.js` | ✅ Present | Local copy in `template/` |

### Known Issues from Memory Bank
1. **Firefox Menu Builder**: `separator` function doesn't accept `contexts` parameter (unlike Chrome version)
2. **Context Menu Visibility**: Previously fixed for footer items (separator, Customize menus, Help/Support)
3. **No Automated Browser Tests**: Manual verification required for SPEC-GM-01 through SPEC-GM-05

### Test Coverage
- Unit tests: `test/chrome-menu-builder-spec.js` (ChromeMenuBuilder only)
- No tests for: gremlins-attack-handler, firefox-menu-builder, context-menu integration, cross-browser

---

## 3. Assumptions and Decisions

| Assumption | Decision |
|------------|----------|
| Handler implementation is complete | Proceed with integration testing and verification |
| gremlins.js via local `gremlins.min.js` | Use local file (already in web_accessible_resources) |
| MV3 service worker architecture | Current background.mjs uses service worker pattern |
| No new dependencies allowed | Use existing gremlins.js from `github:marmelab/gremlins.js#master` |
| Manual browser testing required | Plan for manual verification in Chrome and Firefox |

---

## 4. Recommended Approach

### Phase 1: Foundation & Verification (SPEC-GM-01)
**Priority:** Highest - Foundation for all other criteria

1. **Verify context menu integration**
   - Check that "Gremlins attack" menu item appears in context menu
   - Verify menu item appears in all contexts (page, selection, link, editable)
   - Test both Chrome and Firefox menu builders

2. **Fix Firefox Menu Builder separator** (if needed)
   - Update `firefox-menu-builder.mjs` separator to accept `contexts` parameter
   - Ensure consistency with Chrome implementation

### Phase 2: Script Injection & Execution (SPEC-GM-02)
**Priority:** High

1. **Verify script injection**
   - Click "Gremlins attack" menu item
   - Verify `gremlins.min.js` loads without CSP errors
   - Verify `gremlins` object initializes in content script
   - Check browser console for errors

2. **Verify attack execution flow**
   - Background → Content script message passing
   - Horde creation with default config
   - Attack timeout handling

### Phase 3: Configuration Integration (SPEC-GM-03)
**Priority:** High

1. **Verify configuration UI**
   - Options page loads gremlins configuration
   - Species/mogwai/strategy checkboxes work
   - Bookmarklet generation reflects selections

2. **Verify config propagation**
   - Selected options passed to `gremlins-attack-handler.start()`
   - Content script receives and uses config
   - Validation rejects invalid configurations

### Phase 4: Cross-Browser Testing (SPEC-GM-04, SPEC-GM-05)
**Priority:** High

1. **Chrome Testing**
   - Load extension in Chrome (MV3)
   - Verify all SPEC-GM-01 through SPEC-GM-03 criteria
   - Check for MV3-specific issues (service worker, CSP)

2. **Firefox Testing**
   - Load extension in Firefox (MV3)
   - Verify all SPEC-GM-01 through SPEC-GM-03 criteria
   - Check Firefox-specific APIs (browser.menus vs chrome.contextMenus)

### Phase 5: Test Coverage & Documentation
**Priority:** Medium

1. **Add unit tests**
   - Test `gremlins-attack-handler.mjs` validation logic
   - Test `firefox-menu-builder.mjs` separator with contexts
   - Test context menu integration

2. **Update SPEC.md with evidence**
   - Record manual test results
   - Update checkboxes for completed criteria
   - Document any gaps or deviations

---

## 5. Implementation Tasks

### Task GM-01: Verify Gremlins Context Menu Item (SPEC-GM-01)
| Field | Value |
|-------|-------|
| **Task ID** | GM-01 |
| **Objective** | Ensure "Gremlins attack" menu item appears in context menu across all contexts |
| **Activities** | 1. Inspect `context-menu.mjs` to verify gremlinsAttack handler is in standardConfig<br>2. Check `config.json` for gremlins menu entry<br>3. Build and load extension in Chrome<br>4. Right-click page background, selection, link, editable field<br>5. Verify "Gremlins attack" item visible in all contexts<br>6. Repeat in Firefox |
| **Files** | `src/lib/context-menu.mjs`, `template/config.json`, `src/lib/chrome-menu-builder.mjs`, `src/lib/firefox-menu-builder.mjs` |
| **Dependencies** | None (foundation task) |
| **Acceptance Criteria** | Menu item visible in all 4 contexts in both browsers |
| **Testing** | Manual browser testing; `npm test` for unit tests |
| **Risk** | Low - menu structure already implemented |
| **Effort** | Small |
| **Owner** | Developer |
| **Due Date** | 2026-12-01 |
| **Status** | 🔄 Not Started |

### Task GM-02: Fix Firefox Menu Builder Separator Contexts
| Field | Value |
|-------|-------|
| **Task ID** | GM-02 |
| **Objective** | Make Firefox separator accept `contexts` parameter for consistency |
| **Activities** | 1. Update `firefox-menu-builder.mjs` separator function to accept `options` parameter<br>2. Extract `contexts` from options or use default<br>3. Update call sites if needed<br>4. Run unit tests to verify no regression |
| **Files** | `src/lib/firefox-menu-builder.mjs` |
| **Dependencies** | GM-01 (should be done first to verify issue) |
| **Acceptance Criteria** | Separator respects passed contexts; unit tests pass |
| **Testing** | Unit tests (`npm test`); manual verification |
| **Risk** | Low - simple parameter addition |
| **Effort** | Small |
| **Owner** | Developer |
| **Due Date** | 2026-12-02 |
| **Status** | 🔄 Not Started |

### Task GM-03: Verify Script Injection & Gremlins Initialization (SPEC-GM-02)
| Field | Value |
|-------|-------|
| **Task ID** | GM-03 |
| **Objective** | Verify gremlins.min.js injects and initializes without CSP errors |
| **Activities** | 1. Load extension in Chrome<br>2. Open DevTools console<br>3. Click "Gremlins attack" menu item<br>4. Verify no CSP errors in console<br>5. Verify `gremlins` object exists on `window`<br>6. Verify horde is created and unleashed<br>7. Repeat in Firefox |
| **Files** | `template/content-scripts/gremlins-handler.mjs`, `template/gremlins.min.js`, `template/manifest.json` |
| **Dependencies** | GM-01 (menu must appear first) |
| **Acceptance Criteria** | No CSP errors; gremlins object initializes; horde unleashes |
| **Testing** | Manual browser testing; console inspection |
| **Risk** | Medium - CSP issues possible with MV3 |
| **Effort** | Medium |
| **Owner** | Developer |
| **Due Date** | 2026-12-04 |
| **Status** | 🔄 Not Started |

### Task GM-04: Verify Species/Mogwai Configuration (SPEC-GM-03)
| Field | Value |
|-------|-------|
| **Task ID** | GM-04 |
| **Objective** | Verify configuration UI selections propagate to attack execution |
| **Activities** | 1. Open options page (`chrome://extensions` → Details → Extension options)<br>2. Navigate to Gremlins configuration section<br>3. Select/deselect species (clicker, toucher, formFiller, scroller, typer)<br>4. Select/deselect mogwais (alert, fps, gizmo)<br>5. Select strategy (distribution, allTogether, bySpecies)<br>6. Click "Gremlins attack" menu item<br>7. Verify attack uses selected configuration<br>8. Test validation: empty species should fail<br>9. Repeat in Firefox |
| **Files** | `template/options-gremlins-bookmarklet-handler.mjs`, `src/lib/gremlins-attack-handler.mjs`, `template/content-scripts/gremlins-handler.mjs` |
| **Dependencies** | GM-03 (script injection must work) |
| **Acceptance Criteria** | Selected species/mogwais/strategy used in attack; validation works |
| **Testing** | Manual browser testing; unit tests for validation logic |
| **Risk** | Medium - config propagation through multiple layers |
| **Effort** | Medium |
| **Owner** | Developer |
| **Due Date** | 2026-12-06 |
| **Status** | 🔄 Not Started |

### Task GM-05: Chrome Cross-Browser Verification (SPEC-GM-04)
| Field | Value |
|-------|-------|
| **Task ID** | GM-05 |
| **Objective** | Full verification of gremlins attack in Chrome MV3 |
| **Activities** | 1. Build production extension (`npm run build:prod`)<br>2. Load unpacked extension in Chrome<br>3. Execute full test cycle: menu visibility → click → injection → attack → stop<br>4. Test with various page types (blank, form-heavy, SPA)<br>5. Verify service worker lifecycle (background script)<br>6. Check for memory leaks or orphaned hordes<br>7. Document results in SPEC.md |
| **Files** | All gremlins-related files |
| **Dependencies** | GM-01 through GM-04 |
| **Acceptance Criteria** | All SPEC-GM-* criteria met in Chrome; no errors |
| **Testing** | Manual browser testing; `npm test` |
| **Risk** | Low - Chrome is primary development target |
| **Effort** | Medium |
| **Owner** | Developer |
| **Due Date** | 2026-12-08 |
| **Status** | 🔄 Not Started |

### Task GM-06: Firefox Cross-Browser Verification (SPEC-GM-05)
| Field | Value |
|-------|-------|
| **Task ID** | GM-06 |
| **Objective** | Full verification of gremlins attack in Firefox MV3 |
| **Activities** | 1. Build production extension (`npm run build:prod`)<br>2. Load temporary extension in Firefox (`about:debugging`)<br>3. Execute full test cycle: menu visibility → click → injection → attack → stop<br>4. Test with various page types<br>5. Verify browser.menus API compatibility<br>6. Check for Firefox-specific issues (CSP, permissions)<br>7. Document results in SPEC.md |
| **Files** | All gremlins-related files; `src/lib/firefox-browser-interface.mjs`, `src/lib/firefox-menu-builder.mjs` |
| **Dependencies** | GM-01 through GM-04; GM-02 (Firefox separator fix) |
| **Acceptance Criteria** | All SPEC-GM-* criteria met in Firefox; no errors |
| **Testing** | Manual browser testing; `npm test` |
| **Risk** | Medium - Firefox MV3 differences |
| **Effort** | Medium |
| **Owner** | Developer |
| **Due Date** | 2026-12-10 |
| **Status** | 🔄 Not Started |

### Task GM-07: Add Unit Tests for Gremlins Components
| Field | Value |
|-------|-------|
| **Task ID** | GM-07 |
| **Objective** | Increase automated test coverage for gremlins functionality |
| **Activities** | 1. Create `test/gremlins-attack-handler-spec.mjs` for validation logic<br>2. Create `test/firefox-menu-builder-spec.mjs` for Firefox builder<br>3. Add tests for context menu integration<br>4. Run `npm test` to verify all pass<br>5. Ensure no `test.only` or `test.skip` left behind |
| **Files** | New test files in `test/` |
| **Dependencies** | GM-01 through GM-06 (implementation complete) |
| **Acceptance Criteria** | Unit tests cover validation, menu builders, config handling; all pass |
| **Testing** | `npm test` (includes lint + unit + testem) |
| **Risk** | Low - additive tests only |
| **Effort** | Medium |
| **Owner** | Developer |
| **Due Date** | 2026-12-12 |
| **Status** | 🔄 Not Started |

### Task GM-08: Update SPEC.md with Evidence and Final Status
| Field | Value |
|-------|-------|
| **Task ID** | GM-08 |
| **Objective** | Record all verification results and update acceptance criteria checkboxes |
| **Activities** | 1. Update SPEC.md checkboxes for SPEC-GM-01 through SPEC-GM-05<br>2. Add evidence notes (manual test results, dates, browser versions)<br>3. Document any known gaps or deviations<br>4. Update "Next target" and "Known gaps" sections<br>5. Verify Definition of Done criteria met |
| **Files** | `SPEC.md` |
| **Dependencies** | GM-01 through GM-07 |
| **Acceptance Criteria** | All checkboxes updated with evidence; gaps documented |
| **Testing** | Review SPEC.md completeness |
| **Risk** | Low - documentation only |
| **Effort** | Small |
| **Owner** | Developer |
| **Due Date** | 2026-12-13 |
| **Status** | 🔄 Not Started |

---

## 6. Testing and Acceptance Criteria

### Unit Tests (Automated)
| Test File | Coverage | Command |
|-----------|----------|---------|
| `test/chrome-menu-builder-spec.js` | ChromeMenuBuilder | `npm test` |
| `test/gremlins-attack-handler-spec.mjs` (new) | Validation, config, execution | `npm test` |
| `test/firefox-menu-builder-spec.mjs` (new) | FirefoxMenuBuilder | `npm test` |
| `test/context-menu-integration-spec.mjs` (new) | Handler registration, menu building | `npm test` |

### Integration Tests (Manual Browser)
| Criterion | Chrome | Firefox | Evidence Required |
|-----------|--------|---------|-------------------|
| SPEC-GM-01: Menu visibility | ✅ | ✅ | Screenshots/console logs |
| SPEC-GM-02: Script injection | ✅ | ✅ | Console: no CSP errors, gremlins object |
| SPEC-GM-03: Config propagation | ✅ | ✅ | Console: config used in attack |
| SPEC-GM-04: Chrome support | ✅ | N/A | Full cycle works |
| SPEC-GM-05: Firefox support | N/A | ✅ | Full cycle works |

### Regression Tests
- Run full `npm test` suite before and after changes
- Verify existing context menu items still work (inject value, paste, copy)
- Verify options page still loads and saves configuration

---

## 7. Dependencies, Risks and Parallelisation

### Task Dependencies
```
GM-01 (Foundation)
  ├─→ GM-02 (Firefox separator fix) - can start after GM-01 verification
  ├─→ GM-03 (Script injection) - requires GM-01
  │    └─→ GM-04 (Config propagation) - requires GM-03
  │         ├─→ GM-05 (Chrome verification) - requires GM-04
  │         └─→ GM-06 (Firefox verification) - requires GM-04 + GM-02
  └─→ GM-07 (Unit tests) - can start after GM-04, parallel with GM-05/GM-06
       └─→ GM-08 (SPEC.md update) - requires all
```

### Parallelisation Opportunities
| Tasks | Can Run Parallel? | Reason |
|-------|-------------------|--------|
| GM-02 + GM-03 | Yes | Independent (Firefox fix vs Chrome injection test) |
| GM-05 + GM-06 | Yes | Different browsers, same test cycle |
| GM-07 + GM-05/GM-06 | Yes | Unit tests independent of manual browser tests |

### Shared File Conflicts
| File | Tasks | Conflict Risk |
|------|-------|---------------|
| `src/lib/firefox-menu-builder.mjs` | GM-02 | Low - single task |
| `src/lib/context-menu.mjs` | GM-01, GM-03 | Low - read-only for GM-01 |
| `SPEC.md` | GM-08 | Low - final task only |

### Key Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| CSP errors in MV3 | High (blocks GM-03) | Verify `manifest.json` CSP allows gremlins.min.js; use local file |
| Firefox API differences | Medium (blocks GM-06) | Test early; use browserInterface abstraction |
| Config not propagating | Medium (blocks GM-04) | Add console logging at each layer; verify message passing |
| Service worker lifecycle | Low | Test extension reload/unload scenarios |

---

## 8. Readiness Checklist

### Before Implementation Starts
- [ ] Scope and required decisions agreed
- [ ] Dependencies understood (see Section 7)
- [ ] Acceptance criteria defined (SPEC.md SPEC-GM-*)
- [ ] Plan ready for Code Mode

### Before Each Task
- [ ] Baseline tests run (`npm test`)
- [ ] Relevant files inspected
- [ ] Test cases identified for the criterion

### Before Marking Task Complete
- [ ] Acceptance criteria met with evidence
- [ ] Appropriate tests added/updated
- [ ] All relevant tests pass
- [ ] Existing behaviour preserved
- [ ] SPEC.md updated with evidence

### Before Final Delivery
- [ ] All SPEC-GM-* checkboxes updated
- [ ] Manual verification complete in both browsers
- [ ] Unit test coverage adequate
- [ ] No `test.only`/`test.skip` remaining
- [ ] Lint passes (`npm run lint`)
- [ ] Build succeeds (`npm run build:prod`)

---

## 9. Status Summary

| Task | SPEC Criterion | Status | Owner | Due Date |
|------|----------------|--------|-------|----------|
| GM-01 | SPEC-GM-01 | 🔄 Not Started | Developer | 2026-12-01 |
| GM-02 | (Support) | 🔄 Not Started | Developer | 2026-12-02 |
| GM-03 | SPEC-GM-02 | 🔄 Not Started | Developer | 2026-12-04 |
| GM-04 | SPEC-GM-03 | 🔄 Not Started | Developer | 2026-12-06 |
| GM-05 | SPEC-GM-04 | 🔄 Not Started | Developer | 2026-12-08 |
| GM-06 | SPEC-GM-05 | 🔄 Not Started | Developer | 2026-12-10 |
| GM-07 | (Quality) | 🔄 Not Started | Developer | 2026-12-12 |
| GM-08 | (Documentation) | 🔄 Not Started | Developer | 2026-12-13 |

**Legend:** 🔄 Not Started | 🟡 In Progress | ✅ Complete | ❌ Blocked

---

## 10. Next Steps

1. **Immediate**: Start Task GM-01 - Verify Gremlins Context Menu Item
2. **Prerequisite**: Run `npm test` to establish baseline
3. **First Verification**: Build extension (`npm run build:dev`) and load in Chrome

---

*Plan saved to: `.kilo/plans/1795811430767-gremlins-attack-reactivation-plan.md`*