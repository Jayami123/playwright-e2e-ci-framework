# German People list: the "Berufsbezeichnung" column header is truncated at the default width

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue (minor, low severity) · **Status:** draft; not filed
**P1 test:** P1-TW-I18N-001 (`tests/twenty/i18n/german.i18n.spec.ts`) · **Observation:** [twenty-login-a11y.md](../observations/twenty-login-a11y.md) (Phase 3 table)

## Summary

With the German locale, the People column header "Berufsbezeichnung" is truncated with an ellipsis at the default column width.

## Steps to reproduce

1. Set the workspace member's language to German.
2. Open the People list at 1440 px and at 820 px wide.
3. Read the column header's `scrollWidth` and `clientWidth`.

## Expected

The header is fully visible, or it wraps.

## Observed

`scrollWidth` 121 is greater than `clientWidth` 113, at both 1440 px and 820 px.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness (fork commit not recorded in this observation file).
- P1 harness pin `v0.3.0`. The harness version of this observation probe is not recorded in its file.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-I18N-001`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: two full runs on 2026-10-16, tablet and desktop.

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `German column header truncated`: 0 results.
- Related, not the same: closed #27364 (labels of custom and application objects stay English).

Not re-run on upstream HEAD.
