# Documents page: unnamed buttons and links, a hidden upload input without a label, and a nested control

**Target:** documenso/documenso · **Template:** `bug-report.yml` · **Channel:** public issue · **Status:** draft; not filed
**P1 check:** the `/documents` full-WCAG scan (allowlist entries `DOC-VIS-X07-F4` to `DOC-VIS-X07-F10`) · **Observation:** [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md)

### Issue Description

The Documents page has these accessibility violations, recorded by the scan:

- F4 (critical, `button-name`): the row action button has no accessible name.
- F5 (critical, `button-name`): two icon buttons in the mobile header have no accessible name.
- F6 (critical, `button-name`): the period filter combobox has no accessible name.
- F7 (critical, `label`): the hidden file inputs have no label.
- F8 (serious, `link-name`): a header link has no accessible name.
- F9 (serious, `nested-interactive`): the upload button nests interactive content.
- F10 (serious, `link-name`): the header inbox link has no accessible name (tablet and desktop; hidden at mobile width).

### Steps to Reproduce

1. Sign in and open the Documents page.
2. Run an axe scan, and read the accessible names of the listed controls.

### Expected Behavior

Each control has an accessible name, and no interactive element is nested inside another (WCAG 4.1.2 Name, Role, Value).

### Current Behavior

The violations above are reported by axe.

### Operating System

Not recorded in the P1 observation.

### Browser

Chrome channel through Playwright (version not recorded).

### Version

Fork commit `f4105e47` of the Documenso fork used by P1.

### Evidence

- Recorded by the P1 accessibility scan in each run (allowlist entries `DOC-VIS-X07-F4` to `DOC-VIS-X07-F10`).
- Observation: [documenso-signing-known-issues.md](../observations/documenso-signing-known-issues.md) (DOC-VIS-X07 F4 to F10, Phase 3 probe 2026-10-16; F10 found by the build's verification runs).

### Upstream check

Not checked.

### Duplicate check (2026-12-10)

- `accessibility button-name`: 0 results.
- `accessibility`: 6 results. Related umbrella: open #3394 (signing experience not screen-reader accessible). The others are unrelated.

Not re-run on upstream HEAD.
