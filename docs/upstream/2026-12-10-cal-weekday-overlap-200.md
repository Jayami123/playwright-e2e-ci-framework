# Booker weekday labels overlap their neighbours at 200% zoom

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-A11Y-003 (`tests/cal/a11y/display.a11y.spec.ts`) · **Observation:** [cal-visual-a11y.md](../observations/cal-visual-a11y.md)

### Issue Summary

At 200% zoom the booker's weekday labels are wider than their 9 px cells, so each label overlaps the next one. There is no horizontal page scroll.

### Steps to Reproduce

1. Open the booker in a mobile viewport of 197 by 426 CSS px at device pixel ratio 2 (200% zoom).
2. Measure the page scroll width and the position of the weekday labels.

### Actual Results

- Page `scrollWidth` is 197, so the page does not scroll sideways.
- "Sun" runs from x 20 to 49, while "Mon" starts at 45. All seven labels overlap their neighbours in the same way.

### Expected Results

Each label stays inside its cell (WCAG 1.4.10 Reflow).

### Environment

- Local host `127.0.0.1:3000`. Cal version and build not recorded.
- Browser: Chromium through Playwright (version not recorded).

### Evidence

- Pinned in P1 as an expected failure (`P1-CAL-A11Y-003`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [cal-visual-a11y.md](../observations/cal-visual-a11y.md) (CAL-A11Y-003, probe 2026-10-15).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `weekday labels overlap zoom 200% reflow`: 0 results.
- Related, not the same defect: open #28772 (ARIA labels for weekday headers).

Not re-run on upstream HEAD.
