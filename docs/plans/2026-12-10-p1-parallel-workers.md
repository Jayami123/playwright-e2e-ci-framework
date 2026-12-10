# P1 lane: two Playwright workers for the Cal and Documenso functional suites

## Context

The product functional suites run with one Playwright worker in CI, except Twenty, which already runs two. Local probes dated 2026-12-10 show two workers are the fastest level for every product measured, with no new unexpected failures. Four workers are never faster, and they fail for Documenso and Twenty.

This lane sets `PW_WORKERS: "2"` on the Cal and Documenso functional suite steps. It changes no assertion, no retry, no `failOnFlakyTests`, no skip, no locator, and no existing timeout value. The config default stays at 1, because local `CAL_WEB_MODE=dev` runs need it and the visual projects and the Documenso rate-limit project were not measured at 2.

Medusa is deferred. Its PR-path job total would be 64 minutes against a 60-minute timeout, and raising that timeout is an owner decision for a separate change (section 12.4). Medusa stays at one worker in this lane, and ADR 0018 is not edited.

The branch already contains lane C1 (`706d49a`, the per-product visual red steps), so the line numbers below are from this branch, not from the earlier plan.

## 1. Header

- Repo: the owner's P1 repository, `playwright-e2e-ci-framework` (origin remote). The GitHub handle is left out because the repo rules file forbids personal names in files.
- Branch: `feat/2026-12-10-p1-parallel-workers`, based on HEAD `706d49af876bcddffda70cb563c50a7b2e492a25`.
- Status: the plan was revised for the coordinator's rulings, then built on this branch in three commits (section 16). Push only after the checks pass and the merges in section 14 succeed.
- Plan file: `docs/plans/2026-12-10-p1-parallel-workers.md`.
- Harness pin: `qa-portfolio-harness#v0.3.0` (unchanged by this lane).
- Commit identity: the environment's `GIT_AUTHOR_*` and `GIT_COMMITTER_*` are used, as the repo rules file requires. The repo-local `user.name` and `user.email` are not written by this lane.

## 2. Probe findings

### 2.1 Local probe results (2026-12-10)

Local machine: 4 CPU, 15 GB. Playwright run with `--retries=0`, three runs per level, mean in seconds. These are local probe results, not CI results. Quoted from the lane brief.

| Product (project)                  | Tests | w1 mean         | w2 mean         | w4 mean         | Unexpected failures                                                                                                                                                                                  |
| ---------------------------------- | ----- | --------------- | --------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Medusa (`medusa-chromium`)         | 11    | 69.3            | 55.0            | 57.0            | 0 at every level. X04/X05 race tests stayed expected-fail at every level. Leak gate 0.                                                                                                               |
| Documenso (`documenso-chromium`)   | 27    | 97.7            | 57.7            | 71.3            | 0 at w1 and w2. At w4, all 3 runs had one different 2FA timeout (P1-DOC-2FA-002, -009, -001) at 1-min load 7 to 9. Label: load-induced ENVIRONMENT candidate.                                        |
| Twenty (`twenty-chromium`)         | 41    | 773.7 (max 803) | 591.7 (max 639) | 610.3 (max 645) | 0 at w1 and w2. At w4, 2 to 3 timeouts per run in CSV import and TZ tests (P1-TW-CSV-X02, CSV-X06, CSV-001, TZ-003). Label: ENVIRONMENT candidates, not the TW-LOGIN-F-01 loader stall. Leak gate 0. |
| Cal (`cal-chromium`, `next start`) | 20    | 85.3            | 73.0            | 72.7            | 0 unexpected and 0 flaky in all 9 runs (3 per level).                                                                                                                                                |

Conclusion from the probe: two workers is the best level for every product. Four workers is never better and fails for Documenso and Twenty. The Twenty w2 level is already what CI runs.

Retries at two workers, as the probe recorded them (all runs `--retries=0`):

- Cal: 0 unexpected and 0 flaky across the 3 runs at w2.
- Documenso: 0 unexpected at w2. The brief gives no flaky count for Documenso at w2, so this plan does not claim one.

Medusa has means only at w1 (69.3 s). The w1 maximum was not recorded. Medusa is deferred, so this affects only the follow-up (section 19, question 2).

### 2.2 Current worker settings

| Where                            | What it says                                                                                                                                            | Source                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Config default                   | `// Default 1: CAL_WEB_MODE=dev webpack serializes compiles; extra workers time out CSRF.` then `workers: parsePositiveInt(process.env.PW_WORKERS, 1),` | `playwright.config.ts:187-188`                                    |
| CI retries and flaky policy      | `forbidOnly: Boolean(process.env.CI)`, `failOnFlakyTests: Boolean(process.env.CI)`, `retries: process.env.CI ? 2 : 0`                                   | `playwright.config.ts:184-186`                                    |
| ADR 0004 context                 | "Extra Playwright workers against one webpack queue time out CSRF." This holds for `CAL_WEB_MODE=dev`. CI runs production mode (see 2.3).               | `docs/adr/0004-timeouts-locators-console.md:8`                    |
| ADR 0004 decision                | "Workers come from `PW_WORKERS` and default to `1`."                                                                                                    | `docs/adr/0004-timeouts-locators-console.md:13`                   |
| ADR 0001                         | No worker mention. Checked.                                                                                                                             | `docs/adr/0001-harness-next-start.md`                             |
| ADR 0018 (Medusa)                | "Workers stay at 1 because the race cases must not share the server with other traffic."                                                                | `docs/adr/0018-medusa-ci.md:22`                                   |
| CI, Twenty functional            | `PW_WORKERS: "2"` on the functional step and on the nightly/matrix step                                                                                 | `.github/workflows/e2e.yml:1403`, `:1419`                         |
| CI, Medusa functional            | `PW_WORKERS: "1"` on the functional step and on the nightly/matrix step. Unchanged in this lane.                                                        | `.github/workflows/e2e.yml:1796`, `:1807`                         |
| CI, Cal and Documenso functional | No `PW_WORKERS` set. Both run at 1 worker. Set to `"2"` in this lane.                                                                                   | `.github/workflows/e2e.yml:409-420`, `:940-952`                   |
| Workflow-level and job-level env | No `PW_WORKERS` at workflow or job level. Visual steps and the Documenso rate-limit step set none.                                                      | `.github/workflows/e2e.yml` (grep, all occurrences listed in 2.3) |
| `.env.example`                   | "Default 1 (webpack serializes compiles)." and "CI twenty-chromium uses PW_WORKERS=2".                                                                  | `.env.example:34-35`, `:61-62`                                    |

Every `PW_WORKERS` occurrence in `.github/workflows/e2e.yml` (grep): lines 1403, 1419 (Twenty, "2"), 1796, 1807 (Medusa, "1"). No other occurrence exists in the workflows or in the config except the config default.

### 2.3 Functional suite steps and projects

| Product   | Step (name line)                                 | Command                              | Project(s) run                                                                         | Workers now           | Source                                                               |
| --------- | ------------------------------------------------ | ------------------------------------ | -------------------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------- |
| Cal       | `Run Cal E2E suite` L409                         | `npm run test:cal`                   | `cal-chromium` (depends on `cal-setup`)                                                | 1 (2 after this lane) | `e2e.yml:409-420`, `package.json:14`, `playwright.config.ts:223-232` |
| Cal       | `Run Cal E2E suite (matrix Chromium)` L425       | `npm run test:cal`                   | `cal-chromium`, nightly and matrix only (follow-up, section 19)                        | 1                     | `e2e.yml:425-441`                                                    |
| Cal       | `Run Cal E2E suite (matrix Firefox)` L482        | `npm run test:cal:firefox`           | `cal-firefox`, matrix only (not measured; not in this lane)                            | 1                     | `e2e.yml:482-498`, `package.json:15`                                 |
| Documenso | `Run Documenso E2E suite` L940                   | `npm run test:documenso`             | `documenso-chromium` only (`package.json:11`; `testIgnore` rate-limit and visual/a11y) | 1 (2 after this lane) | `e2e.yml:940-952`, `package.json:11`, `playwright.config.ts:253-262` |
| Documenso | `Run Documenso E2E suite (matrix Chromium)` L956 | matrix only                          | `documenso-chromium`, matrix only (follow-up, section 19)                              | 1                     | `e2e.yml:956-973`                                                    |
| Documenso | `Run Documenso E2E suite (matrix Firefox)` L1020 | matrix only                          | `documenso-firefox`, matrix only (not measured; not in this lane)                      | 1                     | `e2e.yml:1020-1036`                                                  |
| Documenso | `Run P1-DOC-RL-001` L876                         | `npm run test:documenso:rate-limit`  | `documenso-rate-limit-chromium` (not measured at 2; not in this lane)                  | 1                     | `e2e.yml:876-886`, `playwright.config.ts:244`                        |
| Twenty    | `Run Twenty E2E suite` L1397                     | `npm run test:twenty -- --retries=0` | `twenty-chromium` (`twenty-setup` dependency)                                          | 2                     | `e2e.yml:1397-1411`, `:1403`                                         |
| Twenty    | `Run Twenty E2E suite (nightly / matrix)` L1413  | `npm run test:twenty -- --retries=0` | `twenty-chromium`                                                                      | 2                     | `e2e.yml:1413-1428`, `:1419`                                         |
| Medusa    | `Run Medusa E2E suite` L1790                     | `npm run test:medusa -- --retries=0` | `medusa-chromium` (`medusa-setup` dependency)                                          | 1 (unchanged)         | `e2e.yml:1790-1799`, `:1796`                                         |
| Medusa    | `Run Medusa E2E suite (nightly / matrix)` L1801  | `npm run test:medusa -- --retries=0` | `medusa-chromium`                                                                      | 1 (unchanged)         | `e2e.yml:1801-1811`, `:1807`                                         |

Every edited step runs exactly one product project, so no step gives an unmeasured project two workers. The setup projects run as dependencies of the same command.

Cal runs production mode in CI: `CAL_WEB_MODE` is not set in any workflow or in `playwright.config.ts` apart from line 112. The parser defaults to `prod` (`src/products/cal/env.ts:89-91`). So the CSRF warning in the config comment applies to `CAL_WEB_MODE=dev` only.

Global setup starts the harness unless `P1_PLAYWRIGHT_HARNESS=0` (`playwright.config.ts:101-109`). Cal's functional step does not set that variable, so in CI Cal's harness is started by global setup. Documenso's functional step sets `P1_PLAYWRIGHT_HARNESS: "0"` (`e2e.yml:946`) because its harness was started by an earlier step with the rate-limit bypass (`e2e.yml:901`, `DANGEROUS_BYPASS_RATE_LIMITS: "true"` on that step only).

### 2.4 Step timeouts and job timeouts (grep -n, with values)

```
e2e.yml:273   cal-self-hosted job timeout-minutes: ${{ inputs.self_hosted_timeout_minutes }}  (input default 90; p1-e2e.yml does not override)
e2e.yml:404   cal  playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}  (p1-e2e.yml:34 sets 40)
e2e.yml:541   cal  Write Playwright job summary  timeout-minutes: 2
e2e.yml:735   cal  Fail the job because the Cal visual suite failed  timeout-minutes: 11 (lane C1)
e2e.yml:744   documenso-self-hosted job timeout-minutes: ${{ inputs.documenso_self_hosted_timeout_minutes }}  (p1-e2e.yml:36: 90 on pull_request, 30 on probe-only dispatch)
e2e.yml:858   documenso playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}  (40)
e2e.yml:1087  documenso Write Playwright job summary  timeout-minutes: 2
e2e.yml:1258  documenso Fail the job because the Documenso visual suite failed  timeout-minutes: 11 (lane C1)
e2e.yml:1267  twenty-chromium job timeout-minutes: ${{ inputs.twenty_chromium_timeout_minutes }}  (input default 60)
e2e.yml:1345  twenty playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}  (40)
e2e.yml:1432  twenty Write Playwright job summary  timeout-minutes: 2
e2e.yml:1653  twenty Fail the job because the Twenty visual suite failed  timeout-minutes: 11 (lane C1)
e2e.yml:1662  medusa-self-hosted job timeout-minutes: ${{ inputs.medusa_self_hosted_timeout_minutes }}  (input default 60; p1-e2e.yml does not override)
e2e.yml:1755  medusa playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}  (40)
e2e.yml:1815  medusa Write Playwright job summary  timeout-minutes: 2
e2e.yml:2012  medusa Fail the job because the Medusa visual suite failed  timeout-minutes: 11 (lane C1)
e2e.yml:2022  visual aggregator job timeout-minutes: 5
```

The two functional steps this lane edits (Cal L409, Documenso L940) have no `timeout-minutes` today. Neither do the functional steps of Medusa or Twenty.

### 2.5 Retries and flags on the functional steps

- Twenty and Medusa functional steps pass `-- --retries=0` on the command.
- Documenso passes `P1_DOCUMENSO_RETRIES: 0` in the step env (`e2e.yml:951`, read by `playwright.config.ts:58-70`).
- Cal passes no retry flag. In CI, `retries` is 2 and `failOnFlakyTests` is true (`playwright.config.ts:185-186`). So a test that fails and then passes on retry is counted as flaky, and the Cal job goes red.
- The probes ran with `--retries=0`. The build proof (section 15) uses the same default retries as CI for Cal, so its runs are the closest local check to the CI setting. See section 13, risk 1.

### 2.6 Twenty fixture guard

- `src/products/twenty/fixtures/index.ts:145-163`: the `twentyQa` fixture builds its API session from the workspace and member ids in the UI storage state (`loadUiWorkspaceIds`), then creates a time-zone restore guard that reads and writes that member's time zone (lines 160-163).
- `src/products/twenty/fixtures/auth.ts:89-104`: the member id comes from the `currentWorkspaceMemberState` entry of the storage state. `tests/setup/twenty.setup.ts:8` writes that storage state by UI login, as the seeded UI member.
- `tests/twenty/fixture/self.spec.ts:31-35`: the restore test skips itself when `testInfo.config.workers > 1 && testInfo.parallelIndex !== 0`. So with two workers only worker 0 runs it, and only one worker writes that member's time zone.
- The guard is kept unchanged. The reason is that the fixture writes the seeded UI member's time zone, so only one worker may run that test. ADR 0014:22 records the same rule.

### 2.7 CI timing research (6 recent runs)

From the lane brief, not re-verified in this lane (the runs are not in the repo):

| Product   | Suite-step max (s) | Job max (s) | Job timeout (min) |
| --------- | ------------------ | ----------- | ----------------- |
| Medusa    | 57                 | 375         | 60                |
| Twenty    | 520                | 1151        | 60                |
| Documenso | 90                 | 506         | 90 (PR)           |
| Cal       | 336                | 531         | 90                |

The Twenty suite step (520 s) already runs at two workers. The other three ran at one worker in these runs.

### 2.8 Other probes

- `playwright.config.ts:184-188`: retries, flaky policy and the worker default, read directly.
- `docs/FRAMEWORK.md:93`: `| PW_WORKERS | no | Playwright workers. Default 1. |`. Still true after this lane. No other worker count in `docs/FRAMEWORK.md`. Checked with grep for "worker", "serial", "parallel" and "one worker".
- `README.md`: no worker count. The one "parallel" mention (`README.md:14`) is about two browsers loading one login page, not about workers.
- `docs/adr/0014-twenty-timezone-testing.md:22`, `docs/adr/0015-twenty-dst-relative-date.md:36`, `docs/adr/0016-twenty-ci.md:18`, `docs/adr/0013-twenty-qa-api-fixture.md:31`: "PW_WORKERS=2 in CI" for Twenty. Still true.
- `docs/adr/0018-medusa-ci.md:48`: the race cases X04 and X05 are expected failures; an unexpected pass turns the run red. Racing-test removal is out of scope.
- `tests/medusa/api/races.spec.ts`: the race spec exists on this branch.
- `docs/plans/2026-10-15-phase-2f-task6-twenty-ci.md:108`: states GitHub-hosted `ubuntu-24.04` runners are 4 vCPU and 16 GB. All functional jobs run on `ubuntu-24.04` (`e2e.yml` `runs-on` lines 272, 743, 1266, 1661).
- `.env.example:53`: the Documenso bypass is not to be set in `.env` before P1-DOC-RL-001. The CI step sets it on its own command line (`e2e.yml:901`).

## 3. Resolved decisions

1. The config default stays at 1 (`playwright.config.ts:188`). Only the comment at line 187 changes.
2. Each edited functional step gets `PW_WORKERS: "2"` in its own `env`. No job-level or workflow-level env is added, so visual steps, the rate-limit step and setup projects keep one worker.
3. Cal (`e2e.yml:409`) and Documenso (`e2e.yml:940`) functional steps get `PW_WORKERS: "2"` and `timeout-minutes` (16 and 12, section 12.2).
4. Medusa stays at one worker in this lane (owner ruling, option B). Its two steps (`e2e.yml:1796`, `:1807`) are not edited. ADR 0018 is not edited.
5. Twenty is unchanged. It already runs at two workers, and its self-spec guard stays.
6. The scheduled Chromium matrix steps for Cal (`e2e.yml:425`) and Documenso (`e2e.yml:956`) are unchanged in this lane. They are a follow-up (section 19, question 1).
7. `.env.example` is unchanged (ruling 4).
8. No existing timeout value is raised or lowered.

Alternatives considered and rejected:

- **Change the config default to 2.** Rejected. Local `CAL_WEB_MODE=dev` runs need 1 (`ADR 0004:8`). The visual projects and the Documenso rate-limit project were not measured at 2.
- **Set `PW_WORKERS` at job level.** Rejected. It would also reach the visual steps and the rate-limit step, which are not measured at 2.
- **Set `--workers=2` on the npm scripts.** Rejected. It would change every local run as well as CI.
- **Four workers.** Rejected. The probe shows it is never faster, and Documenso and Twenty fail at four.
- **Raise the Medusa job timeout now and switch Medusa to two workers.** Not done. Raising an existing timeout is an owner decision for a separate change (section 12.4).
- **Two workers on the Cal and Documenso matrix (Chromium) steps too.** Deferred to a follow-up (section 19, question 1).
- **Remove or reshape the race tests.** Out of scope. ADR 0018 asks for a separate change.

## 4. Goal and scope

Goal: run the Cal and Documenso functional suites with two Playwright workers in CI, where the probe supports it. The gain is wall-clock time. No test gets weaker.

In scope:

- `playwright.config.ts:187` (comment only).
- `.github/workflows/e2e.yml`: `PW_WORKERS: "2"` and `timeout-minutes` on the Cal functional step (L409) and the Documenso functional step (L940).
- This plan file.

Out of scope: Medusa (`e2e.yml:1790`, `:1801`, `docs/adr/0018-medusa-ci.md`), Twenty (`e2e.yml:1403`, `:1419`, `tests/twenty/fixture/self.spec.ts`), visual steps, the rate-limit step, matrix steps, setup projects, config default, retries, `failOnFlakyTests`, skips, assertions, locators, timeouts other than the two new caps, `.env.example`, `docs/FRAMEWORK.md`, `README.md`, `p1-e2e.yml`, the ruleset, the harness, the product forks, and `node_modules`.

## 5. Test-case mapping

n/a: this lane adds and changes no test cases. The functional tests run as they are. Two workers change only how many run at once.

## 6. Extra cases

n/a: no extra cases.

## 7. Architecture (every file touched)

| File                                           | Change                                                                                                                                  | Commit | Status |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------ |
| `docs/plans/2026-12-10-p1-parallel-workers.md` | This plan (added to the branch).                                                                                                        | 1      | done   |
| `.github/workflows/e2e.yml`                    | Cal (L409-412): add `timeout-minutes: 16` and `PW_WORKERS: "2"`. Documenso (L940-945): add `timeout-minutes: 12` and `PW_WORKERS: "2"`. | 2      | built  |
| `playwright.config.ts`                         | Comment at L187 only. The line 188 code is unchanged.                                                                                   | 3      | built  |

Not touched: `docs/adr/*` (including 0018), `docs/FRAMEWORK.md`, `README.md`, `.env.example`, `package.json`, `package-lock.json`, `p1-e2e.yml`, the visual specs, the Twenty fixture and its spec, the Medusa steps, the harness, the product forks, `node_modules`.

## 8. Locators

n/a: no UI locators. The change is in YAML and one comment.

## 9. Oracle design

- Each test's assertions are unchanged. A passing test at one worker is expected to pass at two.
- Positive check for the change: at two workers the functional step's duration drops (Cal w2 73.0 s against w1 85.3 s locally; Documenso w2 57.7 s against w1 97.7 s locally).
- Negative check for the change: 0 unexpected failures and 0 flaky tests in the proof runs (section 15).
- Medusa race cases X04 and X05 are not touched by this lane. They run at one worker, as before.

## 10. Test data, isolation, cleanup and leak check

- Cal: the functional suite creates QA data per test and cleans it up through its existing fixtures. Two workers share one Cal server. The probe ran this way with 0 unexpected failures in 9 runs (`cal-chromium`, 20 tests). The proof runs (section 15) repeat that check.
- Documenso: the probe ran at w2 with 0 unexpected failures (27 tests). The Documenso leak step (`e2e.yml:1194`, "Count Documenso QA leaks") still runs after the suite and must show 0.
- Twenty: unchanged. Its per-worker isolation already runs at two workers (ADR 0016:18).
- No secret is added. No env value added in this lane is a secret. `PW_WORKERS` is a worker count.

## 11. Known-bug handling

No new known-bug handling. The expected-failure annotations stay as they are.

## 12. CI job design

### 12.1 The edited steps (exact YAML)

Exact edit list (file:line, old text, new text). Lines are from this branch. Apply bottom-up (E3 first, then E4).

| #   | Commit | File:line                                       | Old text                                                                                                                                                          | New text                                                                                                                           |
| --- | ------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| E3  | 2      | `.github/workflows/e2e.yml:940-945` (Documenso) | `if:` block ends `&& steps.documenso_up_bypass.outcome == 'success' }}`, then `working-directory`, then `env:` with `P1_PLAYWRIGHT_HARNESS: "0"` as its first key | Insert `        timeout-minutes: 12` before `working-directory`. Insert `          PW_WORKERS: "2"` as the first key under `env:`. |
| E4  | 2      | `.github/workflows/e2e.yml:409-412` (Cal)       | `if: ${{ !inputs.run_browser_matrix && !inputs.visual_only }}`, then `working-directory`, then `env:` with `CAL_E2E_BASE_URL:` as its first key                   | Insert `        timeout-minutes: 16` before `working-directory`. Insert `          PW_WORKERS: "2"` as the first key under `env:`. |
| E5  | 3      | `playwright.config.ts:187`                      | `  // Default 1: CAL_WEB_MODE=dev webpack serializes compiles; extra workers time out CSRF.`                                                                      | Three comment lines (section 17). Line 188 (`workers: parsePositiveInt(...)`) is unchanged.                                        |

Each anchor is confirmed with `grep -n` before its edit. E3 and E4 are the only edits to `.github/workflows/e2e.yml`. Medusa (L1796, L1807), Twenty (L1403, L1419), the visual steps, the rate-limit step and the matrix steps are not in the list.

Cal (`Run Cal E2E suite`, after the edit):

```yaml
- name: Run Cal E2E suite
  if: ${{ !inputs.run_browser_matrix && !inputs.visual_only }}
  timeout-minutes: 16
  working-directory: ${{ env.P1_WORKING_DIRECTORY }}
  env:
    PW_WORKERS: "2"
    CAL_E2E_BASE_URL: ${{ env.CAL_E2E_LOCAL_BASE_URL }}
    # ...all other env lines unchanged...
```

Documenso (`Run Documenso E2E suite`, after the edit):

```yaml
- name: Run Documenso E2E suite
  if: >-
    ${{ !inputs.documenso_probe_only && !inputs.run_browser_matrix && !inputs.visual_only
    && steps.documenso_up_bypass.outcome == 'success' }}
  timeout-minutes: 12
  working-directory: ${{ env.P1_WORKING_DIRECTORY }}
  env:
    PW_WORKERS: "2"
    P1_PLAYWRIGHT_HARNESS: "0"
    # ...all other env lines unchanged...
```

### 12.2 Timeout caps (per edited step, and per job)

Cap rule (repo rule): `timeout-minutes = ceil(max seconds / 60) + 10`. The max used is the CI suite-step max from section 2.7 (ruling 1 of the coordinator: CI maxima govern).

| Edited step                                  | Lines | Current `timeout-minutes` | CI max used (s) | Required (min)               | Status          |
| -------------------------------------------- | ----- | ------------------------- | --------------- | ---------------------------- | --------------- |
| Run Cal E2E suite (PR, push, dispatch)       | L409  | none                      | 336             | ceil(336/60)=6, +10 = **16** | built, commit 2 |
| Run Documenso E2E suite (PR, push, dispatch) | L940  | none                      | 90              | ceil(90/60)=2, +10 = **12**  | built, commit 2 |

Not edited, for reference: Medusa PR (L1790) and nightly (L1801). CI max 57 s gives 11. Its local w1 mean 69.3 s gives 12 (section 2.1). Deferred (section 12.4).

Job totals. The check is the sum of the caps on the path, against the job `timeout-minutes`. Caps of steps not on the path are excluded. Matrix-only steps are excluded on the PR path because `run_browser_matrix` is false there.

| Job                                         | Job timeout (source)                                         | Capped steps on the path, before this lane                        | Added by this lane             | Sum after | Result                                                                              |
| ------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------- | ------------------------------ | --------- | ----------------------------------------------------------------------------------- |
| cal-self-hosted (PR)                        | 90 (`e2e.yml:273`, input default)                            | browsers 40 (L404), summary 2 (L541), fail step 11 (L735) = 53    | functional 16 (L409)           | 69        | OK, 21 spare                                                                        |
| documenso-self-hosted (PR)                  | 90 (`e2e.yml:744`; `p1-e2e.yml:36` gives 90 on pull_request) | browsers 40 (L858), summary 2 (L1087), fail step 11 (L1258) = 53  | functional 12 (L940)           | 65        | OK, 25 spare                                                                        |
| documenso-self-hosted (probe-only dispatch) | 30 (`p1-e2e.yml:36`)                                         | browsers 40 (L858)                                                | none (functional step skipped) | 40        | **Pre-existing**: 40 is above 30 before this lane. Not changed. Section 13, risk 6. |
| twenty-chromium (PR)                        | 60 (`e2e.yml:1267`, input default)                           | browsers 40 (L1345), summary 2 (L1432), fail step 11 (L1653) = 53 | none (already 2 workers)       | 53        | OK, 7 spare. No change.                                                             |
| medusa-self-hosted (PR, push, dispatch)     | 60 (`e2e.yml:1662`, input default)                           | browsers 40 (L1755), summary 2 (L1815), fail step 11 (L2012) = 53 | none (Medusa unchanged)        | 53        | OK as it is today. Would be 64 with a 11-minute functional cap. See 12.4.           |

The sum is a necessary check, not a full one. Steps without a cap (install, harness up, the functional steps before this lane) are bounded only by the job timeout. The CI maxima (section 2.7) are far below every job timeout.

### 12.3 Adjustments to the design

1. Matrix steps are not edited. `Run Cal E2E suite (matrix Chromium)` (L425) and `Run Documenso E2E suite (matrix Chromium)` (L956) run the same project as the PR functional step, at one worker, on schedule and matrix runs only. Follow-up, section 19, question 1.
2. Firefox matrix steps are not edited (`e2e.yml:482`, `:1020`). Firefox was not measured.
3. The Documenso rate-limit step (`e2e.yml:876`) is not edited (`documenso-rate-limit-chromium` was not measured at 2).
4. The visual steps are not edited (no `PW_WORKERS` today, and none added).
5. Medusa is not edited (section 12.4).
6. The two new caps are the only `timeout-minutes` values added. No existing value is raised or lowered.

### 12.4 HARD STOP candidate: Medusa (deferred)

**HARD STOP candidate: `medusa-self-hosted` job total on the PR path, if Medusa moves to two workers.** The Medusa functional step needs a cap of 11 by the CI rule (57 s, section 2.7). With the existing 40, 2 and 11 caps on the path, the job total becomes 40 + 2 + 11 + 11 = **64** against a job timeout of **60** (`e2e.yml:1662`, input default `medusa_self_hosted_timeout_minutes` 60, not overridden by `p1-e2e.yml`).

This is why Medusa is deferred in this lane. Raising the job timeout is a change to an existing timeout, so this lane does not make it. The follow-up, once the owner rules, is:

1. Owner ruling: raise `medusa_self_hosted_timeout_minutes` to at least 64 in a separate change.
2. Then switch Medusa's two functional steps (`e2e.yml:1796` and `:1807`) to `PW_WORKERS: "2"`, add `timeout-minutes: 11` to each, and record the probe in ADR 0018 as an amendment.

Until then, Medusa stays at one worker and its job is unchanged. No timeout is changed by this plan.

## 13. Risks and unknowns (each with a probe)

1. **Cal retries at two workers in CI.** CI sets `retries: 2` and `failOnFlakyTests: true` (`playwright.config.ts:185-186`). The Cal functional step passes no retry flag (`e2e.yml:409-420`). A test that fails once and passes on retry turns the Cal job red as flaky. The probe ran with `--retries=0`: 0 unexpected and 0 flaky across 3 runs at w2 for Cal, and 0 unexpected at w2 for Documenso (section 2.1). The build proof uses CI's default retries for Cal (no flag), so its runs exercise the CI retry setting locally. CI's retries=2 with `failOnFlakyTests` is unchanged by this lane and will surface any new flake on the first CI run after the owner pushes.
2. **Medusa race cases.** Not touched by this lane. Medusa stays at one worker.
3. **Documenso 2FA timeouts at four workers.** Not in scope. Two workers is clean in the probe (0 unexpected at w2). Four is not used.
4. **Twenty fixture guard.** Unchanged. Its skip (`tests/twenty/fixture/self.spec.ts:32-35`) keeps the restore test on one worker.
5. **Probe machine versus CI runner.** The probe ran on 4 CPU and 15 GB. The CI runners are `ubuntu-24.04`, which the Twenty CI plan records as 4 vCPU and 16 GB (`docs/plans/2026-10-15-phase-2f-task6-twenty-ci.md:108`). Close, not identical. Load-dependent failures at w4 were load-induced. Two workers is the measured level.
6. **Documenso probe-only.** Job timeout 30 against a browsers cap of 40 (`e2e.yml:858`, `p1-e2e.yml:36`). Pre-existing. The functional step is skipped on probe-only, so this lane adds nothing to that path. Not changed.
7. **CI timing figures are not in the repo.** Section 2.7 comes from the lane brief. They are not re-verified here.
8. **Documenso bypass.** The functional step runs after an earlier bypass start (`e2e.yml:901`). The local proof sets the variable on the command line for that start only, never in `.env` (`.env.example:53`).
9. **Medusa cap basis.** The CI rule gives 11 and the local w1 mean gives 12. The follow-up must pick one before it edits Medusa (section 19, question 2).

## 14. Build steps

1. Confirm the branch and HEAD (`feat/2026-12-10-p1-parallel-workers`, `706d49a`), and that the only untracked file is this plan.
2. Re-check each anchor with `grep -n` (section 12.1). Stop if a line moved.
3. Commit 1 (`docs(plans): add the parallel workers plan`): `git add docs/plans/2026-12-10-p1-parallel-workers.md`.
4. Commit 2 (`ci(e2e): run the cal and documenso functional suites with two workers`): apply E3 (Documenso, L940-945) then E4 (Cal, L409-412). `git add .github/workflows/e2e.yml`.
5. Commit 3 (`chore(playwright): explain why the default worker count stays at 1`): apply E5 to `playwright.config.ts:187` only. `git add playwright.config.ts`.
6. Run `npm run check` (lint, prettier, typecheck, actionlint). It must exit 0.
7. Local proof (section 15). Cal and Documenso only.
8. If the proof is green, merge and push as in section 15 "Push". Never force.

## 15. Verification plan

Local checks (after commit 3):

- `npm run check` exits 0 (section 14, step 6).

Local proof, run as the only harness holder, with `.env` exported first. Only `up.mjs` and `down.mjs` start and stop products. Each run's `--output` is a separate directory under the scratch path below. Counts and wall time are recorded per run.

- Cal:
  - `set -a; . ./.env; set +a; node node_modules/qa-portfolio-harness/scripts/up.mjs cal`
  - `PW_WORKERS=2 npm run test:cal -- --output=<proof-dir>/cal-r1` (default retries, no flag, as CI does)
  - `PW_WORKERS=2 npm run test:cal -- --output=<proof-dir>/cal-r2`
  - `node node_modules/qa-portfolio-harness/scripts/down.mjs cal`
- Documenso:
  - `set -a; . ./.env; set +a`, then `DANGEROUS_BYPASS_RATE_LIMITS=true node node_modules/qa-portfolio-harness/scripts/up.mjs documenso` with `/opt/node24` on the command line (the bypass variable is never written to `.env`).
  - `P1_PLAYWRIGHT_HARNESS=0 P1_DOCUMENSO_RETRIES=0 PW_WORKERS=2 npm run test:documenso -- --output=<proof-dir>/documenso-r1`, then run2 into `<proof-dir>/documenso-r2`. `<proof-dir>` is a scratch directory outside the repo, given in the build log. `npm run test:documenso` runs `documenso-chromium` only (`package.json:11`), which is the same project selection as the CI functional step, so no change is needed.
  - `node node_modules/qa-portfolio-harness/scripts/down.mjs documenso`
- Expected per run: 0 failed and 0 flaky. Record the Playwright counts (passed, failed, flaky, skipped, expected failures) and the wall-clock. Cal w2 is about 73 s and Documenso w2 about 57.7 s in the probe.
- Documenso leak count: run the command in `e2e.yml:1194-1203` ("Count Documenso QA leaks") after the suite. Pass condition: the gate exits 0, with every QA-owned counter (users, qaEnvelopes, qaRecipients, passkeys, rateLimitRows, orphan organisation and team counts) at 0, and the orphan meta and data counts at or below `DOCUMENSO_ORPHAN_DOCUMENT_STORAGE_CEILING` (100, `scripts/count-documenso-qa-leaks.mts:12`) in CI, where every job starts from a fresh DB.
- Local leak result (2026-12-10): all QA-owned counters 0; orphanDocumentMeta 121 and orphanDocumentData 154 are over the ceiling. Local runs accumulate these in a persistent DB (known product leftover P7-OBS-DOC-FW-005; 126 before the proof runs, 154 after, about 14 per suite run). Labelled ENVIRONMENT, not a blocker. The local DB is not reset or swept in this lane; that is on the backlog.
- Retries in the local proof: 0, because the `CI` variable is unset locally, so the config default applies. The CI retry setting (2 with `failOnFlakyTests`) was not reproduced locally.
- If any run has an unexpected failure or a flaky test: do not push. Report it with its artifacts (the output directory) and stop.

Push (only when every check above is green):

- `git fetch origin && git merge origin/main && git merge origin/fix/2026-12-10-p1-visual-red-per-product`. No rebase, no amend.
- Run `npm run check` again.
- `git log --format='%an <%ae> | %cn <%ce> | %s' origin/main..HEAD`, and a trailer grep over `git log --format=%B origin/main..HEAD` for co-authored, signed-off and generated lines (prints `clean` when none).
- `git push -u origin feat/2026-12-10-p1-parallel-workers`. Retry once only on a network error. Never force.

After the owner pushes (not run here):

- `gh run view <run-id> --json jobs --jq '.jobs[] | .steps[] | select(.name|startswith("Run Cal E2E suite") or startswith("Run Documenso E2E suite")) | [.name,.conclusion,.startedAt,.completedAt]'`: the steps succeed, and no step duration is near its cap (Cal 16 min, Documenso 12 min).
- `e2e / cal-self-hosted` and `e2e / documenso-self-hosted` stay green. `e2e / visual` is unchanged.

## 16. Commit plan

Order and subjects (lowercase, Conventional Commits):

1. `docs(plans): add the parallel workers plan`. Adds `docs/plans/2026-12-10-p1-parallel-workers.md`.
2. `ci(e2e): run the cal and documenso functional suites with two workers`. Adds `.github/workflows/e2e.yml` (Documenso L940-945, Cal L409-412).
3. `chore(playwright): explain why the default worker count stays at 1`. Adds `playwright.config.ts` (comment at L187 only).

No docs commit: `docs/FRAMEWORK.md`, `README.md` and `docs/adr/*` need no change (section 17).

Rules: `git add <path>` for each file, never `-A`. No trailers of any kind (no co-author, signed-off, generated-by or session lines). The environment's commit identity is used. No force-push.

## 17. Docs and ADR

Docs check (each file and line checked; every sentence stays true, so no edit):

| File:line                                       | Text now                                                                                 | After this lane                                                            | Action                     |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------- |
| `docs/FRAMEWORK.md:93`                          | Table row: `PW_WORKERS`, not required, "Playwright workers. Default `1`."                | Still true: the default stays 1.                                           | none                       |
| `docs/FRAMEWORK.md` (other)                     | No worker count. Grep for "worker", "serial", "parallel" found none that states a count. | Still true.                                                                | none                       |
| `README.md`                                     | No worker count (`README.md:14` is about login loads, not workers).                      | Still true.                                                                | none                       |
| `.env.example:34-35`                            | "Default 1 (webpack serializes compiles)." then `# PW_WORKERS=1`                         | Still true for local runs.                                                 | none                       |
| `.env.example:61-62`                            | "CI twenty-chromium uses PW_WORKERS=2; ..."                                              | Still true, now incomplete (Cal and Documenso also use 2 after this lane). | none (ruling 4)            |
| `docs/adr/0004-timeouts-locators-console.md:13` | "Workers come from `PW_WORKERS` and default to `1`."                                     | Still true.                                                                | none                       |
| `docs/adr/0004-timeouts-locators-console.md:8`  | "Extra Playwright workers against one webpack queue time out CSRF."                      | True for `CAL_WEB_MODE=dev`. CI runs prod mode. Context only.              | none                       |
| `docs/adr/0018-medusa-ci.md:22`                 | "Workers stay at 1 because the race cases must not share the server with other traffic." | Still true: Medusa stays at 1 in this lane.                                | none (ruling: no ADR edit) |

Config comment, commit 3, `playwright.config.ts:187`. Old text: `  // Default 1: CAL_WEB_MODE=dev webpack serializes compiles; extra workers time out CSRF.` New text (three comment lines, line 188 unchanged):

```ts
// Default 1 stays for CAL_WEB_MODE=dev (webpack serializes compiles; extra workers time out CSRF)
// and for projects not measured at 2 (visual, documenso-rate-limit). CI sets PW_WORKERS per
// functional suite step in .github/workflows/e2e.yml.
```

## 18. Will NOT do

- Will not raise any existing `timeout-minutes` value, and will not raise the Medusa job timeout (section 12.4).
- Will not change the config default (line 188), retries, `failOnFlakyTests`, `forbidOnly`, skips, assertions, locators or tests.
- Will not change Medusa's `PW_WORKERS` (`e2e.yml:1796`, `:1807`) or edit `docs/adr/0018-medusa-ci.md`.
- Will not change the Twenty `PW_WORKERS` values (`e2e.yml:1403`, `:1419`) or the Twenty self-spec guard (`tests/twenty/fixture/self.spec.ts:32-35`).
- Will not change visual steps, the Documenso rate-limit step, setup projects, Firefox steps, or the Cal and Documenso matrix Chromium steps.
- Will not change `.env.example`, `docs/FRAMEWORK.md` or `README.md`.
- Will not remove or reshape the Medusa race tests.
- Will not push unless every check in section 15 is green. Will not force-push. Will not open a PR, merge a PR, or comment on one.
- Will not add any trailer to a commit.

## 19. Open questions

1. **Scheduled Chromium matrix steps (follow-up).** Cal (`e2e.yml:425-441`) and Documenso (`e2e.yml:956-973`) run the same Chromium project at one worker on schedule and matrix runs. This lane leaves them unchanged (ruling 2). The owner decides when to change them.
2. **Medusa follow-up (owner ruling needed).** Raise `medusa_self_hosted_timeout_minutes` to at least 64 in a separate change, then move Medusa to two workers (section 12.4). The files show the arithmetic (64 against 60) but not whether the owner approves the raise. The Medusa cap basis must also be settled first: the CI rule gives 11 (57 s), the local w1 mean gives 12 (69.3 s).

## CI result and Documenso revert (2026-12-10)

- PR runs 48567034523 and 48567039304 failed `P1-DOC-2FA-001` (UI enrol) with two workers. The first click on "Enable 2FA" landed about 0.6 s after the page load, before hydration. No setup request was sent, so the test waited for a response that never came. Label: TEST-BUG (a pre-hydration click in the page object).
- A local attempt to guard the 2FA clicks with a re-click-until-sent helper still failed `P1-DOC-2FA-002` (sign-in response) and `P1-DOC-2FA-009` (disable dialog never opened) at two workers. The guard was not kept.
- Documenso returns to one worker in the functional step. A suite-wide hydration wait is backlog work.
- The Cal functional job passed at two workers in both runs, so Cal keeps `PW_WORKERS: "2"`.
