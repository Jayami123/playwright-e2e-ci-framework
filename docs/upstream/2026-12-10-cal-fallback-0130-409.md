# Fall-back Sunday: the booker lists 1:30am twice, and booking the first one returns 409

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-DST-002 (`tests/cal/tz-i18n/dst.spec.ts`) · **Observation:** [cal-tz-dst-known-issues.md](../observations/cal-tz-dst-known-issues.md)

### Issue Summary

On the US fall-back Sunday, with an isolated Sunday schedule, the booker lists both 1:30am instants (EDT and EST). A booking request for the first 1:30am slot (EDT) returns HTTP 409 `no_available_users_found_error`.

### Steps to Reproduce

1. Create an event type with an isolated Sunday schedule in a US time zone, on the fall-back Sunday.
2. Open the booker in a viewer time zone and list the slots on that day. Both 1:30am slots are listed.
3. Select the first 1:30am slot (EDT) and submit the booking.

### Actual Results

- Both 1:30am instants are listed.
- `POST /api/book/event` for the first 1:30am (EDT) returns HTTP 409 `no_available_users_found_error`.

### Expected Results

The slot the booker picks is bookable, and the booked instant equals the clicked slot (the P1 test asserts both).

### Environment

- Cal version and build not recorded. The observation used the isolated schedule on the probe host.
- Browser: Chromium through Playwright (version not recorded).

### Evidence

- Pinned in P1 as an expected failure (`P1-CAL-DST-002`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [cal-tz-dst-known-issues.md](../observations/cal-tz-dst-known-issues.md).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `1:30am duplicate hour fall back booking 409`: 0 results.
- `DST`: 35 results. None describes this 409. Other DST defects in the same results: #30021, #30418, #30421, #30680, #30682.

Not re-run on upstream HEAD.
