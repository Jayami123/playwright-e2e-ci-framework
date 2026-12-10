# Booker view-toggle radios have accessible names that start with a literal "$"

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-A11Y-006 (`tests/cal/a11y/names.a11y.spec.ts`) · **Observation:** [cal-visual-a11y.md](../observations/cal-visual-a11y.md)

### Issue Summary

The three view-toggle radios on the booker have accessible names with a literal "$" at the start, for example "$Switch to monthly view". axe does not flag this. The German labels have the same prefix ("$Zur monatlichen Ansicht wechseln").

### Steps to Reproduce

1. Open the booker on a tablet or desktop viewport.
2. Read the accessible names of the three view-toggle radios. Repeat with the German locale.

### Actual Results

The names start with "$". On the mobile viewport, only the 12h and 24h radios are shown, and their names have no "$".

### Expected Results

Accessible names without a literal "$" prefix.

### Environment

- Local host `127.0.0.1:3000`. Cal version and build not recorded.
- Browser: Chromium through Playwright (version not recorded).

### Evidence

- Pinned in P1 as an expected failure on tablet and desktop (`P1-CAL-A11Y-006`); the test's expected-failure marker applies only when the view toggles are present, so a mobile pass is normal. It still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [cal-visual-a11y.md](../observations/cal-visual-a11y.md) (CAL-A11Y-006, probe 2026-10-15; PR #34 verification).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `switch no accessible name dollar sign view toggle`: 0 results.
- Related, not the same: #20703 (closed 2026-02-09) asked for an accessible name on the 12h/24h time format toggle.

Not re-run on upstream HEAD.
