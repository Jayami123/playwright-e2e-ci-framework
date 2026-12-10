# Upstream drafts

These are per-finding drafts for reporting P1 findings upstream. **Nothing here is filed, posted or sent.** The owner files each draft by hand after re-running its duplicate search on the filing day.

- **Recheck date:** 2026-12-10 (Asia/Colombo). Upstream reads on that date were the public search index and raw source files only. The upstream HEAD was not re-run for any draft.
- **CI evidence basis:** the green main run [46241653793](https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793) (head `bab549f`, conclusion success). For the medusa, documenso, cal and twenty self-hosted jobs, the functional suite step and the visual suite (Docker) step both succeeded. Visual, a11y and i18n specs run only in the visual projects, the rest only in the functional projects.
- **Already filed, not repeated here:**
  - calcom/cal.diy #30374, #30375 and #30376;
  - a reproduction comment on documenso/documenso#3187.
- **Handled elsewhere:**
  - Medusa cancel race (P1 MED-F-02, test X04): P6 drafts `2026-10-29-medusa-cancel-race.md` (P6-MED-RACE-008, -013, -014).
  - Medusa cancel versus fulfil (P1 MED-F-01, test X05): P6 draft `2026-10-29-medusa-cancel-vs-fulfil.md` (P6-MED-RACE-009).
  - Twenty silent last write wins (P1 O-LU-01): P6 draft `2026-10-29-twenty-lost-update-variant-b.md` (P6-TW-LOAD-004, variant B).

## Index

| Finding id                             | Product   | Channel                                             | Draft file                            | Dup-check result                                                                     | Status                                                                    |
| -------------------------------------- | --------- | --------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| MED-F-03 (P1-MED-FW-X06)               | Medusa    | Public issue, `bug_report_v2.yml`                   | `medusa-create-product-dialog-hidden` | 0 and 0 (2 queries); no related issue                                                | draft; not filed                                                          |
| MED-F-05 (P1-MED-FW-X07)               | Medusa    | Public issue, `bug_report_v2.yml`                   | `medusa-order-menu-trigger-name`      | 0; 2 closed, different components (#18054, #17815)                                   | draft; not filed                                                          |
| MED-F-06 (P1-MED-FW-X08)               | Medusa    | Public issue, `bug_report_v2.yml`                   | `medusa-login-error-not-announced`    | 0 and 0 (2 queries); login.tsx on develop has no error string, component not located | draft; not filed                                                          |
| MED-F-07 (P1-MED-FW-X13)               | Medusa    | Public issue, `bug_report_v2.yml`                   | `medusa-order-reflow-320`             | 0 and 0 (2 queries); owner judgement, see plan section 19 (e)                        | draft; not filed                                                          |
| CAL-VIS-004 (P1-CAL-VIS-004)           | Cal       | Public issue, `bug_report.md`                       | `cal-slots-500-silent`                | 0; 17 for "booker slots error", none on this defect (#30302 different)               | draft; not filed                                                          |
| CAL-A11Y-001 (P1-CAL-A11Y-001)         | Cal       | Public issue, `bug_report.md`                       | `cal-slot-select-focus-lost`          | 0; 1 closed unrelated (#6165); related open #26416                                   | draft; not filed                                                          |
| CAL-A11Y-002 (P1-CAL-A11Y-002)         | Cal       | Public issue, `bug_report.md`                       | `cal-timezone-focus-ring`             | 0                                                                                    | draft; not filed                                                          |
| CAL-A11Y-003 (P1-CAL-A11Y-003)         | Cal       | Public issue, `bug_report.md`                       | `cal-weekday-overlap-200`             | 0; related open #28772 (different defect)                                            | draft; not filed                                                          |
| CAL-A11Y-006 (P1-CAL-A11Y-006)         | Cal       | Public issue, `bug_report.md`                       | `cal-dollar-prefix-names`             | 0; related closed #20703 (not the same)                                              | draft; not filed                                                          |
| CAL-A11Y-SMOKE-overlay-switch          | Cal       | Public issue, `bug_report.md`                       | `cal-overlay-switch-name`             | 0                                                                                    | draft; not filed                                                          |
| P7-OBS-CAL-DST-002 (P1-CAL-DST-002)    | Cal       | Public issue, `bug_report.md`                       | `cal-fallback-0130-409`               | 0; "DST" 35 results, none on this defect                                             | draft; not filed                                                          |
| P7-OBS-CAL-DST-003 (P1-CAL-DST-003)    | Cal       | Public issue, `bug_report.md`                       | `cal-spring-forward-early-slots`      | 1: #30021 open, possibly related (not compared)                                      | draft; not filed; owner decides (plan 19 d)                               |
| P7-OBS-CAL-TZ-003 (P1-CAL-TZ-003)      | Cal       | Public issue, `bug_report.md`                       | `cal-kathmandu-slot-grid`             | 0; 2 for "half hour timezone offset", different                                      | draft; not filed                                                          |
| DOC-VIS-X01 (P1-DOC-VIS-X01)           | Documenso | Public issue, `bug-report.yml`                      | `doc-long-title-overflow`             | 0; 15 for "signing page title", none on this defect                                  | draft; not filed                                                          |
| DOC-VIS-X03 (P1-DOC-VIS-X03)           | Documenso | Public issue, `bug-report.yml`                      | `doc-pdf-request-no-timeout`          | 0 and 0; 2 unrelated                                                                 | draft; not filed                                                          |
| DOC-VIS-X04 (P1-DOC-VIS-X04)           | Documenso | Public issue, `bug-report.yml`, or comment on #3394 | `doc-complete-clipped-zoom`           | 0 and 0; related open #3394                                                          | draft; not filed; owner decides (plan 19 c)                               |
| DOC-VIS-004 F1 to F3                   | Documenso | Public issue, `bug-report.yml`                      | `doc-documents-contrast`              | 0                                                                                    | draft; not filed                                                          |
| DOC-VIS-X07 F4 to F10                  | Documenso | Public issue, `bug-report.yml`                      | `doc-documents-axe-serious`           | 0 and 0; 6 for "accessibility", related #3394                                        | draft; not filed                                                          |
| TW-VIS-002 (P1-TW-VIS-002)             | Twenty    | Public issue, plain layout                          | `tw-chip-clip-no-ellipsis`            | 0                                                                                    | draft; not filed                                                          |
| TW-VIS-004 (P1-TW-VIS-004)             | Twenty    | Public issue, plain layout                          | `tw-error-shows-empty-state`          | 18 for "no records found error people", none on this defect                          | draft; not filed                                                          |
| TW-VIS-X01 (P1-TW-VIS-X01)             | Twenty    | Public issue, plain layout                          | `tw-partial-data-discarded`           | 0                                                                                    | draft; not filed                                                          |
| TW-VIS-X02 (P1-TW-VIS-X02)             | Twenty    | Public issue, plain layout                          | `tw-duplicate-error-toasts`           | 0                                                                                    | draft; not filed                                                          |
| TW-VIS-X05 (P1-TW-VIS-X05)             | Twenty    | Public issue, plain layout                          | `tw-table-no-columnheaders`           | 0; 35 for "accessibility", none on this defect                                       | draft; not filed                                                          |
| TW-I18N-001 (P1-TW-I18N-001)           | Twenty    | Public issue, plain layout                          | `tw-german-header-truncated`          | 0; closed #27364 is different                                                        | draft; not filed                                                          |
| TW-RT-002-F1 (P1-TW-RT-002)            | Twenty    | Public issue, plain layout                          | `tw-created-row-missing-live`         | 0 and 0                                                                              | draft; not filed                                                          |
| TW-CSV-X07 (P1-TW-CSV-X07)             | Twenty    | Public issue, plain layout                          | `tw-import-submit-hidden`             | 0; 3 for "aria-hidden", none on this defect                                          | draft; not filed                                                          |
| TW-CSV-F-01 (observation only)         | Twenty    | Public issue, plain layout                          | `tw-import-toast-exit-hidden`         | See `tw-import-submit-hidden` (same queries)                                         | draft; not filed; cause not proven                                        |
| TW-2FA-X05 (P1-TW-2FA-X05)             | Twenty    | Public issue, plain layout                          | `tw-2fa-code-field-name`              | 0                                                                                    | draft; not filed                                                          |
| TW-VIS-001 F1 to F6                    | Twenty    | Public issue, plain layout                          | `tw-people-contrast`                  | 0                                                                                    | draft; not filed                                                          |
| TW-VIS-X06 F7 to F14                   | Twenty    | Public issue, plain layout, or comment on #23132    | `tw-people-record-axe-serious`        | 35 for "accessibility", 8 for "WCAG"; related open #23132                            | draft; not filed; owner decides (plan 19 c)                               |
| TW-LOGIN-F-01 (known-issue annotation) | Twenty    | none                                                | none                                  | 1: closed #29254 with the same symptom (state reason completed)                      | held: possible duplicate of closed #29254; check the fix before any draft |
| X-02 (observation)                     | Twenty    | none                                                | none                                  | 3: closed #32712 describes the same behaviour (state reason completed)               | held: possible duplicate of closed #32712; check HEAD before any draft    |

Handled elsewhere (not in the index above): see the three P6 drafts listed under "Handled elsewhere" at the top.

## Private findings

These findings are not described, drafted or searched in this repository. IDs and status only.

| Finding ID         | Status                                                   |
| ------------------ | -------------------------------------------------------- |
| P7-OBS-CAL-2FA-002 | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-2FA-001 | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-2FA-002 | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-2FA-003 | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-2FA-004 | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-PK-001  | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-PK-002  | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-FW-008  | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-FW-005  | private-first: owner decides (product's security policy) |
| P7-OBS-DOC-FW-006  | private-first: owner decides (product's security policy) |
| TW-2FA-X01         | private-first: owner decides (product's security policy) |
| TW-2FA-X02         | private-first: owner decides (product's security policy) |
| TW-2FA-X03         | private-first: owner decides (product's security policy) |
| TW-2FA-X04         | private-first: owner decides (product's security policy) |

## Proposed filing order (owner decides)

1. Medusa: four drafts (`medusa-*`).
2. Documenso: five drafts (`doc-*`).
3. Cal: nine drafts (`cal-*`).
4. Twenty: twelve drafts (`tw-*`), after the two held items are checked.

Whether to file at all, and the comment-or-issue choices for Documenso DOC-VIS-X04 and Twenty VIS-X06, are owner decisions.
