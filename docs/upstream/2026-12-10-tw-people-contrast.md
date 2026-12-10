# People list and person record: low-contrast text in the view bar, sidebar, table header, footer and breadcrumb

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 check:** the People and person-record colour-contrast scan (allowlist entries `TW-VIS-001-F1` to `TW-VIS-001-F6`) · **Observation:** [twenty-login-a11y.md](../observations/twenty-login-a11y.md) (Phase 3 table, TW-VIS-001-F1 to F6)

## Summary

These text elements fall below the WCAG 1.4.3 contrast minimum of 4.5:1 in one or both themes:

- F1: the view row count "· 1,200": 2.09:1 light, 3.12:1 dark.
- F2: the sidebar label "Workspace": 1.99:1 light, 3.06:1 dark.
- F3: column header labels `#999` on `#fff`: 2.84:1 light.
- F4: table footer aggregate labels: 2.84:1 light.
- F5: the record breadcrumb "People /": 2.77:1 light, 4.42:1 dark.
- F6: the record position "(442/1,200)": 2.77:1 light, 4.42:1 dark.

## Steps to reproduce

1. Open the People list, then a person record, in the light and dark themes.
2. Run an axe colour-contrast scan, or measure the listed elements.

## Expected

At least 4.5:1 for normal text (WCAG 1.4.3 Contrast (Minimum)).

## Observed

The values listed above, in the viewports the observation records (tablet and desktop).

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness (fork commit not recorded in this observation file).
- P1 harness pin `v0.3.0`. The harness version of this observation probe is not recorded in its file.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Recorded by the P1 accessibility scan in each run (allowlist entries `TW-VIS-001-F1` to `TW-VIS-001-F6`).
- Observation: Phase 3 probe 2026-10-16 ([twenty-login-a11y.md](../observations/twenty-login-a11y.md)).

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `color contrast accessibility people`: 0 results.

Not re-run on upstream HEAD.
