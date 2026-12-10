# Sign-in code step: the code textbox has no accessible name

**Target:** twentyhq/twenty · **Layout:** plain · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-TW-2FA-X05 (`tests/twenty/auth/2fa.spec.ts`) · **Observation:** [twenty-known-issues.md](../observations/twenty-known-issues.md) (TW-2FA-X05)

## Summary

On the sign-in step that asks for a code, the code textbox has an empty accessible name. No textbox matches the name pattern `/code/i`. axe's `label` rule reports the input.

## Steps to reproduce

1. Sign in with an account that has the authenticator-app step enabled, up to the code step.
2. Query the role tree for a textbox whose name matches `/code/i`.
3. Run an axe scan on the page.

## Expected

The code textbox has a non-empty accessible name (WCAG 2.2 SC 4.1.2 Name, Role, Value).

## Observed

- The textbox's accessible name is empty (`accessibleName: ""`, `namedCount: 0`).
- 0 textboxes match `/code/i`.
- axe reports `label` on the `input` element.

## Environment

- Image `twentycrm/twenty:v2.44.0`, self-hosted through the P1 harness. Fork commit `7cbdfec6f346b43715bc2056932f4fad5886f733`.
- P1 harness pin `v0.3.0`. The observation probe used harness `v0.2.11`.
- Browser: Chromium through Playwright (version not recorded).

## Evidence

- Pinned in P1 as an expected failure (`P1-TW-2FA-X05`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: probe 2026-10-17 (axe `label` rule and the role query).

## Upstream check

Not checked.

## Duplicate check (2026-12-10)

- `two-factor code input accessible name`: 0 results.

Not re-run on upstream HEAD.
