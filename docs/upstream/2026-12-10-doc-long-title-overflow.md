# Signing page: a 200-character document title overflows the page at tablet and desktop widths

**Target:** documenso/documenso · **Template:** `bug-report.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 test:** P1-DOC-VIS-X01 (`tests/documenso/visual/long-text.visual.spec.ts`) · **Observation:** [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md)

### Issue Description

On the signing page at 768 px and wider, a document title of 200 characters is not truncated. The title is `whitespace-nowrap`, so the title box is 1433 px wide, the page scrolls sideways, and the primary action is pushed off screen.

### Steps to Reproduce

1. Send a document with a 200-character title to a recipient.
2. Open the recipient's signing page at 820 px and at 1440 px wide.
3. Read the document's scroll width and the position of the primary action.

### Expected Behavior

The title is truncated or wrapped, the page does not scroll sideways, and the primary action stays on screen.

### Current Behavior

- Document `scrollWidth` is 1781 at 820 px and 1891 at 1440 px.
- The primary action is at x 1704 and x 1834.

### Operating System

Not recorded in the P1 observation.

### Browser

Chrome channel through Playwright (version not recorded).

### Version

Fork commit `f4105e47` of the Documenso fork used by P1 (the observation's own reference).

### Evidence

- Pinned in P1 as an expected failure (`P1-DOC-VIS-X01`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run.
- Observation: [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md) (Phase 3 visual and a11y, probe 2026-10-16).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `long title signing page overflow`: 0 results.
- `signing page title`: 15 results, none on this defect (#3654 landscape dialogs; #3605 template default title; #3439 email titles, among others).

Not re-run on upstream HEAD.
