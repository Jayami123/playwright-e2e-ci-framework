# People list: a failed query shows "No Person found" while the header still counts the records

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-VIS-004 (`tests/twenty/visual/graphql-error.visual.spec.ts`) · **Observation:** [twenty-login-a11y.md](../observations/twenty-login-a11y.md) (Phase 3 table)

## Summary

When the `FindManyPeople` response is `{data: null, errors}`, the People list shows the empty state "No Person found / No records matching the filter criteria were found." The view header still reads "All People · 1,201".

## Steps to reproduce

1. Open the People list with a seeded workspace of 1,201 people.
2. Make the `FindManyPeople` response `{data: null, errors: [...]}`.
3. Read the list's empty state and the view header.

## Expected

An error state, not an empty-state message that claims there are no records.

## Observed

The empty state reads "No Person found" while the header still counts 1,201 records.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness (fork commit not recorded in this observation file).
- P1 harness pin `v0.3.0`. The harness version of this observation probe is not recorded in its file.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-VIS-004`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: probe and two full runs on 2026-10-16 (CI desktop).

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `no records found error people`: 18 results. The top five are unrelated (merge mutations, an avatar PATCH that is silently discarded, a Gmail sync defect, a unique-constraint error, and a merge documentation issue).

Not re-run on upstream HEAD.
