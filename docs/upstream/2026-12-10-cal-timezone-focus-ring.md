# Timezone select: no visible focus indicator when focused by keyboard

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-A11Y-002 (`tests/cal/a11y/keyboard.a11y.spec.ts`) · **Observation:** [cal-visual-a11y.md](../observations/cal-visual-a11y.md)

### Issue Summary

With keyboard focus on the combobox input inside the booker's timezone select, the combobox and its four wrapper elements show no focus indicator: no outline, no visible box-shadow and no border-colour change. The other five controls tested show one.

### Steps to Reproduce

1. Open the booker on a desktop viewport.
2. Tab to the timezone combobox input.
3. Look at the control, and read its computed `outline`, `box-shadow` and `border-color`.

### Actual Results

The combobox and its four wrappers have no outline, no box-shadow (the ring layer is 0 px) and no border-colour change.

### Expected Results

A visible focus indicator around the control (WCAG 2.4.7 Focus Visible).

### Environment

- Local host `127.0.0.1:3000`. Cal version and build not recorded.
- Browser: Chromium through Playwright (version not recorded).

### Evidence

- Pinned in P1 as an expected failure (`P1-CAL-A11Y-002`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- The test asserts computed styles. A pixel-frame check flaked once (CI run 38909004523), so the computed-style check is the oracle.
- Observation: [cal-visual-a11y.md](../observations/cal-visual-a11y.md) (CAL-A11Y-002).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `timezone select focus ring not visible`: 0 results.

Not re-run on upstream HEAD.
