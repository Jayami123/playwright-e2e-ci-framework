# Create Product page: both dialogs are aria-hidden while open, so no dialog is exposed

**Target:** medusajs/medusa · **Template:** `bug_report_v2.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-MED-FW-X06 (`tests/medusa/a11y/admin.a11y.spec.ts`) · **Observation:** [medusa-known-issues.md](../observations/medusa-known-issues.md)

### Package.json file

Not recorded in the P1 observation. The reproduction used the Medusa 2.21.2 admin bundle from fork commit `f677db438f27294fc50e4c7c6612e71ff38eeff5`.

### Node.js version

Not recorded in the P1 observation.

### Database and its version

Not recorded in the P1 observation.

### Operating system name and version

Not recorded in the P1 observation.

### Browser name

Chromium through Playwright (version not recorded).

### What happended?

On the admin Create Product page, both dialogs are `aria-hidden="true"` while open. `getByRole("dialog", { name: "Create Product" })` finds none. The probe counted 2 aria-hidden dialogs and 0 visible dialogs. The Title field is attached and works when hidden elements are included.

### Expected behavior

One dialog is exposed to assistive technology with an accessible name (WCAG 4.1.2 Name, Role, Value, as cited by the observation).

### Actual behavior

No dialog is exposed. The unnamed option picker and the unassociated values label behind it are not reachable by assistive technology.

### Steps to reproduce

1. Sign in to the admin.
2. Open Products, then Create Product.
3. Check the `aria-hidden` attribute on both dialogs and query the role tree for a dialog named "Create Product".

### Evidence

- Pinned in P1 as an expected failure (`P1-MED-FW-X06`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: probe 2026-10-17, "2 of 2 runs" ([medusa-known-issues.md](../observations/medusa-known-issues.md)).

### Upstream check

Not checked (no source path located on `develop`).

### Duplicate check (2026-12-10)

- `create product dialog aria-hidden`: 0 results.
- `dialog accessibility aria-hidden`: 0 results.
- Related: none found.

Not re-run on upstream HEAD.
