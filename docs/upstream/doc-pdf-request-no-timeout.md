# Signing page: a PDF request that never answers leaves an endless spinner with no error

**Target:** documenso/documenso · **Template:** `bug-report.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-DOC-VIS-X03 (`tests/documenso/visual/pdf-failure.visual.spec.ts`) · **Observation:** [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md)

### Issue Description

When the PDF request for a document never answers, the loading spinner stays on for at least 60 seconds. No error, no toast and no console error appears. The observation attributes this to a request with no timeout; the upstream source was not checked.

### Steps to Reproduce

1. Open a signing page for a document whose PDF request does not get a response.
2. Wait 60 seconds.

### Expected Behavior

An error or timeout message appears, and the spinner stops.

### Current Behavior

The spinner stays on for at least 60 seconds. There is no error, no toast and no console error.

### Operating System

Not recorded in the P1 observation.

### Browser

Chrome channel through Playwright (version not recorded).

### Version

Fork commit `f4105e47` of the Documenso fork used by P1.

### Evidence

- Pinned in P1 as an expected failure (`P1-DOC-VIS-X03`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md) (Phase 3 visual and a11y, probe 2026-10-16). The same test shows that an HTTP 500 or an aborted request does show the error message.

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `PDF loading spinner never ends timeout`: 0 results.
- `document viewer spinner`: 0 results.
- `PDF loading forever`: 2 results, both unrelated: #3287 (open, reject API leaves the envelope pending) and #2060 (closed, Chromium missing in the Docker image).

Not re-run on upstream HEAD.
