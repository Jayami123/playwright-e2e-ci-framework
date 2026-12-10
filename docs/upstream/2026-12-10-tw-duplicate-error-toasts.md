# People list: a failed query shows the same error toast several times

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-VIS-X02 (`tests/twenty/visual/graphql-error.visual.spec.ts`) · **Observation:** [twenty-login-a11y.md](../observations/twenty-login-a11y.md) (Phase 3 table)

## Summary

When the People list query fails, the query is retried four times, and three identical "An error occurred." toasts are shown. Retries are not de-duplicated.

## Steps to reproduce

1. Open the People list.
2. Make the `FindManyPeople` query fail.
3. Count the error toasts shown.

## Expected

One error toast.

## Observed

Three identical "An error occurred." toasts after four attempts.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness (fork commit not recorded in this observation file).
- P1 harness pin `v0.3.0`. The harness version of this observation probe is not recorded in its file.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-VIS-X02`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: re-reproduced in two separate runs.

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `duplicate error toasts retry`: 0 results.

Not re-run on upstream HEAD.
