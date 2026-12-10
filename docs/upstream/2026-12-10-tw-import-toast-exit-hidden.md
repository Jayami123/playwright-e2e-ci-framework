# People import: the status toast and the "Exit import flow" button are hidden from assistive technology

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed. The cause is not proven.
**P1 test:** none (observation only; the P1 suite locates both elements by text) · **Observation:** [twenty-known-issues.md](../observations/twenty-known-issues.md) (TW-CSV-F-01)

## Summary

While the "Import data" dialog is open, the notification region is `aria-hidden="true"`. The "Too many records. Up to 10000 allowed" status toast is in the DOM and on screen, but a role query does not find it. The "Exit import flow" confirm that Close opens has an Exit button that is visible, but a role query for a button named "Exit" does not find it.

## Steps to reproduce

1. Open People, then Import data.
2. Upload a file with more than 10,000 records, and read the status toast by role (`status`).
3. Press Close, and query the role tree for a button named "Exit".

## Expected

The status message is announced without moving focus (WCAG 2.2 SC 4.1.3 Status Messages). The visible confirm button is exposed as a button (SC 4.1.2 Name, Role, Value).

## Observed

- The toast's status query timed out after 30 seconds while the toast was in the DOM (trace of the CSV-X04 run, 2026-10-17).
- The Exit button query timed out after 30 seconds in two runs. The text query finds the button.
- The ancestors of the Exit button were not inspected, so the cause is not proven.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness. Fork commit `7cbdfec6f346b43715bc2056932f4fad5886f733`.
- P1 harness pin `v0.3.0`. The observation probe used harness `v0.2.11`.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Observation: trace of CSV-X04 (2026-10-17) and two runs for the Exit button. No P1 test asserts this; the P1 suite uses text locators for both elements as a workaround.

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

Covered by the queries in `2026-12-10-tw-import-submit-hidden` (same dialog layer): `import dialog submit aria-hidden` 0 results; `aria-hidden` 3 results, none on this defect.

Not re-run on upstream HEAD.
