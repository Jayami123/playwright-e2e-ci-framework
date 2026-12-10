# Booker shows no error when the slots request fails with HTTP 500

**Target:** calcom/cal.diy · **Template:** `bug_report.md` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-CAL-VIS-004 (`tests/cal/visual/slots-error.visual.spec.ts`) · **Observation:** [cal-visual-a11y.md](../observations/cal-visual-a11y.md)

### Issue Summary

When the booker's `slots/getSchedule` request returns HTTP 500, the booker shows a pulsing skeleton, then jumps to February 2030 and shows no slots. No error text, alert or toast appears.

### Steps to Reproduce

1. Open the booker for a public event type (the observation uses `/pro/30min`).
2. Make `slots/getSchedule` respond with HTTP 500. The observation saw the same path for a JSON body, an empty body and an HTML body. The P1 test shows how the 500 is produced.
3. Wait 30 seconds.

### Actual Results

- The skeleton pulses from about 2 s to 16 s.
- The booker jumps automatically to `?month=2030-02` at about 8 s.
- At 30 s, 28 days are disabled and none has slots. There is no `role="alert"`, no toast, and no error or "try again" text.

### Expected Results

A user-facing error that says slots could not be loaded.

### Environment

- Local host `127.0.0.1:3000`. The Cal version and whether it is a development or production build were not recorded.
- Browser: Chromium through Playwright (version not recorded).
- P1 harness pin `v0.3.0`; the observation probe ran on 2026-10-15.

### Evidence

- Pinned in P1 as an expected failure (`P1-CAL-VIS-004`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [cal-visual-a11y.md](../observations/cal-visual-a11y.md) (CAL-VIS-004, probe 2026-10-15).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `slots error 500 no error message shown booker`: 0 results.
- `booker slots error`: 17 results. None is on this defect. #30302 is a RangeError on invalid `?month=` or `?date=` query parameters, a different defect.

Not re-run on upstream HEAD.
