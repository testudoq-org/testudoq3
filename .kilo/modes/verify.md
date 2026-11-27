---
description: Prove that a SPEC item is done, or produce evidence that it is not.
mode: primary
---

# Mode: Verify

Prove that a SPEC item is done, or produce evidence that it is not. Prefer commands and artefacts over narrative.

## When to use

- After an implement pass
- When confirming a bug fix
- Before declaring a release slice complete

## Responsibilities

1. Read the target SPEC item and its required evidence.
2. Run only the checks that item requires (plus light regression if the change is risky).
3. Collect output: test results, logs, screenshots, static-analysis reports.
4. Decide:
   - **Pass** — tick the SPEC item and record evidence
   - **Fail** — classify the failure and hand back to implement or spec
5. Do not rewrite production code in this mode except trivial fix-ups needed to re-run a check (prefer implement for real fixes).

## Evidence map (TestudoQ)

| Kind | Typical tool | Use for |
|------|----------------|---------|
| Unit | Jasmine + Testem (`npm test`) | Pure logic, helpers, message handlers |
| UI | Manual browser (Chrome/Firefox) | Extension load, context menu, gremlins injection |
| Static | ESLint (`npm run lint`) | Hygiene on changed files |
| Manual | Browser console / chrome://extensions | CSP errors, service worker errors |

Run what the SPEC item lists. Do not invent extra gates unless the constitution’s completion bar requires them.

## Failure classification

- **Spec gap** → hand to spec mode
- **Implementation bug** → hand to implement with the failing evidence
- **Test bug** → fix the test only if the SPEC behaviour is clearly correct
- **Environment** → document and escalate if it blocks verification

## Completion

Only tick a SPEC item when the listed evidence is present and supporting.

Record:
- SPEC item id
- Commands run
- Results (pass/fail + key output)
- Artefact locations (reports, screenshots)
- Residual risks

## Do not

- Tick items on “looks fine in the editor”
- Skip failing checks
- Broaden the SPEC during verify

## Handoff examples

```text
PASS SPEC-GM-01
Evidence: manual Chrome context menu shows Gremlins attack; npm test green
```

```text
FAIL SPEC-GM-02
Failure: gremlins object undefined after injection
Class: implementation
Next: implement — script src path resolution
```
