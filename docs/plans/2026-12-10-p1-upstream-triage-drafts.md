# P1 lane E: upstream triage drafts

## Context

Lane E triages the P1 portfolio findings (the `docs/observations/*.md` files and the `test.fail` known-bug tests) into upstream issue drafts. This plan is research only. It lists every candidate, decides which ones are public, records the duplicate searches that were run, and plans the draft files. Nothing is filed, posted, commented on or sent. The drafts themselves are written in a later step, on request.

Inputs read in this pass:

- The nine observation files under `docs/observations/` (cal-2fa, cal-tz-dst, cal-visual-a11y, documenso-2fa, documenso-passkey, documenso-signing, medusa, twenty, twenty-login-a11y).
- The 32 `test.fail(` calls under `tests/` and the issue constants in `src/products/medusa/known-issues.ts`, `src/products/twenty/issues.ts`, `src/products/twenty/visual.ts`, `src/products/documenso/visual.ts`, `src/products/cal/visual.ts`, and the inline constants in `tests/cal/*`, `tests/documenso/*` and `tests/twenty/*`.
- The P6 upstream index (`docs/upstream/README.md` and the draft titles in the `k6-load-concurrency-suite` repository) and the P2 index (`docs/upstream/README.md` in `api-webhook-db-test-suite`). Draft titles were read from the public raw files. Only the P2 and P6 entries that could overlap a P1 finding were opened.
- The P7 embargo list: `governance/embargo-ids.json` fetched from the P7 main branch (`Jayami123/qa-governance-exploratory`) on 2026-12-10. Checked against P7 main on 2026-12-10: 15 IDs, the same list as the brief.

Per the private-first rule, security-related P1 findings are listed by ID and status only. They are not described, and they are not drafted.

## 1. Header

- Repository: Jayami123/playwright-e2e-ci-framework (P1).
- Branch: `docs/2026-12-10-p1-upstream-triage-drafts`.
- Base: lane A head `e4a8ad9106d50a2efb545245651fe8fa0b4bc5c1` (branch `fix/2026-12-10-p1-npm-audit-cross-spawn`).
- Main: `bab549fea03bfcd90be098542a7d62f3e2b499e2` (`origin/main`, checked in this pass).
- Harness: `qa-portfolio-harness#v0.3.0` (`package.json` dependency).
- Status: Drafts written on this branch; nothing filed.
- Worktree: `/home/user/wt-e`.
- Plan path: `docs/plans/2026-12-10-p1-upstream-triage-drafts.md`.
- Upstream repositories: `calcom/cal.diy`, `medusajs/medusa`, `twentyhq/twenty`, `documenso/documenso`. Default branches checked by raw fetch: `main` for cal.diy, twenty and documenso; `develop` for medusa.

## 2. Probe findings

### 2.1 Method

- Candidate list: every observation row, every `test.fail` call (32 in total, counted with `grep -rn "test.fail(" tests/`), and each issue constant.
- Upstream duplicate search: the GitHub search API, unauthenticated, one request per query, with `is:issue repo:<owner>/<repo>` added. Each query was sent 7 seconds after the previous one. All 67 queries returned HTTP 200 (one earlier malformed test request returned 422 and is not counted). Repository API calls (`/repos/<owner>/<repo>`) returned 403 in this session, so the search API was the only upstream lookup that worked.
- Upstream source: raw fetches of `main` (`develop` for medusa). Only paths that were named in the observations or found quickly were fetched. Anything else is marked "not checked".
- "Not re-run on upstream HEAD": every upstream result below is from the search index and raw files read on 2026-12-10. No P1 test was re-run against upstream.

### 2.2 Test.fail count by channel

| Channel                       | test.fail calls | Notes                                      |
| ----------------------------- | --------------: | ------------------------------------------ |
| Private-first                 |               6 | Cal 1, Documenso 4, Twenty 1 (IDs in 2.4). |
| Handled elsewhere (P6 drafts) |               2 | Medusa X04 and X05.                        |
| Public, open                  |              24 | Cal 8, Documenso 3, Medusa 4, Twenty 9.    |
| Total                         |              32 |                                            |

### 2.3 Public candidates

Evidence column: test.fail and allowlisted rows use the green-run wording in section 9; observation-only rows keep the observation's own evidence.

| #   | ID (P1 test)                                                                        | Product   | Category                                                               | Evidence and repeats                                                                                                                               | Local-setup quirk                                              | Upstream check (search counts, code path)                                                                                                                                                                                                                                                                  | Decision                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | MED-F-03 (P1-MED-FW-X06)                                                            | Medusa    | a11y 4.1.2                                                             | Probe 2026-10-17, "2 of 2 runs" (`medusa-known-issues.md`, constant)                                                                               | Fork f677db4, Medusa 2.21.2                                    | "create product dialog aria-hidden" 0; "dialog accessibility aria-hidden" 0                                                                                                                                                                                                                                | Draft                                                                                                                                           |
| 2   | MED-F-05 (X07)                                                                      | Medusa    | a11y 4.1.2                                                             | "2 of 2 runs"                                                                                                                                      | none recorded                                                  | "order actions menu button accessible name" 0; "admin button-name accessibility" 2 (#18054 and #17815, both closed, both close-button names in `@medusajs/ui`, a different component)                                                                                                                      | Draft                                                                                                                                           |
| 3   | MED-F-06 (X08)                                                                      | Medusa    | a11y 4.1.3                                                             | "2 of 2 runs"                                                                                                                                      | none recorded                                                  | "login error not announced role alert" 0; "admin login invalid credentials accessibility" 0. Path `packages/admin/dashboard/src/routes/login/login.tsx` on `develop` fetched: it has no error or alert string, and the component that renders the error was not located, so the code path is "not checked" | Draft                                                                                                                                           |
| 4   | MED-F-07 (X13)                                                                      | Medusa    | reflow 1.4.10                                                          | "2 of 2 runs"; the test sets 320 px itself. The observation says the owner should drop X13 if the "item list, not a data table" judgement is wrong | none recorded                                                  | "order details horizontal scroll 320px reflow" 0; "admin reflow mobile overflow accessibility" 0                                                                                                                                                                                                           | Draft, owner judgement flagged                                                                                                                  |
| 5   | CAL-VIS-004 (P1-CAL-VIS-004)                                                        | Cal       | functional (no user-facing error on a slots 500)                       | Probe 2026-10-15 with timed requests (0.7 to 7.8 s); test.fail, green-run wording (section 9)                                                      | Local host 127.0.0.1:3000; dev or production build not checked | "slots error 500 no error message shown booker" 0; "booker slots error" 17 (#30302 is a RangeError on invalid query params, a different defect)                                                                                                                                                            | Draft                                                                                                                                           |
| 6   | CAL-A11Y-001 (P1-CAL-A11Y-001)                                                      | Cal       | a11y 2.4.3                                                             | Phase 3 probe 2026-10-15; test.fail, green-run wording (section 9)                                                                                 | none recorded                                                  | "keyboard focus lost after selecting time slot" 0; "focus booking form after selecting slot" 1 (#6165, unrelated). Related open #26416 (calendar modal focus management), not the same defect                                                                                                              | Draft                                                                                                                                           |
| 7   | CAL-A11Y-002 (P1-CAL-A11Y-002)                                                      | Cal       | a11y 2.4.7                                                             | Probe 2026-10-15. Pixel frame flake after CI run 38909004523; the test asserts computed styles                                                     | Screenshot flake noted; computed-style oracle used             | "timezone select focus ring not visible" 0                                                                                                                                                                                                                                                                 | Draft, with the flake caveat                                                                                                                    |
| 8   | CAL-A11Y-003 (P1-CAL-A11Y-003)                                                      | Cal       | reflow 1.4.10                                                          | Probe 2026-10-15, 197 by 426 viewport at DPR 2; test.fail, green-run wording (section 9)                                                           | none recorded                                                  | "weekday labels overlap zoom 200% reflow" 0. Related open #28772 (ARIA labels on weekday headers), a different defect                                                                                                                                                                                      | Draft                                                                                                                                           |
| 9   | CAL-A11Y-006 (P1-CAL-A11Y-006)                                                      | Cal       | a11y names                                                             | Probe 2026-10-15; PR #34 verification, six expected failures                                                                                       | none recorded                                                  | "switch no accessible name dollar sign view toggle" 0. Related closed #20703 (12h/24h toggle name), not the same                                                                                                                                                                                           | Draft                                                                                                                                           |
| 10  | CAL-A11Y-SMOKE-overlay-switch                                                       | Cal       | a11y 4.1.2 (axe `button-name`, critical)                               | Allowlisted in `AXE_ALLOWLIST`, not a `test.fail`                                                                                                  | none recorded                                                  | "overlay calendar switch accessible name" 0                                                                                                                                                                                                                                                                | Draft                                                                                                                                           |
| 11  | P7-OBS-CAL-DST-002 (P1-CAL-DST-002)                                                 | Cal       | timezone (duplicated hour)                                             | test.fail, green-run wording (section 9)                                                                                                           | Isolated Sunday schedule                                       | "1:30am duplicate hour fall back booking 409" 0; "DST" 35 results, none about the 409. Open #30021, #30421, #30680, #30682 and #30418 are other DST defects                                                                                                                                                | Draft                                                                                                                                           |
| 12  | P7-OBS-CAL-DST-003 (P1-CAL-DST-003)                                                 | Cal       | timezone (early slots on a cross-hemisphere spring-forward)            | test.fail, green-run wording (section 9)                                                                                                           | Isolated schedule, control day passes                          | "timezone slots wrong spring forward" 1: #30021 (open, afternoon availability shifted one hour late on US spring-forward dates). Same family, opposite direction and different symptom. The mechanism was not compared at code level                                                                       | Draft, with a "possibly related: #30021" note. Hold until compared                                                                              |
| 13  | P7-OBS-CAL-TZ-003 (P1-CAL-TZ-003)                                                   | Cal       | timezone (half-hour grid, Kathmandu)                                   | test.fail, green-run wording (section 9)                                                                                                           | none recorded                                                  | "Kathmandu 45 minute offset booking slots" 0; "half hour timezone offset" 2 (#29853, a timezone label format, and #30330, a feature request)                                                                                                                                                               | Draft                                                                                                                                           |
| 14  | DOC-VIS-X01 (P1-DOC-VIS-X01)                                                        | Documenso | visual overflow                                                        | "Re-reproduced, both runs failed the same way" (observation)                                                                                       | Fork f4105e47                                                  | "long title signing page overflow" 0; "signing page title" 15, none on this defect (#3654 is landscape dialogs, #3605 template titles)                                                                                                                                                                     | Draft                                                                                                                                           |
| 15  | DOC-VIS-X03 (P1-DOC-VIS-X03)                                                        | Documenso | functional (no timeout on a PDF request)                               | "Re-reproduced, both runs"                                                                                                                         | Fork f4105e47                                                  | "PDF loading spinner never ends timeout" 0; "document viewer spinner" 0; "PDF loading forever" 2 (#3287 and #2060, unrelated)                                                                                                                                                                              | Draft                                                                                                                                           |
| 16  | DOC-VIS-X04 (P1-DOC-VIS-X04)                                                        | Documenso | reflow 1.4.10                                                          | "Re-reproduced, both runs"                                                                                                                         | 200% zoom at DPR 2                                             | "zoom 200% complete button" 0; "accessibility zoom reflow" 0. Open umbrella #3394 (signing not screen-reader accessible) is related, not the same                                                                                                                                                          | Draft. Owner may prefer a comment on #3394                                                                                                      |
| 17  | DOC-VIS-004 F1 to F3 (P1-DOC-VIS-004)                                               | Documenso | a11y 1.4.3                                                             | Probe and build runs 2026-10-16; allowlisted                                                                                                       | Fork f4105e47                                                  | "contrast accessibility documents" 0                                                                                                                                                                                                                                                                       | Draft                                                                                                                                           |
| 18  | DOC-VIS-X07 F4 to F10 (P1-DOC-VIS-X07)                                              | Documenso | a11y (critical and serious axe rules, including the `/inbox` link F10) | Build verification runs; allowlisted, recorded by test                                                                                             | Tablet and desktop for F10                                     | "accessibility button-name" 0; "accessibility" 6 (#3394 related umbrella, others unrelated)                                                                                                                                                                                                                | Draft                                                                                                                                           |
| 19  | TW-VIS-002 (P1-TW-VIS-002)                                                          | Twenty    | visual (clipped chip, no ellipsis)                                     | Two full runs 2026-10-16 (CI 38875447917, mobile and desktop)                                                                                      | v2.44.0 image via harness v0.2.11                              | "company chip text overflow clip" 0                                                                                                                                                                                                                                                                        | Draft                                                                                                                                           |
| 20  | TW-VIS-004 (P1-TW-VIS-004)                                                          | Twenty    | functional (empty state claims no records)                             | Probe and two runs (CI desktop)                                                                                                                    | v2.44.0 image                                                  | "no records found error people" 18, none on this defect (#24242 is an avatar PATCH, others are merge-related)                                                                                                                                                                                              | Draft                                                                                                                                           |
| 21  | TW-VIS-X01 (P1-TW-VIS-X01)                                                          | Twenty    | functional (partial data discarded)                                    | "Re-reproduced; both runs failed the same way (PR #35)"                                                                                            | v2.44.0 image                                                  | "error graphql data discarded empty state" 0                                                                                                                                                                                                                                                               | Draft                                                                                                                                           |
| 22  | TW-VIS-X02 (P1-TW-VIS-X02)                                                          | Twenty    | functional (duplicate error toasts)                                    | Re-reproduced, two runs                                                                                                                            | v2.44.0 image                                                  | "duplicate error toasts retry" 0                                                                                                                                                                                                                                                                           | Draft                                                                                                                                           |
| 23  | TW-VIS-X05 (P1-TW-VIS-X05)                                                          | Twenty    | a11y 1.3.1                                                             | Re-reproduced, two runs                                                                                                                            | v2.44.0 image                                                  | "table columnheader role accessibility" 0; "accessibility" 35 (none on this defect)                                                                                                                                                                                                                        | Draft                                                                                                                                           |
| 24  | TW-I18N-001 (P1-TW-I18N-001)                                                        | Twenty    | i18n (German header truncated)                                         | Two full runs 2026-10-16, tablet and desktop, 1440 and 820 px                                                                                      | v2.44.0 image                                                  | "German column header truncated" 0. Closed #27364 concerns custom-object labels, a different defect                                                                                                                                                                                                        | Draft (low severity)                                                                                                                            |
| 25  | TW-RT-002-F1 (P1-TW-RT-002)                                                         | Twenty    | functional (live create missing from filtered list)                    | Probe 17 of 17; build runs repeat it                                                                                                               | v2.44.0 image, two users                                       | "created record not shown in filtered list realtime" 0; "realtime list count does not match rows" 0. Source hook not located: "not checked"                                                                                                                                                                | Draft                                                                                                                                           |
| 26  | TW-CSV-X07 (P1-TW-CSV-X07)                                                          | Twenty    | a11y 4.1.2                                                             | Three full runs, identical                                                                                                                         | v2.44.0 image                                                  | "import dialog submit aria-hidden" 0; "aria-hidden" 3 (none on this defect)                                                                                                                                                                                                                                | Draft                                                                                                                                           |
| 27  | TW-CSV-F-01 (no test.fail)                                                          | Twenty    | a11y 4.1.3 and 4.1.2 (toast region and Exit button)                    | Trace of CSV-X04 (2026-10-17) and two runs for the Exit button; no test.fail                                                                       | v2.44.0 image                                                  | Covered by rows 26 and the "aria-hidden" search. Shared cause probable, not proven                                                                                                                                                                                                                         | Draft, marked "cause not proven"                                                                                                                |
| 28  | TW-2FA-X05 (P1-TW-2FA-X05)                                                          | Twenty    | a11y 4.1.2 (name only)                                                 | Probe 2026-10-17; axe `label` rule reports the input                                                                                               | v2.44.0 image                                                  | "two-factor code input accessible name" 0. The observation text names only the missing accessible name, so it is public                                                                                                                                                                                    | Draft                                                                                                                                           |
| 29  | TW-VIS-001 F1 to F6                                                                 | Twenty    | a11y 1.4.3 (contrast)                                                  | Probe 2026-10-16; allowlisted                                                                                                                      | v2.44.0 image                                                  | "color contrast accessibility people" 0                                                                                                                                                                                                                                                                    | Draft                                                                                                                                           |
| 30  | TW-VIS-X06 F7 to F14                                                                | Twenty    | a11y (serious axe rules, nested-interactive, aria attributes)          | Build verification runs; allowlisted and recorded by test                                                                                          | v2.44.0 image                                                  | "accessibility" 35 and "WCAG" 8. Open #23132 (nested-interactive on another element, audit-generated) is related, not the same                                                                                                                                                                             | Draft. Owner may prefer a comment on #23132                                                                                                     |
| 31  | TW-LOGIN-F-01 (known-issue annotation, no test.fail)                                | Twenty    | functional (sign-in loader never replaced)                             | Many runs; rates 1.0% serial, 3.5 to 4.5% with two workers (observation table)                                                                     | Load-sensitive; harness v0.2.11                                | "login loader stuck welcome" 0; "sign in form loader never loads workspace" 1: #29254, closed, state reason completed, created 2026-10-29, closed 2026-11-06. Code path present: `packages/twenty-front/src/pages/auth/SignInUp.tsx` line 152 on `main` still shows the loader condition                   | **Held.** Possible duplicate of #29254 (closed as completed). Check whether the fix is in the release that carries the P1 image before drafting |
| 32  | TW login email and password (observation)                                           | Twenty    | a11y 4.1.2                                                             | Probe 2026-10-13, single probe                                                                                                                     | v2.44.0 image                                                  | "sign in email password label accessibility" 0                                                                                                                                                                                                                                                             | Candidate, not drafted (observation only)                                                                                                       |
| 33  | Twenty sign-in title not a heading (observation)                                    | Twenty    | a11y 1.3.1                                                             | Probe 2026-10-17/18                                                                                                                                | v2.44.0 image                                                  | Broad "accessibility" and "WCAG" searches, none on it                                                                                                                                                                                                                                                      | Candidate, not drafted (observation only, low)                                                                                                  |
| 34  | CSV-X01 upsert overwrites a person (observation)                                    | Twenty    | data integrity                                                         | Observed; no repeat count                                                                                                                          | v2.44.0 image                                                  | "import csv upsert overwrites existing person email" 1: #17384 (closed, a different defect). "import overwrites existing person name" 2: #23024 (closed, partial EMAILS update nulls primaryEmail, a different defect)                                                                                     | Candidate, owner decides. A design question may be intended                                                                                     |
| 35  | X-02 save into a soft-deleted record succeeds (observation)                         | Twenty    | data integrity                                                         | Probe and build (banner live 4 of 4, observation text)                                                                                             | v2.44.0 image                                                  | "soft deleted company update succeeds deleted record" 3: #32712 (closed, state reason completed, closed 2026-12-08), which describes the same behaviour                                                                                                                                                    | **Held.** Likely already reported and closed. Check HEAD before any draft                                                                       |
| 36  | O-03 reconnect backoff up to 120 s (observation)                                    | Twenty    | functional (design)                                                    | Seen 7, 28, 48, 78 s and above 150 s                                                                                                               | Development build uses 1 s                                     | "SSE reconnect backoff delay" 0                                                                                                                                                                                                                                                                            | Candidate, owner decides (may be intentional)                                                                                                   |
| 37  | O-04 missed edits not shown after reconnect (observation, RT-003 not built)         | Twenty    | functional                                                             | Three edits, 240, 150 and 150 s                                                                                                                    | Harness clock and cut limits                                   | "reconnect missed updates not shown record" 0                                                                                                                                                                                                                                                              | Candidate, not drafted (not a test)                                                                                                             |
| 38  | O-RTL-01 custom objects stay English under ar-SA (observation)                      | Twenty    | i18n                                                                   | Probe and build                                                                                                                                    | v2.44.0 image                                                  | "arabic translation custom objects" 1: #27364 (closed 2026-10-15, custom and application object labels in English). Same symptom class                                                                                                                                                                     | Candidate, not drafted. Likely reported and closed                                                                                              |
| 39  | O-LU-01 silent last write wins                                                      | Twenty    | data integrity (no concurrency check)                                  | Probe 20 of 20; build 10 of 10                                                                                                                     | none recorded                                                  | Not searched by this lane                                                                                                                                                                                                                                                                                  | **Handled elsewhere.** P6-TW-LOAD-004 variant B (`2026-10-29-twenty-lost-update-variant-b.md`, feature request). Same mechanism class           |
| 40  | Cal set-as-default switch has no name (ADR 0006, not in observations, no test.fail) | Cal       | a11y 4.1.2                                                             | "Verified 2026-10-09" in the ADR, on a non-default trial schedule                                                                                  | Trial schedule                                                 | "set as default switch accessibility" 0. `packages/ui/components/form/switch/Switch.tsx` on `main`: `useId()` at line 41 and `id={id}` at line 55, the lines the ADR cites. The availability settings file was not checked                                                                                 | Candidate, not drafted (ADR only)                                                                                                               |
| 41  | Cal two-factor controls have no name (observation, names only)                      | Cal       | a11y 4.1.2 (name only)                                                 | Probe; no repeat count; no test.fail                                                                                                               | Local host                                                     | "two factor switch accessible name a11y" 0; "otp input label not associated accessibility" 0. Related open #30390 (a different input component)                                                                                                                                                            | Candidate, not drafted (observation only). Public because the text names only the missing name                                                  |

### 2.4 Private-first (ID and status only)

Per the private-first rule, these rows carry only the finding ID and the status. No category, mechanism, evidence, search or decision detail is recorded in this repository.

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

Two of the rows above were judged borderline and are private-first by default. The owner decides (see section 19).

### 2.5 Handled elsewhere

| P1 finding                                                                                          | Covered by                                                               |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| MED-F-02 (P1-MED-FW-X04, X04)                                                                       | P6-MED-RACE-008, with -013 and -014 (`2026-10-29-medusa-cancel-race.md`) |
| MED-F-01 (P1-MED-FW-X05, X05)                                                                       | P6-MED-RACE-009 (`2026-10-29-medusa-cancel-vs-fulfil.md`)                |
| O-LU-01 (silent last write wins)                                                                    | P6-TW-LOAD-004 variant B (`2026-10-29-twenty-lost-update-variant-b.md`)  |
| Cal and Documenso filed items (cal.diy #30374, #30375, #30376; comment on documenso/documenso#3187) | Already filed in Phase 1 (P6 README)                                     |

Note: wt-d (`chore/2026-12-10-p1-remove-medusa-x04-x05`) is removing the Medusa X04 and X05 tests. The P6 drafts still cover these defects. Row 39 and the Medusa handled rows depend on that branch's outcome (see section 13).

### 2.6 P2 and P6 overlap check

Checked by title and surface, from the public raw draft files:

- P2 drafts (P5-DOC-DEL-001, P5-DOC-CONV-001, PB-DOC-001, B2, B4, PB-CAL-OAS-1, P2-TW-BUG-001 to 003, P2-MED-CON-PRODUCT): none is the same defect as a public P1 row. P5-DOC-DEL-001 (delete racing the last signature) is near the P1 Documenso signing area, but P1 has no delete-race finding.
- P2-TW-BUG-004 and P5-DOC-TOK-002 (both embargoed): compared against the P1 rows by title only, with no detail recorded here. Neither is the same defect as any P1 row.
- P6 drafts: P6-MED-RACE-008, -009 and P6-TW-LOAD-004 variant B cover the handled rows above. The other P6 drafts were compared by index title only (the Documenso sign-in, duplicate-seal and Cal drafts were not opened), so "no other match" is "not checked" for their bodies.
- P6-TW-RACE-004, P6-OBS-TW-001 and P6-OBS-DOC-003 are "reported privately" in the P6 index, and their details are withheld. They cannot be compared. "not checked".
- P5-TW-GQL-002, P5-TW-TOK-001, P5-DOC-OIDC-003, P5-DOC-PF-001, P4-LIBRECHAT-ADVISORY, P4-MCP-OAUTH-002, P2-MED-WH-006, P7-DEF-006, MI-3 and MI-18: no text is available in any repository this session can read. "not checked". Grep of this worktree (`docs`, `tests`, `src`, `scripts`) found none of these IDs in any P1 file.

### 2.7 Test-bug and local-setup exclusions

Not candidates for upstream:

- Documenso full-suite 429 under tRPC (harness rate-limit mitigation, ADR 0011). Excluded: harness behaviour.
- Documenso passkey secure-context flag for HTTP origins (local environment). Excluded.
- Documenso passkey capture substring test bug, fixed 2026-10-11 (observation). Excluded.
- Documenso FW-009 test bug, fixed 2026-10-13 (observation). Excluded.
- Documenso local orphan counts (318) from repeated local runs (observation). Excluded: local data accumulation.
- Twenty O-01 `setOffline` does not cut the stream, and O-07 Playwright clock breaks reconnect. Excluded: harness limitations.
- Twenty pseudo-en not in picker (by design, observation). Excluded.
- Twenty "console 404 on every People load". The URL was not recorded. "not checked".
- Twenty O-RTL-02 bidi isolation: no normative requirement cited (observation). Not drafted.

## 3. Resolved decisions

- Repos: `calcom/cal.diy`, `medusajs/medusa`, `twentyhq/twenty`, `documenso/documenso`. The P6 README names `calcom/cal.diy` for Cal, which matches.
- Templates: Cal `bug_report.md` (fetched); Documenso `bug-report.yml` (fetched); Medusa `bug_report_v2.yml` (fetched on `develop`); Twenty: not found. Six names were tried and all returned 404 (`bug-report.yml`, `bug_report.yml`, `bug-report.md`, `bug_report.md`, `bug.yml`, `bug.md`). The Twenty drafts use the plain issue layout, and the template is "not checked".
- Private-first rule applied to 14 IDs (section 2.4). The two borderline rows there are private-first by default.
- Medusa X04 and X05 are handled elsewhere (P6 drafts). No new Medusa draft for them.
- Held: TW-LOGIN-F-01 (possible duplicate of closed #29254), X-02 (possible duplicate of closed #32712). Each needs a check of upstream HEAD before any draft.
- Cal DST-003 is drafted with a "possibly related: #30021" note. It is not held, because the directions differ.
- Observation-only items (section 2.3, rows 32, 33, 34, 36, 37, 38, 40, 41) are listed, not drafted, unless the owner asks.
- Search API only: no repository API, no issue body, no state of upstream HEAD beyond raw source files.

## 4. Goal and scope

Goal: a reviewed set of public upstream issue drafts for the P1 findings, each backed by a P1 observation line or test, with a dup check record, and a plan the owner can use to decide what to file.

In scope:

- The 30 public draft files listed in section 7.
- Duplicate search record for each draft.
- A short index README.

Out of scope:

- Filing, posting, commenting, or any write API call.
- Private-first items (IDs only).
- Any product fork, harness, or test change.
- Any change to the P1 suite.

## 5. Test-case mapping

Finding ID to P1 test ID. Private-first rows are not mapped (ID only, section 2.4).

| Finding ID         | P1 test ID                            | Draft file (planned)                           |
| ------------------ | ------------------------------------- | ---------------------------------------------- |
| MED-F-03           | P1-MED-FW-X06                         | 2026-12-10-medusa-create-product-dialog-hidden |
| MED-F-05           | P1-MED-FW-X07                         | 2026-12-10-medusa-order-menu-trigger-name      |
| MED-F-06           | P1-MED-FW-X08                         | 2026-12-10-medusa-login-error-not-announced    |
| MED-F-07           | P1-MED-FW-X13                         | 2026-12-10-medusa-order-reflow-320             |
| CAL-VIS-004        | P1-CAL-VIS-004                        | 2026-12-10-cal-slots-500-silent                |
| CAL-A11Y-001       | P1-CAL-A11Y-001                       | 2026-12-10-cal-slot-select-focus-lost          |
| CAL-A11Y-002       | P1-CAL-A11Y-002                       | 2026-12-10-cal-timezone-focus-ring             |
| CAL-A11Y-003       | P1-CAL-A11Y-003                       | 2026-12-10-cal-weekday-overlap-200             |
| CAL-A11Y-006       | P1-CAL-A11Y-006                       | 2026-12-10-cal-dollar-prefix-names             |
| CAL overlay switch | smoke a11y scan (allowlisted)         | 2026-12-10-cal-overlay-switch-name             |
| P7-OBS-CAL-DST-002 | P1-CAL-DST-002                        | 2026-12-10-cal-fallback-0130-409               |
| P7-OBS-CAL-DST-003 | P1-CAL-DST-003                        | 2026-12-10-cal-spring-forward-early-slots      |
| P7-OBS-CAL-TZ-003  | P1-CAL-TZ-003                         | 2026-12-10-cal-kathmandu-slot-grid             |
| DOC-VIS-X01        | P1-DOC-VIS-X01                        | 2026-12-10-doc-long-title-overflow             |
| DOC-VIS-X03        | P1-DOC-VIS-X03                        | 2026-12-10-doc-pdf-request-no-timeout          |
| DOC-VIS-X04        | P1-DOC-VIS-X04                        | 2026-12-10-doc-complete-clipped-zoom           |
| DOC-VIS-004        | P1-DOC-VIS-004                        | 2026-12-10-doc-documents-contrast              |
| DOC-VIS-X07        | P1-DOC-VIS-X07                        | 2026-12-10-doc-documents-axe-serious           |
| TW-VIS-002         | P1-TW-VIS-002                         | 2026-12-10-tw-chip-clip-no-ellipsis            |
| TW-VIS-004         | P1-TW-VIS-004                         | 2026-12-10-tw-error-shows-empty-state          |
| TW-VIS-X01         | P1-TW-VIS-X01                         | 2026-12-10-tw-partial-data-discarded           |
| TW-VIS-X02         | P1-TW-VIS-X02                         | 2026-12-10-tw-duplicate-error-toasts           |
| TW-VIS-X05         | P1-TW-VIS-X05                         | 2026-12-10-tw-table-no-columnheaders           |
| TW-I18N-001        | P1-TW-I18N-001                        | 2026-12-10-tw-german-header-truncated          |
| TW-RT-002-F1       | P1-TW-RT-002                          | 2026-12-10-tw-created-row-missing-live         |
| TW-CSV-X07         | P1-TW-CSV-X07                         | 2026-12-10-tw-import-submit-hidden             |
| TW-CSV-F-01        | observation only (no test)            | 2026-12-10-tw-import-toast-exit-hidden         |
| TW-2FA-X05         | P1-TW-2FA-X05                         | 2026-12-10-tw-2fa-code-field-name              |
| TW-VIS-001         | P1-TW-VIS-001 (contrast, allowlisted) | 2026-12-10-tw-people-contrast                  |
| TW-VIS-X06         | P1-TW-VIS-X06 (recorded)              | 2026-12-10-tw-people-record-axe-serious        |

Medusa X04 (P1-MED-FW-X04) and X05 (P1-MED-FW-X05) are not mapped to drafts (handled elsewhere).

## 6. Extra cases

n/a: no new P1 tests. Lane E adds documents only. Any extra probe that the owner asks for will be a separate lane.

## 7. Architecture (every file touched)

Files written in the later draft step (the only files this lane touches):

- `docs/upstream/README.md` (new): the index, the channel rules (public, private-first, held), and one row per draft with its target repository, template, duplicate-search result and status "draft; not filed".
- One file per public draft, `docs/upstream/2026-12-10-<product>-<slug>.md` (new, planned):

Medusa (4): `2026-12-10-medusa-create-product-dialog-hidden.md`, `2026-12-10-medusa-order-menu-trigger-name.md`, `2026-12-10-medusa-login-error-not-announced.md`, `2026-12-10-medusa-order-reflow-320.md`.

Cal (9): `2026-12-10-cal-slots-500-silent.md`, `2026-12-10-cal-slot-select-focus-lost.md`, `2026-12-10-cal-timezone-focus-ring.md`, `2026-12-10-cal-weekday-overlap-200.md`, `2026-12-10-cal-dollar-prefix-names.md`, `2026-12-10-cal-overlay-switch-name.md`, `2026-12-10-cal-fallback-0130-409.md`, `2026-12-10-cal-spring-forward-early-slots.md`, `2026-12-10-cal-kathmandu-slot-grid.md`.

Documenso (5): `2026-12-10-doc-long-title-overflow.md`, `2026-12-10-doc-pdf-request-no-timeout.md`, `2026-12-10-doc-complete-clipped-zoom.md`, `2026-12-10-doc-documents-contrast.md`, `2026-12-10-doc-documents-axe-serious.md`.

Twenty (12): `2026-12-10-tw-chip-clip-no-ellipsis.md`, `2026-12-10-tw-error-shows-empty-state.md`, `2026-12-10-tw-partial-data-discarded.md`, `2026-12-10-tw-duplicate-error-toasts.md`, `2026-12-10-tw-table-no-columnheaders.md`, `2026-12-10-tw-german-header-truncated.md`, `2026-12-10-tw-created-row-missing-live.md`, `2026-12-10-tw-import-submit-hidden.md`, `2026-12-10-tw-import-toast-exit-hidden.md`, `2026-12-10-tw-2fa-code-field-name.md`, `2026-12-10-tw-people-contrast.md`, `2026-12-10-tw-people-record-axe-serious.md`.

Total: 30 draft files, plus the README. No file outside `docs/upstream/` is changed by lane E. The plan is `docs/plans/2026-12-10-p1-upstream-triage-drafts.md`.

Each draft has the same sections: header (target repo, template, channel, status "draft; not filed"), title, body (summary, steps, expected, observed, environment with fork name and version, evidence pointer to the P1 observation file and test ID), and a duplicate-search record with the query and count.

No draft file contains the words or fields of a private-first row.

## 8. Locators

n/a: no browser locators. The drafts quote accessible names and roles only where the observation gives them.

## 9. Oracle design

Each draft's claim is backed by one of:

- a P1 `test.fail` with the strict assertion (the claim is the assertion), or
- an allowlist entry in `src/support/visual/axe.ts`, `src/products/documenso/visual.ts`, `src/products/twenty/visual.ts` or `src/products/cal/visual.ts` (the entry id is quoted in the draft), or
- an observation line in `docs/observations/*.md` that states the observed result (observation-only items; their evidence is the observation's own wording).

Evidence sentence for every draft backed by a `test.fail`:
"Pinned in P1 as an expected failure (`<test id>`); it still failed as expected in the green main run 46241653793 (https://github.com/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793), so it reproduces on every CI run."

Evidence sentence for allowlisted axe findings: "recorded by the P1 a11y scan in each run (allowlist entry `<id>`)."

Basis for those sentences. `gh api repos/Jayami123/playwright-e2e-ci-framework/actions/runs/46241653793/jobs` (run head `bab549f`, conclusion success) shows, for the medusa, documenso, cal and twenty self-hosted jobs, the functional suite step and the visual suite (Docker) step as success. `playwright.config.ts` sends `**/visual/**`, `**/a11y/**` and `**/i18n/**` specs only to the visual projects (`VISUAL_A11Y_MATCH`, `VISUAL_A11Y_IGNORE`) and the remaining specs only to the functional projects, so each test.fail's project ran. The check is step-level: per-test results of the run were not read. The `test.fail` in the Cal names spec (P1-CAL-A11Y-006) is conditional (tablet and desktop only, a mobile pass is normal), and its draft says so.

## 10. Test data, isolation, cleanup and leak check

n/a: lane E writes documents only and runs no product or test. The drafts contain no account, credential, token, email or seed value. Product names, versions and fork commits are quoted from the observations.

## 11. Known-bug handling

n/a for code. The drafts state the `test.fail` status of each finding and that the P1 test asserts the working path first. The "held" items (TW-LOGIN-F-01, X-02) are not drafted until the upstream check is done.

## 12. CI job design

n/a: no CI change. The `npm run check` gate runs on push (section 15).

## 13. Risks and unknowns (each with a probe)

| Risk                                                                                                                                                    | Probe (how it is checked)                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upstream fixed the defect after the P1 image (v2.44.0 Twenty, fork commits for Medusa and Documenso). A draft would be a duplicate or stale.            | Before filing: check the upstream HEAD source path and the closed items #29254, #32712 and #27364 (state reason completed or not planned). The search API gives state only, not the fix commit. Not run in this pass beyond the search counts. |
| Disclosure: a public draft of an item that is really a security issue.                                                                                  | Re-check each public row against the private-first rule before filing. The two borderline rows in section 2.4 stay private by default. Probe: the section 15 grep.                                                                             |
| Fork differences: the P1 observations are on forks (Medusa f677db4, Documenso f4105e47, Twenty fork 7cbdfec on the v2.44.0 image). Upstream may differ. | For each draft, state the fork and version. Probe: a raw fetch of the upstream file (done for 3 paths; the rest "not checked").                                                                                                                |
| Cal DST-003 may be the same family as cal #30021.                                                                                                       | Compare the code path for the early-slot calculation with #30021 before filing. Not checked.                                                                                                                                                   |
| TW-LOGIN-F-01 depends on load (1.0% serial, 3.5 to 4.5% with two workers).                                                                              | Probe at serial load on upstream HEAD before any filing. Held.                                                                                                                                                                                 |
| TW-CSV-F-01 shared cause is not proven.                                                                                                                 | Ship it as "cause not proven" and avoid naming the cause.                                                                                                                                                                                      |
| Lane D (wt-d) removes the Medusa X04 and X05 tests. The P6 drafts still cover these defects, but the P1 mapping changes.                                | Check the state of wt-d before the Medusa row is closed.                                                                                                                                                                                       |
| Twenty template not found.                                                                                                                              | Check the repository template directory with the owner's own access before filing.                                                                                                                                                             |
| Search API rate limit (about 10 per minute) and repository API 403.                                                                                     | Searches were spaced 7 s apart. All 67 returned 200.                                                                                                                                                                                           |
| Medusa login path (`packages/admin/dashboard/src/routes/login/login.tsx`) does not show the error element.                                              | Locate the error component on `develop` before filing. Not checked.                                                                                                                                                                            |

## 14. Build steps

1. Write `docs/upstream/README.md` with the channel rules, the status table (30 public drafts, 2 held, 14 private-first IDs only, 2 handled elsewhere) and the filing order note.
2. Write the 30 draft files from the section 7 list, each from its P1 observation line or test (section 9).
3. Run `npx prettier --write` on every new Markdown file.
4. Run the section 15 checks.
5. Stage by explicit path (`git add docs/plans/2026-12-10-p1-upstream-triage-drafts.md`, then `git add docs/upstream`). No trailers of any kind (AGENTS.md). The lane agent commits and pushes the branch; the owner opens the PR.

## 15. Verification plan

- `npm run check` (lint, `prettier --check`, typecheck, actionlint) before any push.
- `npx prettier --check docs/upstream docs/plans/2026-12-10-p1-upstream-triage-drafts.md`.
- Private-first ID grep: `grep -nE "P7-OBS-CAL-2FA|P7-OBS-DOC-2FA|P7-OBS-DOC-PK|P7-OBS-DOC-FW-00[568]|TW-2FA-X0[1-4]" docs/upstream/*.md | grep -v "private-first: owner decides"` must print nothing. The only lines that may carry those IDs are the rows of the README private table, which carry the status phrase.
- Mechanism-word grep: `grep -niEf <word list> docs/upstream/` must print nothing. The word list is kept outside the repository, in the session scratchpad.
- Identity and contact grep: `grep -rnE 'Claude|Cursor|@gmail|linkedin' docs/upstream || echo none` must print `none`.
- `git status --porcelain` shows only lane E files.

## 16. Commit plan

1. `docs(p1): plan the upstream triage drafts`: this plan file only.
2. `docs(p1): add upstream issue drafts for public findings`: `docs/upstream/` (README and the 30 drafts).

No trailers of any kind (AGENTS.md). Commit identity from the environment. `git add` by explicit path. No amend, rebase or force-push. The lane agent commits and pushes the branch; the owner opens the PR.

## 17. Docs and ADR

- New: `docs/upstream/README.md` (the index), and the 30 drafts.
- No new ADR. The rules come from the private-first rule in the lane brief and from `AGENTS.md`.
- No change to `docs/observations/*.md`, `docs/FRAMEWORK.md` or the product sources.

## 18. Will NOT do

- No filing, posting, commenting, emailing or contacting anyone, and no write API call (issues, comments, PRs, labels).
- No repository API calls that need authorisation. Only the public search API and raw file fetches.
- No drafts for private-first items, and no mechanism, step, payload or behaviour description for them.
- No edit to product forks, `node_modules/qa-portfolio-harness`, the P1 tests or the observation files.
- No secret, seed password, API key or personal name in any file, log or commit.

## 19. Open questions

- (a) Filing order and whether to file at all: owner decides. Proposed order: Medusa (4), Documenso (5), Cal (9), Twenty (12), then the held items after the upstream check.
- (b) The two borderline rows in section 2.4 (private-first by default): does the owner agree they are security-related?
- (c) Comment or new issue: Documenso X04 (related open #3394) and Twenty VIS-X06 (related open #23132).
- (d) Cal DST-003: file as drafted, or wait for the comparison with #30021?
- (e) Medusa MED-F-07 (X13): keep, given the "item list, not a data table" judgement?
