# People list: a long company name in a person's chip is cut mid-word, with no ellipsis

**Target:** twentyhq/twenty · **Layout:** plain (no bug template was found in the repository) · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-VIS-002 (`tests/twenty/visual/long-company.visual.spec.ts`) · **Observation:** [twenty-login-a11y.md](../observations/twenty-login-a11y.md) (Phase 3 table)

## Summary

A 150-character company name shown in a person's chip on the People list is clipped to its cell with `text-overflow: clip`. It is cut mid-word, with no ellipsis. The hover tooltip shows the full name, and the company page header ellipsizes the same name.

## Steps to reproduce

1. Create a company with a 150-character name, and a person linked to it.
2. Open the People list and look at the person's company chip.

## Expected

An ellipsis at the end of the visible text, as the company page header shows.

## Observed

The chip is cut mid-word, with `text-overflow: clip` and no ellipsis.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness (fork commit not recorded in this observation file).
- P1 harness pin `v0.3.0`. The harness version of this observation probe is not recorded in its file.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-VIS-002`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: two full runs on 2026-10-16 (CI run 38875447917, mobile and desktop).

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `company chip text overflow clip`: 0 results.

Not re-run on upstream HEAD.
