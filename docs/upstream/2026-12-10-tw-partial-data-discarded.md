# People list: a response with both data and errors discards the data and shows no rows

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-VIS-X01 (`tests/twenty/visual/graphql-error.visual.spec.ts`) · **Observation:** [twenty-login-a11y.md](../observations/twenty-login-a11y.md) (Phase 3 table)

## Summary

When the `FindManyPeople` response carries both data and errors, the People list discards the real data. It shows 0 rows and the error toast.

## Steps to reproduce

1. Open the People list with at least one person in the workspace.
2. Make the `FindManyPeople` response `{data: {<real rows>}, errors: [...]}`.
3. Count the rows shown.

## Expected

The rows that came back in `data` are shown, with the error reported separately.

## Observed

0 rows are shown, with the same error toast.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness (fork commit not recorded in this observation file).
- P1 harness pin `v0.3.0`. The harness version of this observation probe is not recorded in its file.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-VIS-X01`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: re-reproduced in two separate runs (PR #35).

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `error graphql data discarded empty state`: 0 results.

Not re-run on upstream HEAD.
