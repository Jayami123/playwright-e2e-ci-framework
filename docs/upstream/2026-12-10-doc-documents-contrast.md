# Documents page: low-contrast text (pending initials, page heading, Ctrl+K hint)

**Target:** documenso/documenso · **Template:** `bug-report.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 check:** the `/documents` contrast scan (allowlist entries `DOC-VIS-004-F1`, `DOC-VIS-004-F2`, `DOC-VIS-004-F3`) · **Observation:** [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md)

### Issue Description

On the Documents page, three text elements fall below the WCAG 1.4.3 contrast minimum:

- Pending-recipient initials `#4764ae` on `#d7e4f3`: 4.39:1 (both themes, all viewports).
- The text "Organize your documents" `#a2acb9` on `#fff`: 2.29:1 (light theme, all viewports).
- The "Ctrl+K" hint `#64748b` on `#f1f5f9`: 4.34:1 (light theme, tablet and desktop).

### Steps to Reproduce

1. Sign in and open the Documents page.
2. Run an axe colour-contrast scan in the light theme, then in the dark theme.

### Expected Behavior

At least 4.5:1 for normal text (WCAG 1.4.3 Contrast (Minimum)).

### Current Behavior

The three elements measure below 4.5:1 as listed.

### Operating System

Not recorded in the P1 observation.

### Browser

Chrome channel through Playwright (version not recorded).

### Version

Fork commit `f4105e47` of the Documenso fork used by P1.

### Evidence

- Recorded by the P1 accessibility scan in each run (allowlist entries `DOC-VIS-004-F1`, `DOC-VIS-004-F2`, `DOC-VIS-004-F3`).
- Observation: [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md) (DOC-VIS-004-F1 to F3, Phase 3 probe 2026-10-16, re-measured in the build run).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `contrast accessibility documents`: 0 results.

Not re-run on upstream HEAD.
