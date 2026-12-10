# People table: no columnheader roles are exposed (WCAG 1.3.1)

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-VIS-X05 (`tests/twenty/a11y/table.a11y.spec.ts`) · **Observation:** [twenty-login-a11y.md](../observations/twenty-login-a11y.md) (Phase 3 table)

## Summary

The People table exposes no `columnheader` roles, so assistive technology cannot announce the column names for the cells.

## Steps to reproduce

1. Open the People list.
2. Query the accessibility tree for `columnheader` roles.

## Expected

Column headers exposed with the `columnheader` role (WCAG 1.3.1 Info and Relationships).

## Observed

No `columnheader` roles are exposed.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness (fork commit not recorded in this observation file).
- P1 harness pin `v0.3.0`. The harness version of this observation probe is not recorded in its file.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-VIS-X05`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: re-reproduced in two separate runs (PR #35).

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `table columnheader role accessibility`: 0 results.
- `accessibility`: 35 results, none on this defect.

Not re-run on upstream HEAD.
