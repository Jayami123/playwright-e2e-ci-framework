# Keyboard booking: focus drops to the page body after a slot is chosen

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-A11Y-001 (`tests/cal/a11y/keyboard.a11y.spec.ts`) · **Observation:** [cal-visual-a11y.md](../observations/cal-visual-a11y.md)

### Issue Summary

On the public booker, choosing a time slot with Enter or Space opens the booking form, but keyboard focus drops to `<body>`. The next Tab reaches the name input. A keyboard-only booking still completes.

### Steps to Reproduce

1. Open the booker for a public event type on a desktop viewport.
2. Tab to a time slot and press Enter (or Space).
3. Read `document.activeElement`, then press Tab.

### Actual Results

- `document.activeElement` is `BODY` after the slot is chosen.
- The next Tab reaches the name input of the booking form.

### Expected Results

Focus moves into the booking form after a slot is chosen (WCAG 2.4.3 Focus Order).

### Environment

- Local host `127.0.0.1:3000`. Cal version and build not recorded.
- Browser: Chromium through Playwright (version not recorded).
- Desktop viewport.

### Evidence

- Pinned in P1 as an expected failure (`P1-CAL-A11Y-001`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [cal-visual-a11y.md](../observations/cal-visual-a11y.md) (CAL-A11Y-001, Phase 3 probe 2026-10-15).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `keyboard focus lost after selecting time slot`: 0 results.
- `focus booking form after selecting slot`: 1 result, #6165 (closed, about duration selection UX; unrelated).
- Related, not the same defect: open #26416 (calendar modal focus management).

Not re-run on upstream HEAD.
