# People import: the "Finish flow with errors" Submit button is hidden from assistive technology

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-CSV-X07 (`tests/twenty/import/csv-edge.spec.ts`) · **Observation:** [twenty-known-issues.md](../observations/twenty-known-issues.md) (TW-CSV-X07)

## Summary

In the People import, the confirm that appears for "Finish flow with errors" has a Submit button that is focusable but sits under an `aria-hidden="true"` ancestor. So it is absent from the accessibility tree.

## Steps to reproduce

1. Open People, then Import data.
2. Import a file with errors, then choose the flow that finishes with errors.
3. Query the role tree for a button named "Submit", and check the ancestors of the Submit element for `aria-hidden`.

## Expected

Submit is exposed as a button (WCAG 2.2 SC 4.1.2 Name, Role, Value).

## Observed

- `getByRole("button", { name: "Submit" })` finds 0 elements.
- `getByText("Submit")` finds 1 element, and its ancestor has `aria-hidden`.
- axe `aria-hidden-focus` reports no violation on this confirm. The observation does not claim the cause.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness. Fork commit `7cbdfec6f346b43715bc2056932f4fad5886f733`.
- P1 harness pin `v0.3.0`. The observation probe used harness `v0.2.11`.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-CSV-X07`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: identical in three full runs.

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `import dialog submit aria-hidden`: 0 results.
- `aria-hidden`: 3 results, none on this defect (#31670, #21000, #5229).

Not re-run on upstream HEAD.
