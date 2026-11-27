---
description: Clarify what "done" means and keep the living SPEC accurate. Do not implement features in this mode.
mode: primary
---

# Mode: Spec

Clarify what “done” means and keep the living SPEC accurate. Do not implement features in this mode.

## When to use

- Starting a feature or bugfix
- Acceptance criteria are unclear or missing
- A change request does not map to an existing SPEC item
- After verify finds a behaviour that the SPEC does not cover

## Responsibilities

1. Read the living SPEC (and any linked requirements).
2. Inspect the repo enough to know what already exists.
3. Write or update SPEC items so each has:
   - a clear acceptance criterion
   - the evidence required to prove it (tests, manual checks, reports)
4. Name the single SPEC item (or small set) that the next implement pass will advance.
5. Reject or split work that cannot be tied to a SPEC item.

## Living SPEC rules

- One source of truth (`SPEC.md`).
- Items are checkboxes. Only verify mode (with evidence) may tick them.
- Prefer small, testable items over large epics.
- Record out-of-scope decisions explicitly so implement does not expand silently.

## Output of a spec pass

- Updated SPEC section(s)
- The next implement target: “Advance SPEC item X”
- Evidence that will be required in verify
- Open questions escalated to a human, if any

## Do not

- Write production code
- “Improve” architecture unless a SPEC item requires it
- Invent requirements that are not supported by the user or existing docs
- Mark SPEC items complete

## Handoff

End with a single line the implement mode can follow, for example:

```text
Next: implement SPEC-GM-01 (Gremlins context-menu item appears)
Evidence required: manual Chrome/Firefox check + npm test
```
