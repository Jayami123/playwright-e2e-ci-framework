# P1 lane C1: product job goes red on its own visual failure

## Context

The owner's backlog wording (20 Oct) for the visual job: keep `continue-on-error` on each product visual step so the reports and screenshots still upload, then a final step fails the job when that visual step failed. Keep `e2e / visual` as the single required visual gate, so the ruleset text is unchanged.

Today each product job (cal, documenso, twenty, medusa) runs its visual step with `continue-on-error: true` and exports `visual: ${{ steps.visual.outcome }}`. The product job therefore stays green on a visual failure. Only the `visual` aggregator job (`e2e / visual`, `.github/workflows/e2e.yml` L1993-2038) turns red. This lane makes each product job red as well, with one new last step per job. It changes no test, no locator and no oracle. It is CI wiring only.

The lane builds on lane A (`e4a8ad9106d50a2efb545245651fe8fa0b4bc5c1`, the cross-spawn fix). Main's required `e2e / lint` is red without it.

## 1. Header

- Repo: the owner's P1 repository, `playwright-e2e-ci-framework` (origin remote). The GitHub handle is left out because AGENTS.md forbids personal names in files.
- Branch: `fix/2026-12-10-p1-visual-red-per-product`, created from `origin/fix/2026-12-10-p1-npm-audit-cross-spawn`. Not pushed. Negative-proof branch (later): `chore/2026-12-10-p1-visual-red-negative-proof`.
- Base: lane A head `e4a8ad9106d50a2efb545245651fe8fa0b4bc5c1` (`git rev-parse HEAD` on the new branch; `git merge-base --is-ancestor` confirmed it is an ancestor of HEAD).
- Main: `bab549fea03bfcd90be098542a7d62f3e2b499e2` (`git log -1 origin/main` shows `bab549f`, the short form of that sha).
- Harness pin: `qa-portfolio-harness#v0.3.0` (`package.json:38`). Lock entry `package-lock.json:2199-2201` pins `0.3.0`, resolved `be86e0e608f7ae2ccbe973a57465d2cbe88fb752`. The installed package reports version `0.3.0`.
- Plan file: `docs/plans/2026-12-10-p1-visual-red-per-product.md`.
- Status: probes done. Built on this branch in commit 2; the negative-proof branch is pushed after this branch's push (section 15). `node_modules/qa-portfolio-harness` and the product forks are not touched.

## 2. Probe findings

Every line number below comes from `grep -n` or `sed -n` on the unchanged branch at `e4a8ad9`.

### 2.1 Job headers and visual steps (`.github/workflows/e2e.yml`)

| Job                                         | Header | Outputs                                | Visual step (`id: visual`) | `continue-on-error` | Visual `if:`                                                                                                   |
| ------------------------------------------- | ------ | -------------------------------------- | -------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| cal-self-hosted                             | L269   | L279 `visual`, L280 `visual_requested` | L587 (run L601-604)        | L589                | `!inputs.run_browser_matrix`                                                                                   |
| documenso-self-hosted                       | L734   | L743-744                               | L1113 (run L1124-1127)     | L1115               | `!inputs.documenso_probe_only && !inputs.run_browser_matrix && steps.documenso_up_bypass.outcome == 'success'` |
| twenty-chromium (name `twenty-self-hosted`) | L1251  | L1260-1261                             | L1478 (run L1488-1491)     | L1480               | `steps.twenty_up.outcome == 'success' && !inputs.run_browser_matrix`                                           |
| medusa-self-hosted                          | L1640  | L1649-1650                             | L1844 (run L1851-1854)     | L1846               | `steps.medusa_up.outcome == 'success' && !inputs.run_browser_matrix`                                           |

The visual step of each job is followed by a `Merge visual HTML report (<product>)` step (L605, L1128, L1492, L1855). That step is gated on `steps.visual.outcome != 'skipped'`.

Full YAML of the four visual steps (verbatim):

```yaml
# cal, L587-604 (the next step starts at L605)
        id: visual
        if: ${{ !inputs.run_browser_matrix }}
        continue-on-error: true
        working-directory: ${{ env.P1_WORKING_DIRECTORY }}
        env:
          P1_PW_REPORT_ID: visual-cal
          VISUAL_MODE: ${{ inputs.visual_mode }}
          ...
        run: |
          set -euo pipefail
          case "$VISUAL_MODE" in test|update) ;; *) echo "::error::bad visual_mode $VISUAL_MODE"; exit 1 ;; esac
          npm run "visual:${VISUAL_MODE}" -- --product=cal --output=test-results-visual

# documenso, L1113-1127 (next step L1128)
        id: visual
        if: ${{ !inputs.documenso_probe_only && !inputs.run_browser_matrix && steps.documenso_up_bypass.outcome == 'success' }}
        continue-on-error: true
        ...
        run: |
          set -euo pipefail
          case "$VISUAL_MODE" in test|update) ;; *) echo "::error::bad visual_mode $VISUAL_MODE"; exit 1 ;; esac
          npm run "visual:${VISUAL_MODE}" -- --product=documenso --output=test-results-visual

# twenty, L1478-1491 (next step L1492)
        id: visual
        if: ${{ steps.twenty_up.outcome == 'success' && !inputs.run_browser_matrix }}
        continue-on-error: true
        ...
        run: |
          set -euo pipefail
          case "$VISUAL_MODE" in test|update) ;; *) echo "::error::bad visual_mode $VISUAL_MODE"; exit 1 ;; esac
          npm run "visual:${VISUAL_MODE}" -- --product=twenty --output=test-results-visual

# medusa, L1844-1854 (next step L1855); no P1_PW_REPORT_ID env in this job's visual env block
        id: visual
        if: ${{ steps.medusa_up.outcome == 'success' && !inputs.run_browser_matrix }}
        continue-on-error: true
        ...
        env:
          P1_PW_REPORT_ID: visual-medusa
          VISUAL_MODE: ${{ inputs.visual_mode }}
        run: |
          set -euo pipefail
          case "$VISUAL_MODE" in test|update) ;; *) echo "::error::bad visual_mode $VISUAL_MODE"; exit 1 ;; esac
          npm run "visual:${VISUAL_MODE}" -- --product=medusa --output=test-results-visual
```

The `...` lines are unchanged env entries (`CAL_E2E_BASE_URL`, `TWENTY_PASSWORD`, `PRODUCTS_ROOT` and similar). None of them is a secret value.

### 2.2 Last steps of each product job (the new step goes after these)

The research note said documenso ends with the server-log upload. The probe shows the real last step is the cache save, so the new step goes after it.

- cal: `Save Cal Next.js build cache` L724-732. Its last line is L732 (the key). L733 is blank.
- documenso: upload `documenso-server-log` L1234-1239 (`if: ${{ always() }}`), then `Save Documenso Remix build cache` L1241-1249. The last line is L1249.
- twenty: `Save Twenty docker image cache` L1616-1628, then `Upload Twenty docker image cache` L1630-1638. The last line is L1638.
- medusa: `Save pnpm store cache` L1972-1980, then `Save Medusa build cache` L1982-1991. The last line is L1991.

The `visual` aggregator job is at L1993-2038 (`timeout-minutes: 5` at L1998). Its `check` function exits 1 on `visual == failure` (`echo "::error::$name: visual suite failed (see visual-failure-$name artifact)"`).

### 2.3 Visual-failure artifacts (the names the message must use)

Each visual-failure upload is `if: ${{ steps.visual.outcome == 'failure' }}` and uploads the visual report inside it:

| Product   | Upload L   | Artifact name              | Contents (path lines)                                                 |
| --------- | ---------- | -------------------------- | --------------------------------------------------------------------- |
| cal       | L639-649   | `visual-failure-cal`       | `playwright-report-visual-cal` (L644), diff, actual and expected PNGs |
| documenso | L1162-1172 | `visual-failure-documenso` | `playwright-report-visual-documenso` (L1167)                          |
| twenty    | L1526-1536 | `visual-failure-twenty`    | `playwright-report-visual-twenty` (L1531)                             |
| medusa    | L1889-1899 | `visual-failure-medusa`    | `playwright-report-visual-medusa` (L1894)                             |

The functional artifacts are different: `playwright-report` (cal, L704), `playwright-report-documenso` (L1221), `playwright-report-twenty` (L1603), `playwright-report-medusa` (L1952). The owner's template says "the playwright-report-<...> artifact". That would point at the functional report, which can be green while visual is red. So the message names only `visual-failure-<product>` and says the HTML report is inside it. This is one of the adjustments in section 12.

### 2.4 Step timeouts and job timeouts (grep -n, with values)

```
e2e.yml:273  cal job timeout-minutes: ${{ inputs.self_hosted_timeout_minutes }}   (input default 90)
e2e.yml:404  cal  playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}
e2e.yml:445  cal  Write Playwright job summary (matrix Chromium)  timeout-minutes: 2   (if: run_browser_matrix)
e2e.yml:502  cal  Write Playwright job summary (matrix Firefox)   timeout-minutes: 2   (if: run_browser_matrix)
e2e.yml:541  cal  Write Playwright job summary  timeout-minutes: 2   (if: !run_browser_matrix && !visual_only && !cancelled())
e2e.yml:738  documenso job timeout-minutes: ${{ inputs.documenso_self_hosted_timeout_minutes }}   (input default 90)
e2e.yml:852  documenso playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}
e2e.yml:973  documenso Write Playwright job summary (matrix Chromium)  timeout-minutes: 2   (matrix only)
e2e.yml:1036 documenso Write Playwright job summary (matrix Firefox)   timeout-minutes: 2   (matrix only)
e2e.yml:1081 documenso Write Playwright job summary  timeout-minutes: 2   (if: !probe_only && !matrix && !visual_only && !cancelled() && bypass success)
e2e.yml:1255 twenty job timeout-minutes: ${{ inputs.twenty_chromium_timeout_minutes }}   (input default 60)
e2e.yml:1333 twenty playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}
e2e.yml:1420 twenty Write Playwright job summary  timeout-minutes: 2   (if: !visual_only && twenty_up success)
e2e.yml:1644 medusa job timeout-minutes: ${{ inputs.medusa_self_hosted_timeout_minutes }}   (input default 60)
e2e.yml:1737 medusa playwright-browsers timeout-minutes: ${{ inputs.playwright_browsers_timeout_minutes }}
e2e.yml:1797 medusa Write Playwright job summary  timeout-minutes: 2   (if: !cancelled() && !visual_only && medusa_up success)
e2e.yml:1998 visual aggregator job timeout-minutes: 5
```

The visual steps (L587, L1113, L1478, L1844) have no `timeout-minutes`. Neither do most other steps. Those steps are bounded only by their job timeout.

Values from `p1-e2e.yml`: `playwright_browsers_timeout_minutes: 40` (L34). No `*_timeout_minutes` override for cal, twenty or medusa. `documenso_self_hosted_timeout_minutes: ${{ github.event_name == 'workflow_dispatch' && inputs.documenso_probe_only && 30 || 90 }}` (L36), so it is 90 on pull_request.

### 2.5 `changes` job and path filters

`.github/workflows/e2e.yml` L90-135. On `pull_request`, the job diffs `base.sha..sha` and sets a flag per product when a changed file matches its regex. Each of the four regexes contains `\.github/workflows/` (`cal_re`, `doc_re`, `tw_re`, `med_re`). So a change to `.github/workflows/e2e.yml` sets all four flags to true. On other events all four are set to true.

`.github/workflows/p1-e2e.yml` has `on: pull_request:` with no `paths:` filter (L3-4). So the workflow runs on every PR.

### 2.6 Matrix flags on pull_request (p1-e2e.yml)

```
31:      run_browser_matrix: ${{ github.event_name == 'schedule' || (github.event_name == 'workflow_dispatch' && inputs.browser_matrix) }}
35:      documenso_probe_only: ${{ github.event_name == 'workflow_dispatch' && inputs.documenso_probe_only }}
36:      documenso_self_hosted_timeout_minutes: ${{ github.event_name == 'workflow_dispatch' && inputs.documenso_probe_only && 30 || 90 }}
```

On pull_request, `run_browser_matrix` and `documenso_probe_only` are false. So each visual step runs (`visual_requested` is true, `e2e.yml:288-296` decides it from `PROBE_ONLY=false` and `MATRIX=inputs.run_browser_matrix`).

### 2.7 Six sample runs (gh run view, job conclusions and wall-clock)

All six runs were fully green, including `e2e / visual`:

| Run         | Medusa | Twenty | Documenso | Cal   | visual |
| ----------- | ------ | ------ | --------- | ----- | ------ |
| 48218510379 | 3m13s  | 11m18s | 7m29s     | 8m37s | 3s     |
| 46241653793 | 6m15s  | 19m11s | 7m50s     | 8m40s | 5s     |
| 47998132517 | 3m15s  | 13m01s | 8m26s     | 6m30s | 2s     |
| 47718402830 | 3m15s  | 12m12s | 8m15s     | 8m51s | 3s     |
| 47454628083 | 3m27s  | 10m59s | 7m03s     | 8m35s | 3s     |
| 47182448902 | 3m13s  | 11m31s | 6m46s     | 6m46s | 3s     |

Max per job: cal 8m51s (timeout 90), documenso 8m26s (timeout 90), twenty 19m11s (timeout 60), medusa 6m15s (timeout 60). Visual gate job 2 s to 5 s wall-clock, including runner setup.

`protect-main` ruleset (`gh api repos/<owner>/<repo>/rulesets`, rule `required_status_checks`) lists: `e2e / lint`, `e2e / typecheck (always)`, `e2e / cal-self-hosted`, `e2e / twenty-self-hosted`, `e2e / documenso-self-hosted`, `e2e / visual`. Medusa is not in the list.

### 2.8 Other probes

- `npm run lint:actions; echo exit=$?` on the unchanged branch (`e4a8ad9`): actionlint printed nothing and `exit=0`.
- `package.json:31`: `"check": "npm run lint && npx prettier --check . && npm run typecheck && npm run lint:actions"`.
- `docs/FRAMEWORK.md:352` describes the visual job: "The `visual` aggregator job (check `e2e / visual`) fails when a product job ran and its requested visual step failed, was skipped, or never started ... Failures upload `visual-failure-<product>`." It says nothing about the product job's own check.
- `docs/adr/0017-visual-baselines.md:59` describes the aggregator gate ("The `visual` aggregator job fails when a product job ran and its requested visual step was skipped or failed"). `docs/adr/0018-medusa-ci.md:56` says the job output reads `steps.visual.outcome`, never `.conclusion`, because with `continue-on-error: true` a failed step still has `conclusion: success`. Neither ADR says the product job's own check stays green on a visual failure, but 0018:56 is the reason `outcome` is the correct field for the new `if`.
- `tests/**/visual/*.visual.spec.ts` contain 7 `test.fail(` annotations in 5 files (`tests/documenso/visual/pdf-failure.visual.spec.ts`, `tests/documenso/visual/long-text.visual.spec.ts`, `tests/cal/visual/slots-error.visual.spec.ts`, `tests/twenty/visual/graphql-error.visual.spec.ts`, `tests/twenty/visual/long-company.visual.spec.ts`). These are the known-bug expected failures (section 11).

## 3. Resolved decisions

1. Keep `continue-on-error: true` on each visual step. Reports and screenshots still upload.
2. Add exactly one new last step per product job, after every upload and cache step. Its `if` is `${{ !cancelled() && steps.visual.outcome == 'failure' }}`. It fails the job with `exit 1`.
3. The message names `visual-failure-<product>` only, and says the HTML report is inside it (section 2.3). This is an adjustment to the owner's template, which named `playwright-report-<...>`.
4. Each new step has `timeout-minutes: 11` (the owner's rule: longest analogous step 2 s, rounded up to 1 min, plus 10 min).
5. Do not change the `visual` gate job, job names, job outputs, or any existing step. Do not raise any timeout.
6. `e2e / visual` stays the visual gate. The ruleset is not edited.

## 4. Goal and scope

Goal: when a product's visual suite fails, that product's job (`e2e / cal-self-hosted`, `e2e / documenso-self-hosted`, `e2e / twenty-self-hosted`, `e2e / medusa-self-hosted`) is red too, with an annotation that names the product and the artifact.

In scope: four new steps in `.github/workflows/e2e.yml`, one docs sentence in `docs/FRAMEWORK.md`, and the negative-proof branch (section 15).

Out of scope: visual baselines, test specs, harness, product forks, the ruleset, the `visual` gate job, job timeouts, `p1-e2e.yml`.

## 5. Test-case mapping

n/a: this lane adds no test cases. It changes CI wiring only. The existing visual specs are the test cases, unchanged.

## 6. Extra cases

n/a: no extra cases. The negative proof (section 15) is a CI check, not a test case.

## 7. Architecture (every file touched)

| File                                                 | Change                                                                                                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/workflows/e2e.yml`                          | Insert one step after L732 (cal), after L1249 (documenso), after L1638 (twenty) and after L1991 (medusa). Insert bottom-up so the line numbers stay valid. |
| `docs/FRAMEWORK.md`                                  | One sentence appended to the paragraph at L352 (section 17).                                                                                               |
| `docs/plans/2026-12-10-p1-visual-red-per-product.md` | This plan (commit 1).                                                                                                                                      |

Not touched: `package.json`, `package-lock.json`, `p1-e2e.yml`, `docs/adr/*`, the visual specs, `node_modules/qa-portfolio-harness`, the product forks, the `visual` job.

## 8. Locators

n/a: no UI locators. The change is in YAML only.

## 9. Oracle design

The job conclusion after the change is `failure` exactly when the visual step's outcome is `failure`, or when any other step in the job fails, as before. The new step's `if` reads `steps.visual.outcome`, which is the raw outcome before `continue-on-error`. The step does not read the outcome of other steps.

Positive oracle: a visual failure gives `steps.visual.outcome == 'failure'`, so the new step runs, prints `::error::`, and the job is red.

Negative oracle: a visual pass or skip (`success`, `skipped`) does not run the new step (`skipped` in the Actions UI), and the job colour is unchanged.

## 10. Test data, isolation, cleanup and leak check

n/a: no test data is added, and the change does not touch data, fixtures or cleanup.

Leak check: the new step echoes the product name and the artifact name only. It does not read any secret. The `actionlint` run (section 14) checks the YAML.

## 11. Known-bug handling

The visual specs have 7 `test.fail(` expected failures in 5 files (section 2.8). In Playwright, a `test.fail` that fails counts as expected and does not fail the run. Playwright counts an unexpected pass of a `test.fail` test as an unexpected outcome (`node_modules/playwright/lib/common/index.js:2510-2531`, `node_modules/playwright/lib/runner/index.js:1320`; read in source, not run). The six sample runs were all green, so there is no known-red baseline. The change adds no new known-bug handling.

## 12. CI job design

### 12.1 The four new steps (exact YAML)

Cal (insert after L732):

```yaml
- name: Fail the job because the Cal visual suite failed
  if: ${{ !cancelled() && steps.visual.outcome == 'failure' }}
  timeout-minutes: 11
  run: |
    echo "::error::Cal: visual suite failed. See the visual-failure-cal artifact (HTML report inside: playwright-report-visual-cal)."
    exit 1
```

Documenso (insert after L1249):

```yaml
- name: Fail the job because the Documenso visual suite failed
  if: ${{ !cancelled() && steps.visual.outcome == 'failure' }}
  timeout-minutes: 11
  run: |
    echo "::error::Documenso: visual suite failed. See the visual-failure-documenso artifact (HTML report inside: playwright-report-visual-documenso)."
    exit 1
```

Twenty (insert after L1638):

```yaml
- name: Fail the job because the Twenty visual suite failed
  if: ${{ !cancelled() && steps.visual.outcome == 'failure' }}
  timeout-minutes: 11
  run: |
    echo "::error::Twenty: visual suite failed. See the visual-failure-twenty artifact (HTML report inside: playwright-report-visual-twenty)."
    exit 1
```

Medusa (insert after L1991):

```yaml
- name: Fail the job because the Medusa visual suite failed
  if: ${{ !cancelled() && steps.visual.outcome == 'failure' }}
  timeout-minutes: 11
  run: |
    echo "::error::Medusa: visual suite failed. See the visual-failure-medusa artifact (HTML report inside: playwright-report-visual-medusa)."
    exit 1
```

The step is skipped when the visual step is skipped: documenso probe-only, a matrix run, or the harness `up` step did not succeed (the visual `if:` lines in section 2.1). `visual_only` still runs the visual step, so the new step runs there too. It is also skipped on a visual pass. It is not run on cancellation.

### 12.2 Timeout caps on the pull_request path, per job

Caps counted are only the explicit `timeout-minutes` values on steps that run on a pull_request. Matrix-only steps (L425-453, L482-510, L973, L1036) are excluded because `run_browser_matrix` is false on PR.

| Job                                         | Job timeout (source)                                         | Capped steps on the path, after the change                                       | Sum | Result                                                                                                                |
| ------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------- |
| cal-self-hosted                             | 90 (`self_hosted_timeout_minutes`, default 90, L273)         | browsers 40 (L404), summary 2 (L541), new 11                                     | 53  | OK, 37 spare                                                                                                          |
| documenso-self-hosted (PR)                  | 90 (L738, PR value from p1-e2e.yml L36)                      | browsers 40 (L852), summary 2 (L1081), new 11                                    | 53  | OK, 37 spare                                                                                                          |
| documenso-self-hosted (probe-only dispatch) | 30 (p1-e2e.yml L36)                                          | browsers 40 (L852), summary off (L1081 gated off), new step skipped (visual off) | 40  | **Pre-existing**: 40 is above 30 before this change. The change adds nothing on this path. Not raised, see section 19 |
| twenty-self-hosted                          | 60 (`twenty_chromium_timeout_minutes`, default 60, L1255)    | browsers 40 (L1333), summary 2 (L1420), new 11                                   | 53  | OK, 7 spare                                                                                                           |
| medusa-self-hosted                          | 60 (`medusa_self_hosted_timeout_minutes`, default 60, L1644) | browsers 40 (L1737), summary 2 (L1797), new 11                                   | 53  | OK, 7 spare                                                                                                           |

The sum of caps is necessary but not sufficient. Steps without a cap (the visual step, install, harness up, tests) are bounded only by the job timeout. The measured wall-clock in section 2.7 is far below each job timeout (max 19m11s of 60 for twenty, 8m51s of 90 for cal). So no step should be cut off by the job timeout.

No job would exceed its timeout because of this change. Nothing is raised.

### 12.3 Adjustments to the owner's template

1. The message names only `visual-failure-<product>` and notes that the HTML report is inside it (section 2.3). The owner's template named `playwright-report-<...>`, which is the functional report.
2. Everything else matches the owner's template: the step name, `if`, `timeout-minutes: 11`, and the `::error::` plus `exit 1` shape.

## 13. Risks and unknowns (each with a probe)

1. **Ruleset: product checks are already required.** Probe 2.7: `protect-main` requires `e2e / cal-self-hosted`, `e2e / twenty-self-hosted`, `e2e / documenso-self-hosted` and `e2e / visual`. A visual failure already blocks merge through `e2e / visual`, so mergeability does not change. But three required checks now go red instead of one. Note only: the ruleset is not edited, and `e2e / visual` stays the single visual gate. The backlog goal is that the product job goes red on its own visual failure.
2. **Medusa is not required.** Probe 2.7: `e2e / medusa-self-hosted` is not in the ruleset. Its red does not block merge by itself. `e2e / visual` still does.
3. **Message artifact.** Probe 2.3 (L642-644, L1165-1167, L1529-1531, L1892-1894): the visual report is inside `visual-failure-<product>`. The functional report names are different. Adjustment 12.3-1.
4. **`steps.visual.outcome` on a failing `continue-on-error` step is not yet seen in CI.** All six sample runs were green (2.7). The `failure` branch of the new `if` has never run. Probe: the negative-proof branch (section 15). Its expected result is the check.
5. **Timeouts.** Probe 2.7 gives max job wall-clock: cal 8m51s (of 90), documenso 8m26s (of 90), twenty 19m11s (of 60), medusa 6m15s (of 60). The sum of caps is 53 on each PR path (section 12.2), so the spare margin is 7 min on twenty and medusa.
6. **Documenso probe-only.** Probe 2.4 and 2.6: the probe-only job timeout is 30 and the browsers cap is 40. This is pre-existing and not changed here. The new step does not run in probe-only (the visual step is gated off, `e2e.yml:1114`).
7. **nightly-alert.** `p1-e2e.yml:39-52` reads `needs.e2e.result`. The `visual` job already fails the `e2e` workflow when visual fails (probe 2.2, the gate's `status=1` at L2023 and L2031). So the nightly issue logic does not change. Read, not run.
8. **Known-bug `test.fail` tests.** Probe 2.8: 7 annotations. The behaviour on an unexpected pass is not verified here (section 11). The six sample runs were green, so no change is expected. The first real run shows it.
9. **`visual_mode: update`.** An update run that fails turns the product job red too. This is the same as the gate job already does. Intended (settled: the gate already fails on it).
10. **Concurrency.** `p1-e2e.yml:22` cancels in-progress PR runs. The new step uses `!cancelled()`, so a cancelled run does not add a red step.

## 14. Build steps

1. Re-check the anchors with `grep -n` on the branch (section 2 lines), before editing.
2. Insert the four steps (section 12.1) into `.github/workflows/e2e.yml`, bottom-up: after L1991, then L1638, then L1249, then L732.
3. Append the sentence in section 17 to the paragraph at `docs/FRAMEWORK.md:352`.
4. `npm run lint:actions; echo exit=$?` must print `exit=0`.
5. `npm run check` must pass (it runs lint, prettier, typecheck and lint:actions).
6. `git add <path>` for each file (never `-A`), then commit 2 (section 16).
7. Build is complete only after step 5 passes and the diff matches section 12.1 exactly.

## 15. Verification plan

Local:

- `npm run lint:actions; echo exit=$?` → `exit=0`.
- `npm run check` → exit 0.
- `npx prettier --check docs/plans/2026-12-10-p1-visual-red-per-product.md docs/FRAMEWORK.md`.

Real CI on the implementation PR (the owner opens it):

- `e2e / path filters`, `e2e / cal-self-hosted`, `e2e / documenso-self-hosted`, `e2e / twenty-self-hosted`, `e2e / medusa-self-hosted` and `e2e / visual` all green.
- The four new steps are `skipped`. Check with:
  `gh run view <run-id> --json jobs --jq '.jobs[] | .steps[] | select(.name|startswith("Fail the job")) | [.name,.conclusion]'`

Negative proof (branch `chore/2026-12-10-p1-visual-red-negative-proof`, created from the implementation branch, one commit that appends `echo "negative proof: forcing the Medusa visual step to fail"; exit 1` to the Medusa visual step's `run:` (after L1854), not to any test):

- Expected: `e2e / medusa-self-hosted` red, with the annotation `Medusa: visual suite failed. See the visual-failure-medusa artifact ...`.
- Expected: `e2e / visual` red, with `medusa: visual suite failed (see visual-failure-medusa artifact)`.
- Expected: `e2e / cal-self-hosted`, `e2e / documenso-self-hosted`, `e2e / twenty-self-hosted` green.
- Expected: the Medusa `visual-failure-medusa` artifact uploads.
- Do not merge the negative-proof PR. The owner decides what happens to it.

## 16. Commit plan

1. `docs(p1): plan the per-product visual red step`. Adds only `docs/plans/2026-12-10-p1-visual-red-per-product.md`.
2. `fix(ci): fail each product job when its own visual suite fails`. Adds `.github/workflows/e2e.yml` (four steps) and `docs/FRAMEWORK.md` (one sentence at L352).
3. `chore(p1): force the medusa visual step to fail for a negative proof` (negative-proof branch only). Adds one line to `.github/workflows/e2e.yml`, the Medusa visual step.

No trailers of any kind (AGENTS.md). Identity from `GIT_AUTHOR_*` / `GIT_COMMITTER_*`. Use `git add <path>`, never `-A`. Commit 3 is on the negative-proof branch only and is never merged.

## 17. Docs and ADR

- `docs/FRAMEWORK.md:352` (the `**Visual job (Phase 3):**` paragraph). Append this sentence to the end of the paragraph:
  "Each product job also ends with a step that fails the job when its own visual step failed, so that product's check (for example `e2e / medusa-self-hosted`) is red too."
- ADR: no new ADR. `docs/adr/0017-visual-baselines.md:59` and `docs/adr/0018-medusa-ci.md:56` describe the aggregator gate, which is unchanged. No ADR edit (settled): the `docs/FRAMEWORK.md` sentence only.

## 18. Will NOT do

- Will not raise any `timeout-minutes` (the stop condition).
- Will not change the `visual` gate job, job names, job outputs, or any existing step.
- Will not edit the ruleset, `p1-e2e.yml`, the visual specs, the harness or the product forks.
- Will not change `continue-on-error` on the visual steps.
- Will not merge the negative-proof PR.
- Will not open, merge or comment on any PR; the owner opens the PRs.

## 19. Open questions

None. Out-of-scope note for the batch backlog: the documenso probe-only path has job timeout 30 below the browsers cap 40 (`e2e.yml:852`, `p1-e2e.yml:36`). Pre-existing, not changed.
