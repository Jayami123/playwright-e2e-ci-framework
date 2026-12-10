# Order detail: the main region scrolls sideways at 320 CSS px

**Target:** medusajs/medusa · **Template:** `bug_report_v2.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-MED-FW-X13 (`tests/medusa/a11y/admin.a11y.spec.ts`, the test sets a 320 px viewport itself) · **Observation:** [medusa-known-issues.md](../observations/medusa-known-issues.md)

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

At 320 CSS px the document does not scroll sideways, but the `main` element (`overflow-x: auto`) has a scroll width of 434 against a client width of 320. The widest section menu trigger ends at x 434. The same 434 appears at 393 px, where the client width is 393.

### Expected behavior

No horizontal scrolling at 320 CSS px (WCAG 1.4.10 Reflow).

### Actual behavior

The `main` region scrolls horizontally at 320 CSS px.

### Steps to reproduce

1. Open an order detail page in the admin.
2. Set the viewport to 320 CSS px wide.
3. Compare `main` scroll width with its client width.

### Evidence

- Pinned in P1 as an expected failure (`P1-MED-FW-X13`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run. The test runs in the mobile visual project.
- Observation: probe 2026-10-17, "2 of 2 runs" ([medusa-known-issues.md](../observations/medusa-known-issues.md)).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `order details horizontal scroll 320px reflow`: 0 results.
- `admin reflow mobile overflow accessibility`: 0 results.

Not re-run on upstream HEAD.
