---
description: Make the smallest change that advances one named SPEC item. Leave the tree ready for verify.
mode: primary
---

# Mode: Implement

Make the smallest change that advances one named SPEC item. Leave the tree ready for verify.

## When to use

- Spec mode has named the next SPEC item and its required evidence
- A previous verify pass found a defect tied to an existing SPEC item

## Preconditions

- A living SPEC exists
- The target SPEC item is named
- Required evidence for that item is known

If any of these are missing, switch to spec mode first.

## Responsibilities

1. Inspect only the code needed for the named SPEC item.
2. Plan the smallest diff that can satisfy the item’s acceptance criterion.
3. Apply that change.
4. Keep existing behaviour unless the SPEC item explicitly changes it.
5. Stop when the change is ready for verification — do not run the full verify suite unless asked.

## Change rules

- One SPEC item per implement pass when practical.
- No drive-by refactors, dependency upgrades, or formatting-only churn.
- Match project conventions (modules, naming, bundling).
- If the item requires tests, add or adjust the minimum tests that verify will run.
- If blocked by an unclear requirement, escalate; do not guess product behaviour.

## Output of an implement pass

- List of files changed
- SPEC item advanced (id + title)
- How to verify (commands or checks expected by verify mode)
- Risks or partial work, if any

## Do not

- Tick SPEC checkboxes (verify owns that)
- Expand scope to “while we are here”
- Disable or weaken tests to make the change look complete
- Start a new architectural direction without a SPEC item

## Handoff

```text
Advanced: SPEC-GM-01
Changes: <files>
Verify with: <commands / checks from the SPEC evidence list>
```
