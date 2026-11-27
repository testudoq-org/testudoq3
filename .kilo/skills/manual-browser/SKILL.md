---
name: manual-browser
description: Manual Chrome/Firefox extension checks for TestudoQ. Use when verify needs browser-level evidence.
---

# Skill: Manual browser

UI and extension smoke checks performed manually in Chrome/Firefox.

## Use when

Verify needs evidence that the extension loads, injects UI, shows context menu, or runs gremlins in a real browser.

## Procedure

1. Build dev pack: `npm run build:dev`.
2. Load unpacked extension in Chrome via chrome://extensions (developer mode) or Firefox via about:debugging.
3. Exercise the SPEC item (e.g., right-click → Gremlins attack).
4. Check browser console for CSP/service-worker errors.
5. Record observations and screenshots.

## Rules

- One smoke path per critical SPEC item is enough until stable.
- Do not assert on third-party page content unrelated to the extension.
- Prefer example.com or local fixtures for positive cases.

## Evidence to return

- Browser and version
- Steps performed
- Pass/fail
- Console errors belonging to the extension
- Screenshot path on failure
