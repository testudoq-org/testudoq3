# SPEC.md

A lightweight, tool-independent specification for developing software
through acceptance criteria. Use this file as the shared source of truth
for both Kilo Code and GitHub Copilot in Visual Studio Code.

## 1. Purpose

Describe what the application or change must do, how success will be
checked, and what is deliberately excluded.

Keep this specification practical. It should guide implementation and
testing without trying to describe every design or technical detail in
advance.

## 2. Scope

### In scope

- Gremlins attack functionality reactivation: context menu integration, script injection, species/mogwai configuration, cross-browser (Chrome + Firefox).
- Parts affected: `src/lib/gremlins-attack-handler.js`, `template/options-gremlins-handler.js`, `src/lib/context-menu.js`, manifest web_accessible_resources.
- Compatibility: MV3, Chrome + Firefox.

### Out of scope

- Source/build changes beyond gremlins reactivation.
- New dependencies.
- Performance monitoring, attack statistics (future improvements).

## 3. Acceptance criteria

### SPEC-GM-01 — Gremlins context-menu item appears

- [ ] **Given** the extension is loaded, **when** right-clicking a page, **then** a "Gremlins attack" menu item is visible.
- **Evidence:** manual check in Chrome/Firefox; `npm test`.

### SPEC-GM-02 — Script injection

- [ ] **Given** the menu item is clicked, **when** the handler runs, **then** gremlins.min.js is injected and `gremlins` object initializes.
- **Evidence:** browser console; no CSP errors.

### SPEC-GM-03 — Species/mogwai config

- [ ] **Given** configuration UI, **when** species and mogwais are selected, **then** the attack uses those settings.
- **Evidence:** manual check; unit tests if present.

### SPEC-GM-04 — Chrome support

- [ ] **Given** Chrome, **when** running the attack, **then** it executes without errors.
- **Evidence:** manual chrome://extensions check.

### SPEC-GM-05 — Firefox support

- [ ] **Given** Firefox, **when** running the attack, **then** it executes without errors.
- **Evidence:** manual about:debugging check.

## 4. Constraints and assumptions

- **Existing behaviour to preserve:** context menu other items, value injection, clipboard.
- **Technical constraints:** MV3, Chrome/Firefox, gremlins.js via unpkg/local.
- **Data and dependencies:** gremlins.js, browser APIs.
- **Assumptions:** handler implementation complete; pending testing cycle.

## 5. Known gaps and risks

- Full testing cycle pending (menu visibility, click handling, script injection, species config, cross-browser).
- No automated browser tests; manual verification required.

## 6. Delivery order

**Next target:** SPEC-GM-01 — Gremlins context-menu item appears.

**Reason:** Foundation for all other criteria.

## 7. Definition of done

A change is complete when:
- [ ] Relevant acceptance criteria are met, or any unmet criteria are clearly recorded.
- [ ] Appropriate automated tests have been added or updated.
- [ ] Relevant tests and checks have been run, with results recorded.
- [ ] Existing behaviour and constraints have been considered.
- [ ] Known gaps or deviations are documented.
- [ ] The specification reflects the delivered state.

Do not claim a criterion is complete without evidence. If a check cannot be automated, record the manual check and its result.

## 8. Working approach for AI coding tools

Use this same workflow with Kilo Code and GitHub Copilot in Visual Studio Code. The tools may differ, but the specification and acceptance criteria remain the shared source of truth.

1.  **Read first:** Inspect `SPEC.md` and the relevant existing code, tests, and project instructions.
2.  **Clarify:** Identify ambiguity, missing information, conflicts, or assumptions that could affect the result. Ask before proceeding when necessary.
3.  **Plan:** Propose the smallest sensible implementation for the selected acceptance criterion. Do not code during a planning-only task.
4.  **Specify tests:** Translate the selected criterion into test cases. Use the project's existing test framework and conventions.
5.  **Implement:** Make the smallest change that satisfies the criterion. Avoid unrelated refactoring or scope expansion.
6.  **Verify:** Run the relevant tests and checks. Report what ran, what passed, what failed, and what was not run.
7.  **Update:** Update the checkboxes, evidence, known gaps, and next target in `SPEC.md`. Do not mark work complete based only on code having been written.
8.  **Review:** Summarise the changes and any decisions or outstanding issues for the developer.

### Rules for both tools

- Treat `SPEC.md` as the acceptance source of truth, alongside any existing repository-level instructions.
- Do not silently change requirements or weaken acceptance criteria to make implementation pass.
- Do not assume a feature, test, command, API, or file exists. Inspect the repository first.
- Follow established project conventions unless the specification explicitly requires a change.
- Keep changes focused on the selected criterion.
- Prefer simple, maintainable solutions over speculative architecture.
- Preserve existing data formats and public interfaces unless a change is explicitly required.
- If implementation reveals that the specification is wrong or incomplete, explain the issue and propose a SPEC change for approval.
- Never report tests or checks as passing unless they were actually run and passed.

## 9. Suggested prompts

Use these prompts in either Kilo Code or GitHub Copilot Chat/Agent mode. Replace the bracketed text as needed.

### Review and plan only

> Read `SPEC.md`, the repository instructions, and the relevant code and tests. Review [SPEC-XX or the requested area]. Identify gaps, assumptions, dependencies, and risks. Propose a small implementation and verification plan. Do not change files or write code.

### Implement one criterion

> Read `SPEC.md` and the relevant repository instructions. Implement only [SPEC-XX]. First identify or add tests for its acceptance criteria, then make the smallest necessary code changes. Run the relevant tests and checks. Update `SPEC.md` with evidence and status. Do not expand scope or claim success for checks that were not run.

### Verify the implementation

> Check the implementation against every acceptance criterion in `SPEC.md`. Run the relevant tests and checks. Report each criterion as met, not met, or not verified, with evidence. Identify any gaps. Do not change code unless asked.

### Review a proposed SPEC change

> Review this proposed change to `SPEC.md`: [describe change]. Explain how it affects scope, existing behaviour, acceptance criteria, tests, and delivery order. Do not edit the specification until the change is agreed.

------------------------------------------------------------------------

Keep `SPEC.md` short and current. It is a working agreement for the developer and the coding tools, not a substitute for inspecting the code or exercising engineering judgement.
