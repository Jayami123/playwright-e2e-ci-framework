# Booker "Overlay my calendar" switch has no accessible name

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 check:** the smoke accessibility scan on the booker (allowlist entry `CAL-A11Y-SMOKE-overlay-switch`, not a `test.fail`) · **Observation:** [cal-visual-a11y.md](../observations/cal-visual-a11y.md)

### Issue Summary

The "Overlay my calendar" switch on the public booker (`data-testid="overlay-calendar-switch"`, `role="switch"`) has no accessible name. axe reports `button-name` at critical severity. The switch is not rendered at mobile width.

### Steps to Reproduce

1. Open the booker on a tablet or desktop viewport. The observation uses `/pro/30min`.
2. Run an axe scan, or read the switch's accessible name.

### Actual Results

axe reports `button-name` (critical) for the switch. The switch has no name.

### Expected Results

A named switch (axe `button-name`).

### Environment

- Local host `127.0.0.1:3000`. Cal version and build not recorded.
- Browser: Chromium through Playwright (version not recorded).

### Evidence

- Recorded by the P1 accessibility scan in each run (allowlist entry `CAL-A11Y-SMOKE-overlay-switch`).
- Observation: [cal-visual-a11y.md](../observations/cal-visual-a11y.md) (CAL-A11Y-SMOKE-overlay-switch, Phase 3 task 1).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `overlay calendar switch accessible name`: 0 results.

Not re-run on upstream HEAD.
