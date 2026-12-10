# Login error "Invalid email or password" is not announced to assistive technology

**Target:** medusajs/medusa · **Template:** `bug_report_v2.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-MED-FW-X08 (`tests/medusa/a11y/admin.a11y.spec.ts`) · **Observation:** [medusa-known-issues.md](../observations/medusa-known-issues.md)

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

After a failed login with non-real credentials, the error "Invalid email or password" is a plain `span`: no `role`, no `aria-live`, no `id`. The message is not announced.

### Expected behavior

The error sits in an element with `role="alert"` or a live region, so assistive technology announces it (WCAG 4.1.3 Status Messages).

### Actual behavior

The error is a plain `span` with no role or live region.

### Steps to reproduce

1. Open the admin login page.
2. Enter an email and password the product rejects.
3. Submit and inspect the error element's `role`, `aria-live` and `id`.

### Evidence

- Pinned in P1 as an expected failure (`P1-MED-FW-X08`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: probe 2026-10-17, "2 of 2 runs" ([medusa-known-issues.md](../observations/medusa-known-issues.md)).

### Upstream check

`packages/admin/dashboard/src/routes/login/login.tsx` on `develop` was fetched. It has no error or alert string, and the component that renders the error was not located. Not conclusive.

### Duplicate check (2026-12-10)

- `login error not announced role alert`: 0 results.
- `admin login invalid credentials accessibility`: 0 results.

Not re-run on upstream HEAD.
