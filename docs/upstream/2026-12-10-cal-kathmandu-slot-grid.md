# Asia/Kathmandu (+05:45): first booker slot is 15 minutes off the organiser's 30-minute grid

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-TZ-003 (`tests/cal/tz-i18n/tz.spec.ts`) · **Observation:** [cal-tz-dst-known-issues.md](../observations/cal-tz-dst-known-issues.md)

### Issue Summary

With the viewer in `Asia/Kathmandu` (UTC+05:45) on a 30-minute event type (`pro/30min`), the first slot is 15 minutes off the organiser's 09:00 grid: its offset from the grid is 900000 ms modulo 30 minutes. The same check with `Australia/Adelaide` aligns with the organiser's 09:00.

### Steps to Reproduce

1. Create a 30-minute event type with the organiser's day starting at 09:00.
2. Open the booker as a viewer in `Asia/Kathmandu` and list the first day's slots.
3. Compare the first slot with the organiser's 30-minute grid.

### Actual Results

The first slot is 15 minutes off the organiser's grid.

### Expected Results

Slots on the organiser's 30-minute grid, shifted only by the viewer's offset of whole half hours.

### Environment

- Cal version and build not recorded.
- Browser: Chromium through Playwright (version not recorded).

### Evidence

- Pinned in P1 as an expected failure (`P1-CAL-TZ-003`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [cal-tz-dst-known-issues.md](../observations/cal-tz-dst-known-issues.md).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `Kathmandu 45 minute offset booking slots`: 0 results.
- `half hour timezone offset`: 2 results, neither on this defect: #29853 (open, the timezone dropdown shows +05:30 but +9:00: label formatting) and #30330 (open feature request).

Not re-run on upstream HEAD.
