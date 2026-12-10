# EU spring-forward Sunday: the booker lists slots from the Saturday before the schedule

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-DST-003 (`tests/cal/tz-i18n/dst.spec.ts`) · **Observation:** [cal-tz-dst-known-issues.md](../observations/cal-tz-dst-known-issues.md)

### Issue Summary

On the EU spring-forward Sunday (`Europe/London`, 2027-03-28), with an isolated Sunday schedule from 00:00 to 17:00 and a viewer in `Australia/Sydney`, the booker lists two slots before the expected oracle: `data-time` `2027-03-27T23:00:00.000Z` and `2027-03-27T23:30:00.000Z`. These are Saturday 23:00 and 23:30 GMT, outside the Sunday schedule.

### Steps to Reproduce

1. Create an event type with an isolated Sunday schedule from 00:00 to 17:00 in `Europe/London`.
2. Open the booker as a viewer in `Australia/Sydney` on 2027-03-28 and list the slots.
3. Compare the listed `data-time` values with the schedule.

### Actual Results

Two slots at `2027-03-27T23:00:00.000Z` and `2027-03-27T23:30:00.000Z` are listed.

### Expected Results

No slot is listed outside the Sunday schedule. A control Sunday (2027-03-21, not a transition day) matches the oracle with no early slots.

### Environment

- Cal version and build not recorded.
- Browser: Chromium through Playwright (version not recorded).

### Evidence

- Pinned in P1 as an expected failure (`P1-CAL-DST-003`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [cal-tz-dst-known-issues.md](../observations/cal-tz-dst-known-issues.md).

### Upstream check

Not checked. The observation does not give a code path.

### Duplicate check (2026-12-10)

- `timezone slots wrong spring forward`: 1 result, #30021 (open): "afternoon availability is offered one hour late on DST transition dates". It is possibly related: it concerns a different symptom (schedules starting at 13:00 or later shifted one hour later, US spring-forward) and the mechanism was not compared at code level.

Not re-run on upstream HEAD.
