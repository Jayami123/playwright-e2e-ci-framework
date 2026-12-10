# Order header actions menu trigger has no accessible name

**Target:** medusajs/medusa · **Template:** `bug_report_v2.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-MED-FW-X07 (`tests/medusa/a11y/admin.a11y.spec.ts`) · **Observation:** [medusa-known-issues.md](../observations/medusa-known-issues.md)

### Package.json file

Not recorded in the P1 observation. Medusa 2.21.2 admin bundle, fork commit `f677db438f27294fc50e4c7c6612e71ff38eeff5`.

### Node.js version

Not recorded in the P1 observation.

### Database and its version

Not recorded in the P1 observation.

### Operating system name and version

Not recorded in the P1 observation.

### Browser name

Chromium through Playwright (version not recorded).

### What happended?

The actions menu trigger in the order header has no `aria-label`, no `aria-labelledby` and no text. The four section menu triggers on the order page are unnamed in the same way. axe `button-name` reports 8 nodes on the order page. The menu itself works by keyboard: Tab reaches the trigger in 6 presses from the top of the page, Enter opens the menu ("Cancel"), and Escape returns focus to the trigger.

### Expected behavior

A non-empty accessible name on each menu trigger (WCAG 4.1.2).

### Actual behavior

No accessible name on the header trigger or the four section triggers.

### Steps to reproduce

1. Sign in to the admin and open an order's detail page.
2. Tab from the top of the page to the actions menu trigger.
3. Read the trigger's accessible name.

### Evidence

- Pinned in P1 as an expected failure (`P1-MED-FW-X07`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: probe 2026-10-17, "2 of 2 runs" ([medusa-known-issues.md](../observations/medusa-known-issues.md)).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `order actions menu button accessible name`: 0 results.
- `admin button-name accessibility`: 2 results, both closed and about different components: #18054 (Drawer and FocusModal close button) and #17815 (dismissable toast close button).

Not re-run on upstream HEAD.
