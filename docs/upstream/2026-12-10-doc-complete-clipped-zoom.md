# Signing page at 200% zoom: the Complete button is clipped past the right edge

**Target:** documenso/documenso · **Template:** `bug-report.yml` · **Channel:** public issue, or a comment on #3394 (owner decides) · **Status:** draft; not filed
**P1 test:** P1-DOC-VIS-X04 (`tests/documenso/a11y/signing.a11y.spec.ts`) · **Observation:** [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md)

### Issue Description

At 200% zoom, the Complete button on the signing page is clipped past the right edge of the viewport. Only a sliver is visible, and the button cannot be scrolled fully into view.

### Steps to Reproduce

1. Open a signing page in a viewport 197 CSS px wide at device pixel ratio 2 (200% zoom).
2. Measure the Complete button's position and width.

### Expected Behavior

The Complete button is fully reachable inside the viewport (WCAG 1.4.10 Reflow).

### Current Behavior

Complete is 88 px wide at x 176. Its right edge at x 264 is past the 197 px viewport, so only a sliver is visible.

### Operating System

Not recorded in the P1 observation.

### Browser

Chrome channel through Playwright (version not recorded).

### Version

Fork commit `f4105e47` of the Documenso fork used by P1.

### Evidence

- Pinned in P1 as an expected failure (`P1-DOC-VIS-X04`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md) (Phase 3 visual and a11y, probe 2026-10-16). The observation says this was re-reproduced in two runs.

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `zoom 200% complete button`: 0 results.
- `accessibility zoom reflow`: 0 results.
- Related, not the same defect: open #3394 (signing experience not screen-reader accessible).

Not re-run on upstream HEAD.
