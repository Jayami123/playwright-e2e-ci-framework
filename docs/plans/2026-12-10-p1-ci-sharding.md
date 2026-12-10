# P1 lane: should the product jobs shard their functional suites?

## Context

The product jobs in `.github/workflows/e2e.yml` run one functional suite each, on one self-hosted runner per product. Twenty already runs two Playwright workers. Lane C2 (`feat/2026-12-10-p1-parallel-workers`) moves Cal and Documenso to two workers. This lane asks whether a product should also be split into Playwright shards (`--shard=i/n`), with one runner per shard, and the blobs merged.

Answer in this plan: no product should be sharded now. The decision rule (section 3) is applied to the workflow critical path, measured from downloaded CI job data. Only Twenty passes it, and only on the nightly and matrix shape. On the push and pull request shape, which gates merges, it does not pass robustly. The cost of two shards for Twenty is about 220 s of extra runner time per run, and the gain depends on moving the visual suite out of the product job, which is a separate decision (section 12.4).

No workflow, config or test file is changed by this lane. This plan is the only file.

## 1. Header

- Repo: the owner's P1 repository, `playwright-e2e-ci-framework` (origin remote). The GitHub handle is left out because the repo rules file forbids personal names in files.
- Branch: `feat/2026-12-10-p1-ci-sharding`, created from `origin/feat/2026-12-10-p1-parallel-workers` (HEAD `cc40ac7` when the lane started). The branch therefore carries lane C2's commits up to its merge `cc40ac7`. This lane adds one commit.
- Status: analysis complete, decision "do not shard". Plan committed and pushed only after `npm run check` passes and the merges in section 14 succeed.
- Plan file: `docs/plans/2026-12-10-p1-ci-sharding.md`.
- Harness pin: `qa-portfolio-harness#v0.3.0` (unchanged by this lane).
- Data: downloaded CI job data for runs 46090560007, 46200528805, 46241653793, 46324228001, 46605357170, 46906424225, 47182448902, 47454628083, 47583834192, 47718402830, 47998132517, 48218510379 (GitHub jobs API output, every step with `started_at` and `completed_at`). Read only. No product, Playwright run, harness command or Docker command was run for this lane.
- Commit identity: the repo-local identity is used, as set on the lane's checkout. No trailers are added.

## 2. Probe findings

Section title kept from the parallel workers plan. Here the "probe" is the downloaded CI job data plus the local worker measurements from lane C2.

### 2.1 The CI data (12 runs)

| Run id      | Event    | Shape of the product jobs                        | Notes                                                                                  |
| ----------- | -------- | ------------------------------------------------ | -------------------------------------------------------------------------------------- |
| 46090560007 | schedule | matrix (nightly)                                 | `main`, `3fe2e03`                                                                      |
| 46200528805 | schedule | matrix (nightly)                                 | `main`, `3fe2e03`                                                                      |
| 46241653793 | push     | normal (plain functional step and visual suites) | `main`, `bab549f`. The only run with the plain functional steps and the visual suites  |
| 46324228001 | schedule | matrix                                           | `main`, `bab549f`                                                                      |
| 46605357170 | schedule | matrix                                           | `main`, `bab549f`                                                                      |
| 46906424225 | schedule | matrix                                           | Cal job failed in its browser install step (516 s, then failure). Other jobs succeeded |
| 47182448902 | schedule | matrix                                           | `main`, `bab549f`                                                                      |
| 47454628083 | schedule | matrix                                           | `main`, `bab549f`                                                                      |
| 47583834192 | schedule | matrix                                           | Cal Firefox matrix step failed (116 s). Chromium step succeeded                        |
| 47718402830 | schedule | matrix                                           | `main`, `bab549f`                                                                      |
| 47998132517 | schedule | matrix                                           | `main`, `bab549f`                                                                      |
| 48218510379 | schedule | matrix                                           | `main`, `bab549f`                                                                      |

Consequences for the numbers:

- Eleven of twelve runs are matrix runs. In them the visual steps are skipped (`requested=false` for matrix runs), and the functional step is the matrix one: `Run Cal E2E suite (matrix Chromium)` and `(matrix Firefox)`, `Run Documenso E2E suite (matrix Chromium)` and `(matrix Firefox)`, `Run Twenty E2E suite (nightly / matrix)`, `Run Medusa E2E suite (nightly / matrix)`.
- The matrix Chromium steps run the same project as the pull request functional steps, with the same command and the same worker count as the pull request step has today (Cal and Documenso: 1 worker before C2; Twenty: 2 workers, `e2e.yml:1450-1464`; Medusa: 1 worker). They are used as the functional-suite proxy for the shape of a matrix run.
- Only run 46241653793 has the plain functional steps (`Run Cal E2E suite`, `Run Documenso E2E suite`, `Run Twenty E2E suite`, `Run Medusa E2E suite`) and the visual suites. It is the only sample of the push and pull request shape, so every number for that shape rests on one run.
- The matrix Firefox step is nightly only. It is not in the PR path and is shown separately.

### 2.2 Per-step durations, all four product jobs

Each cell is the median and the maximum over the 12 runs where the job ran. A skipped step counts as 0 s. Times in seconds. "Harness up" is the harness start step. For Cal the harness start happens inside the functional step (see 2.4), so the Cal harness cell is 0.

| Category                                                                                                                                  | Cal (`cal-self-hosted`)                           | Documenso (`documenso-self-hosted`) | Twenty (`twenty-self-hosted`) | Medusa (`medusa-self-hosted`) |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------- | ----------------------------- | ----------------------------- |
| Runner setup (`Set up job`, visual decision, stubs, host mapping, Node record)                                                            | 2 / 5                                             | 2 / 5                               | 2 / 4                         | 2.5 / 5                       |
| Checkout (`actions/checkout`, fork checkout and HEAD verify, Documenso clone)                                                             | 6 / 10                                            | 11 / 18                             | 12.5 / 14                     | 3.5 / 6                       |
| npm ci and Node (`setup-p1` composite, which runs `npm ci`; Prisma, pnpm, product installs)                                               | 56.5 / 63                                         | 42 / 52                             | 40 / 50                       | 47 / 55                       |
| Browser install (`playwright-browsers` composite)                                                                                         | 30 / 516 (516 s in run 46906424225, which failed) | 48.5 / 65                           | 19.5 / 40                     | 26 / 46                       |
| Product checkout, build and cache restore or save (product caches, Prisma, Docker image cache, `.env` prep)                               | 29 / 39                                           | 10 / 12                             | 60.5 / 83                     | 9 / 11                        |
| Harness up (product start step; Documenso includes the limits-enforced start, the rate-limit project, the bypass start and the preflight) | 0 (inside functional step)                        | 215.5 / 281                         | 87 / 108                      | 38 / 43                       |
| Functional suite, Chromium (PR step or matrix step)                                                                                       | 312.5 / 336 (11 runs)                             | 71 / 92                             | 517 / 678                     | 44 / 57                       |
| Functional suite, Firefox (matrix only)                                                                                                   | 58 / 116 (10 runs)                                | 17.5 / 24 (11 runs)                 | 0                             | 0                             |
| Visual suite (incl. image pull and merge)                                                                                                 | 0 / 122 (push run only)                           | 0 / 121 (push run only)             | 0 / 388 (push run only)       | 0 / 185 (push run only)       |
| Uploads (`upload-artifact` steps)                                                                                                         | 6 / 9                                             | 5.5 / 10                            | 2 / 8                         | 4 / 6                         |
| Teardown (`harness down`)                                                                                                                 | 0 / 0                                             | 1 / 2                               | 2 / 3                         | 1 / 1                         |
| Post-suite (leak counts, log redaction, job summary, composite post steps, complete job)                                                  | 2 / 4                                             | 3 / 4                               | 2.5 / 4                       | 3 / 4                         |
| Job total                                                                                                                                 | 516 / 628                                         | 459.5 / 526                         | 756.5 / 1151                  | 193 / 375                     |

The Twenty job total of 1151 s and the visual cell of 388 s are both from run 46241653793.

### 2.3 Suite share and per-runner fixed cost (question 1)

The fixed cost is everything in the job except the functional suite step. It is what each shard would repeat: runner setup, checkout, npm ci, browser install, product build and cache, harness up, uploads, teardown. The table uses the eleven matrix-shape runs that succeeded (Cal: nine, see the note under the table). Per-run fixed cost is the job total minus the Chromium functional step, minus the Firefox matrix step, minus the visual step, and the table gives its median.

| Product   | Runs        | Fixed cost per runner F (median, s)                             | Suite step (median, s, workers today) | Job total (median, s) | Suite share of job         |
| --------- | ----------- | --------------------------------------------------------------- | ------------------------------------- | --------------------- | -------------------------- |
| Cal       | 9 (success) | 131 (excludes the harness start inside the suite step, see 2.4) | 313 (1 worker)                        | 450                   | 70%, upper bound (see 2.4) |
| Documenso | 11          | 363                                                             | 71 (1 worker)                         | 433                   | 16%                        |
| Twenty    | 11          | 220                                                             | 517 (2 workers)                       | 732                   | 71%                        |
| Medusa    | 11          | 139                                                             | 44 (1 worker)                         | 193                   | 23%                        |

Notes:

- Cal has nine successful matrix-shape runs. Runs 46906424225 (browser install failure) and 47583834192 (Firefox failure, Chromium step ran) are excluded, so the Cal fixed cost is from nine runs and the Cal suite median is from eleven.
- Documenso has the largest fixed cost. Its harness start is the limits-enforced start (median 189 s) and the rate-limit bypass start (median 20 s), plus the rate-limit project. A second shard would pay all of it again.
- Each per-run fixed cost is a median of differences, so it does not add up exactly to the medians in the other columns.

### 2.4 The Cal suite step includes the harness start

The Cal functional step does not set `P1_PLAYWRIGHT_HARNESS: "0"`, so global setup starts the Cal harness inside the step. The workflow says so: `e2e.yml:423-424` reads "Harness up() owns Postgres, seed, tRPC types, and next build." The CI data cannot split the Cal step into harness start and test time.

An estimate, not a measurement: the Documenso Chromium step in CI runs at 71 s against 98 s locally at one worker (ratio 0.72). Applying the same ratio to the local Cal probe (85 s at one worker) gives a Cal test time in CI of about 61 s. The rest of the 313 s median step (about 250 s) would then be harness start. This is the sensitivity case in section 2.6 (case H). The best case for sharding (case 0) treats the whole step as test time.

### 2.5 Local worker numbers used for the change from one to two workers

From the lane brief and the parallel workers plan (section 2.1 of that plan): Cal 85.3 s to 73.0 s, Documenso 98.0 s to 57.7 s (the brief rounds to 98 and 58), Twenty 773.7 s to 591.7 s (already two workers in CI), Medusa 69.3 s to 55.0 s (Medusa stays at one worker). These are local probe means, on a 4 CPU machine. They are used only to scale the CI suite step to the C2 worker count.

Scaled CI suite times at the C2 worker count (median):

- Cal: 313 s times 73/85 = 269 s.
- Documenso: 71 s times 58/98 = 42 s.
- Twenty: 517 s (already two workers).
- Medusa: 44 s (one worker, unchanged).

### 2.6 Wall time with 1, 2 and 4 shards, and the workflow critical path

Model: job time = F + S / n, where S is the scaled suite time at the C2 worker count and F is the fixed cost per runner. Every shard pays F. The workflow's wall time for the functional jobs is the slowest product job, because the product jobs run in parallel. Medusa is not sharded in any case here, and its line shows its own n=2 figure for comparison only.

Matrix shape (median, 11 or 9 runs; no visual suite; seconds):

| Product   | Today (median job total) | C2 (predicted, no shard)                | 2 shards        | 4 shards        |
| --------- | ------------------------ | --------------------------------------- | --------------- | --------------- |
| Cal       | 450                      | 400 (131 + 269)                         | 265 (131 + 135) | 198 (131 + 67)  |
| Documenso | 433                      | 405 (363 + 42)                          | 384 (363 + 21)  | 374 (363 + 11)  |
| Twenty    | 732                      | 732 (measured; C2 changes nothing here) | 479 (220 + 259) | 349 (220 + 129) |
| Medusa    | 193                      | 193                                     | 161 (139 + 22)  | 150 (139 + 11)  |

Workflow critical path, matrix shape:

- Today: 732 s (Twenty).
- C2: 732 s (Twenty). C2 saves time on Cal and Documenso, but Twenty stays the slowest job.
- Twenty with 2 shards: max(479, 400, 405, 193) = 479 s. Cut from C2: 253 s, about 4.2 minutes.
- Cal with 2 shards alone: critical path stays at 732 s (Twenty). Cut: 0.
- Documenso with 2 shards alone: critical path stays at 732 s. Cut: 0.

Case H for Cal (about 250 s of harness start inside the step, section 2.4): Cal fixed cost becomes about 381 s per shard, C2 job time about 434 s, two shards about 408 s. It is still not on the critical path, so the cut is 0. Sharding Cal in case H makes the Cal job longer than C2 only by extra shard cost, so it is not recommended in either case.

Push and pull request shape (run 46241653793, the only sample, with the visual suites; seconds). Product jobs with the visual suite in them:

| Product   | Measured job (s) | F   | Suite (plain step, C2-scaled) | Visual | C2 serial (no shard) | Visual split, no shard | 2 shards, visual in final job | 2 shards, visual in shard 1 | 2 shards + visual job + merge (60 s estimate) |
| --------- | ---------------- | --- | ----------------------------- | ------ | -------------------- | ---------------------- | ----------------------------- | --------------------------- | --------------------------------------------- |
| Twenty    | 1151             | 246 | 517                           | 388    | 1151                 | 763                    | 1138                          | 952                         | 694                                           |
| Cal       | 520              | 152 | 211                           | 122    | 485                  | 363                    | 532                           | 440                         | 334                                           |
| Documenso | 470              | 282 | 40                            | 121    | 443                  | 403                    | 705                           | 483                         | 463                                           |
| Medusa    | 375              | 133 | 57                            | 185    | 375                  | 318                    | 480                           | 406                         | 378                                           |

Column definitions:

- "C2 serial": today's job shape with the C2 worker count; visual runs after the functional suite in the same job.
- "Visual split, no shard": the visual suite moved to its own job in parallel with the functional job, each job with its own F. The job time is max(F + S, F + V).
- "2 shards, visual in final job": the shards run in parallel, then the final job (which keeps the product's F, because it runs its own stack for visual) runs visual after them. Serial, so it adds F twice.
- "2 shards, visual in shard 1": shard 1 also runs visual; the final job only merges. Merge job time is an estimate (60 s: checkout, Node and `npm ci` at about 40 to 50 s in the data, merge, upload).
- "2 shards + visual job + merge": shards in parallel with a separate visual job, then merge (60 s estimate).

Workflow critical path, push shape:

- Today (C2): 1151 s (Twenty).
- Twenty with 2 shards, visual in final job: 1138 s. Cut 13 s.
- Twenty with 2 shards, visual in shard 1: 952 s. Cut 199 s, about 3.3 minutes. The cut falls to about 2.8 minutes if the merge job takes 90 s instead of 60 s.
- Twenty with 2 shards plus a separate visual job: 694 s. Cut 457 s. But a separate visual job without sharding gives 763 s, so the increment that sharding adds is 69 s, about 1.2 minutes.

### 2.7 Runner-minute cost (question 3, the arithmetic)

Extra runner time per run is (n − 1) times F for each sharded product, because each shard pays F once and the suite time S is split, not repeated. Matrix shape, median:

| Product      | Extra runner time per run, 2 shards             | 4 shards          |
| ------------ | ----------------------------------------------- | ----------------- |
| Twenty       | +220 s (+3.7 min, about +30% of Twenty's 732 s) | +660 s (+11 min)  |
| Cal (case 0) | +131 s (+2.2 min)                               | +393 s (+6.6 min) |
| Cal (case H) | +381 s (+6.4 min)                               | +1143 s (+19 min) |
| Documenso    | +363 s (+6.1 min)                               | +1089 s (+18 min) |

Medusa is not sharded. The four product jobs today add up to 1808 s per matrix run (30 min). With Twenty at two shards and the rest at C2 the sum is 1955 s (32.6 min) against 1730 s (28.8 min) for C2 with no shards.

### 2.8 The existing cal-chromium four-shard matrix (question 4)

The job `cal-chromium` (`e2e.yml:199-233`) is the existing sharding pattern. It is the template for any sharding here.

- Trigger: `needs: [structural]`, and `if: needs.structural.outputs.has_live_url == 'true'`. It runs only when the `CAL_E2E_BASE_URL` secret is set, which is the live-Cal path. On that path `cal-self-hosted` is skipped (`e2e.yml:275`). In the 12 runs above it was skipped every time.
- Matrix: `shard: [1, 2, 3, 4]`, `fail-fast: false`, `timeout-minutes: 60`.
- Step: `npx playwright test --project=cal-chromium --shard=${{ matrix.shard }}/4`. No `PW_WORKERS` (one worker, the config default). No `P1_PW_REPORT_ID`.
- Blob name: Playwright names the zip itself, because `P1_PW_REPORT_ID` is unset. The name comes from `_defaultReportName` in `node_modules/playwright/lib/runner/index.js` (Playwright 1.64.1): `report`, then the command hash if any, then the shard number padded to the width of the total. So the four zips are `report-<hash>-1.zip` to `report-<hash>-4.zip`, unique per shard. The `merge-multiple` download does not overwrite them.
- Upload: `actions/upload-artifact` as `blob-report-${{ matrix.shard }}` from `blob-report`, `retention-days: 3`, `if-no-files-found: ignore`.
- Merge job `merge-reports` (`e2e.yml:235-267`): `needs: [structural, cal-chromium]`, `if: !cancelled() && has_live_url == 'true'`. It downloads `blob-report-*` with `merge-multiple: true` into `all-blob-reports`, runs `npx playwright merge-reports --config playwright.merge.config.ts ./all-blob-reports`, writes the job summary from `test-results/results.json` (`timeout-minutes: 2`), and uploads `playwright-report` for 14 days.
- Gap to avoid copying: the merge job does not check that all four blobs arrived. A missing shard gives a partial merged report without an error. A sharded product should assert the expected blob count before merging.

### 2.9 Allure and pages-build (what consumes the blobs)

Main has the Allure report from commits `87eb02e` (#68, publish an Allure report on GitHub Pages), `d2ecd72` (#69, README link) and `5a41ec1` (#70, nightly Allure). All three are in `origin/main`.

Verified in the repo:

- `p1-e2e.yml` `pages-build` (`:156-248`) runs on `main` pushes and on nightly runs. It downloads every artifact matching `blob-*` into `all-blobs`, checks that no zip name repeats (`find all-blobs -name '*.zip'`, fails on a duplicate), copies the zips into `blob-reports/`, and runs `npx playwright merge-reports --config playwright.merge.config.ts ./blob-reports`.
- `playwright.merge.config.ts` has three reporters: `html`, `json` (to `test-results/results.json` unless `P1_PW_REPORT_ID` is set) and `allure-playwright` (to `allure-results`). Allure is therefore written from the merged blobs, not from any per-job report.
- `scripts/allure-enrich.mts` reads the merged JSON (`resolvePlaywrightJsonReportFile()`, default `test-results/results.json`) to join runtime annotations (known issues, links), then `allure generate` builds the report. The site scan (`scripts/scan-report-secrets.mts site test-results/results.json`) reads the same file.
- ADR 0020 (`docs/adr/0020-nightly-report-on-pages.md:10,16`) records the rule that matters for sharding: a blob zip name must be unique across all artifacts, and a product job that sets `P1_PW_REPORT_ID` gets `report-<id>.zip`.

What this means for sharding:

- Allure and the Pages report are transparent to sharding if every shard uploads its blob with a unique artifact name matching `blob-*`, every zip name is unique, and the merged set is complete.
- `P1_PW_REPORT_ID` replaces the zip name with `report-<id>.zip` and drops the shard number (`playwright.config.ts:155-156,196-199`, `src/core/playwright-json-summary.ts:38-44`). A sharded product that sets one shared id would collide, and pages-build would fail on the duplicate check. Each shard must set its own id, for example `cal-shard-1-of-2`.
- Per-shard JSON summaries (`write-ci-job-summary.mts`) show only that shard's counts. The job summary of a sharded product must be written by the final merge job from the merged `results.json`.

### 2.10 Other facts that bear on sharding

- Run 46906424225: the Cal browser install step ran for 516 s and failed, so the Cal job failed before its suite. Every shard would run its own install, so a stuck mirror would hit every shard. The install step's cap is `playwright_browsers_timeout_minutes` (40, `p1-e2e.yml:34`); it is not changed here.
- Twenty: `tests/twenty/fixture/self.spec.ts:31-35` skips the time zone restore test on worker indexes other than 0 when `workers > 1`. `src/products/twenty/fixtures/index.ts:145-163` builds the QA fixture's API session from the seeded UI member and writes that member's time zone. ADR 0014:22 says only the serial Jane time zone file and this restore test write member time zone at two workers. Each Twenty shard would have its own database and seeded member, so these writes stay inside one database.
- Cal: `src/products/cal/fixtures.ts:213-218` seeds each worker with `baseSeed + parallelIndex`. Each shard runs its own Cal server and database on its own runner, so seeds from different shards never share a database.
- Documenso: the leak gate (`e2e.yml`, "Count Documenso QA leaks") reads the database of the runner it runs on. In a sharded design it would run inside each shard, not once in the final job.

## 3. Resolved decisions

1. Decision: do not shard any product in this lane. The decision rule (below) is not met on the gating path for any product.
2. Rule used: shard a product only if two shards cut the workflow critical path by at least 3 minutes at the median, and the shards stay within the job timeouts without a timeout being raised.
3. Cal, Documenso and Medusa: the critical path is Twenty's job, so sharding these three changes the workflow critical path by 0 minutes in the matrix shape and in the push shape. Not met.
4. Twenty: matrix shape, the median critical path falls from 732 s to 479 s (4.2 minutes), so the rule is met. Push shape (the gating path, one sample): sharding with visual in the final job cuts 13 s; with visual in shard 1 it cuts 3.3 minutes, but that depends on a 60 s merge estimate and puts the visual suite in one shard; with a separate visual job the increment from sharding is 1.2 minutes. Not met robustly on the gating path. Not sharded.
5. Cost, which the rule does not weigh but the decision does: Twenty with two shards adds 220 s of runner time per run (+30%), plus a second Twenty stack, image load and merge job per run.
6. No existing timeout is changed. No caps are added. C2's changes are not touched.
7. If sharding is chosen later, each shard sets its own `P1_PW_REPORT_ID` (section 2.9), each shard runs its own leak gate, and the final job writes the summary from the merged JSON and asserts the blob count (section 2.8).

Alternatives considered and rejected:

- **Shard Cal and Documenso with two shards.** Rejected. Zero critical-path gain, +131 s (Cal) or +363 s (Documenso) of runner time per run, and Documenso pays a 215 s harness start per shard.
- **Four shards for Twenty.** Not recommended. The critical path falls to 405 s (the Documenso C2 time), a 5.5-minute cut, but each shard pays 220 s of fixed cost, so runner time rises from 732 s to 1397 s per run. Two shards is the level the rule was written for.
- **Shard Medusa.** Not in scope and not useful: Medusa is not on the critical path, and its race cases (ADR 0018) must stay on one server.
- **Visual suite in the final job after the shards.** Rejected. It adds a second F serially, so Twenty's push shape goes from 1151 s to 1138 s, and Cal and Documenso get slower.
- **Shard only the nightly matrix steps.** Rejected for this lane. It passes the numbers but the nightly run is not the merge gate, and the choice would make the nightly and pull request shapes differ.
- **Move the visual suite into its own job (no sharding).** Not decided here. It is the larger lever on the push shape (1151 s to 763 s for Twenty, one sample), and it changes the `visual` aggregator wiring. It is the first question for the owner (section 19).

## 4. Goal and scope

Goal: decide, with numbers, whether splitting any product's functional suite into Playwright shards would cut the workflow's critical path enough to justify its runner-minute and state costs. No CI change is made.

In scope: the four product jobs in `.github/workflows/e2e.yml` (Cal `:269`, Documenso `:759`, Twenty `:1300`, Medusa `:1703`), the reusable-call `e2e` job in `p1-e2e.yml`, the `visual` aggregator (`e2e.yml:2070`), `cal-chromium` and `merge-reports` (`e2e.yml:199-267`), `pages-build` (`p1-e2e.yml:156-248`), and this plan file.

Out of scope: every workflow and config edit; any Playwright, harness, Docker or product run; the C2 changes; timeouts; Medusa's worker count; the Allure configuration.

## 5. Test-case mapping

n/a: this lane adds and changes no test cases.

## 6. Extra cases

n/a: no extra cases.

## 7. Architecture (every file touched)

| File                                      | Change     | Commit | Status |
| ----------------------------------------- | ---------- | ------ | ------ |
| `docs/plans/2026-12-10-p1-ci-sharding.md` | This plan. | 1      | done   |

Not touched: `.github/workflows/e2e.yml`, `.github/workflows/p1-e2e.yml`, `playwright.config.ts`, `playwright.merge.config.ts`, `package.json`, `docs/adr/*`, `docs/FRAMEWORK.md`, `README.md`, the tests, the harness, the product forks, `node_modules`.

What a sharded design would touch, for the owner's reference (not done): `e2e.yml` (each product job split into a shard job plus a final merge job that keeps the required check name, the visual step moved or kept, `P1_PW_REPORT_ID` per shard, `blob-functional-<product>-<shard>` uploads on main, a blob count assertion); no change to `p1-e2e.yml` or `pages-build`, because `blob-*` already matches.

## 8. Locators

n/a: no UI locators.

## 9. Oracle design

- Positive check (decision rule): critical path of the workflow, median, cut by two shards, at least 3 minutes. Computed in section 2.6 for both shapes.
- Negative check (safety): every shard's blob zip name is unique, and the merged set is complete. Not applicable until a design exists.
- Sensitivity: Cal case H (section 2.4), the merge job estimate of 60 s (2.6: 90 s cuts the Twenty gain to 2.8 minutes), and the single push-shape sample.
- What would change the decision: a second push-shape run with the visual suites (the Twenty push-shape cut under the in-shard-1 design is close to the threshold), or a measured merge job time.

## 10. Test data, isolation, cleanup and leak check

- Isolation: each shard runs on its own GitHub-hosted runner (`ubuntu-24.04`, `e2e.yml` `runs-on` lines), so each shard has its own database, Cal server, Twenty stack and Documenso instance. Shards share no state.
- Twenty seeded admin: the seeded member's time zone is written only by the serial Jane file and the restore test on worker 0 (ADR 0014:22). Each shard's database is fresh, so the writes stay inside that shard. No cross-shard write exists.
- Cal: seeds are per worker (`src/products/cal/fixtures.ts:213-218`). Each shard has its own database, so identical seeds across shards are not a collision.
- Documenso: the leak gate counts the database of the runner it runs on. Each shard would need its own gate (section 2.10). The orphan ceiling (100, `scripts/count-documenso-qa-leaks.mts:12`) applies per database, so per-shard counts are smaller than one database's counts.
- Medusa: race cases X04 and X05 (ADR 0018) must stay on one server. Playwright keeps a file's tests together by default, so a file-level split would keep them together; this was not checked on the branch.
- No secret is added. No value is written to a file, a log or a commit.

## 11. Known-bug handling

No new known-bug handling. Expected failures keep their annotations.

## 12. CI job design

### 12.1 Edits in this lane

None. The workflow is unchanged, so no step is added and no timeout is set or raised.

### 12.2 Timeouts today, and the caps a sharded design would need

Current caps (unchanged):

- Cal: job `timeout-minutes` 90 (`e2e.yml:273`, input default). Cal functional step: none today (C2 sets 16 on the PR functional step, `e2e.yml:409-411`).
- Documenso: job 90 (`e2e.yml:763`, `p1-e2e.yml:36` on pull request, 30 on probe-only dispatch). Functional step: 12 (C2, `e2e.yml:959-963`).
- Twenty: job 60 (`e2e.yml:1304`, input default); functional step: none.
- Medusa: job 60 (`e2e.yml:1707`, input default); functional step: none.

Caps a sharded design would need (not applied). Rule: `timeout-minutes` = ceil(longest real duration in minutes) + 10. Longest real durations from the data:

- Twenty shard functional step: half the longest Twenty suite (678 s / 2 = 339 s, so 6 + 10 = 16). Shard job sum: browsers 40 + functional 16 + summary 2 = 58, against the existing 60. No raise needed, but the margin is 2 minutes.
- Cal shard functional step: the whole Cal step still includes the harness start (case H), so the longest is about 336 s, not half. Cap 16. Shard job sum: 40 + 16 + 2 = 58 against 90.
- Documenso shard functional step: 92 s / 2 = 46 s, so 1 + 10 = 11. Shard job sum: 40 + 11 + 2 = 53 against 90 (pull request path).
- Final merge job: no product stack. Cap 10 (the `merge-reports` job uses 10 today, `e2e.yml:240`). Actual merge time is not measured.

The check in the rule: the sum of caps on each job's path is at most its job timeout. Every sum above passes, but the Twenty margin is 2 minutes.

### 12.3 Adjustments to the design

Not applicable: no design is adopted.

### 12.4 HARD STOP candidates (owner decisions, not in this lane)

1. Visual suite placement. On the push shape the visual suite is the largest single cost of the Twenty job (388 s of 1151 s). Moving it into its own job in parallel with the functional job, with no sharding, gives 763 s for Twenty, a 6.5-minute cut on one sample. Cal (363 s), Documenso (403 s) and Medusa (318 s) also gain or stay level. This changes the `visual` aggregator's inputs and each product job's outputs (`steps.visual.outcome`). Owner decision. Needs at least one more push-shape run to confirm.
2. Twenty sharding for the nightly shape only. Passes the rule on the nightly shape (4.2-minute cut). Not recommended while the gate is the push shape. Owner decision if the nightly path is the one they care about.
3. Documenso harness start. Its fixed cost (363 s) is the largest, and the limits-enforced start alone is about 190 s. That is not a sharding question, but any future sharding gets worse with it. Not in this lane.

## 13. Risks and unknowns (each with a probe)

1. **One push-shape sample.** The gating shape is measured once (run 46241653793). Probe: one more push run with visual on, from the same branch, and the same numbers read from the jobs API.
2. **Cal harness start inside the suite step.** The split is an estimate (2.4). Probe: a timing step around `npm run test:cal` on a separate branch, or the Cal global setup log lines, read from the job log. Not run here.
3. **Merge job time.** The 60 s figure is an estimate. Probe: time a merge-only job on a branch that does nothing else.
4. **Shard balance.** Playwright's `--shard` balances by test count and file group, not by duration. Probe: per-shard duration from a dry run. Not run here.
5. **Install hang.** Run 46906424225 had a 516 s browser install failure in Cal. Sharding multiplies install exposure by n. Probe: count install failures across the next 20 runs. Not run here.
6. **Twenty stack per shard.** Each shard pays the Docker image load (about 30 s) and the first-boot compose and seed (about 90 s). Measured in the data, not in a sharded run.
7. **Medusa race cases.** Not touched in this lane. A sharded Medusa would need a check that X04 and X05 land in one shard.
8. **Leak gates per shard.** A sharded design needs one leak gate per shard database. Not implemented.
9. **Failure handling.** Run 47583834192 shows a Firefox matrix failure with a passing Chromium step. A sharded design with a missing shard would hide a failed shard unless the final job asserts the blob count (section 2.8).

## 14. Build steps

1. Confirm the branch and its base: `feat/2026-12-10-p1-ci-sharding` from `origin/feat/2026-12-10-p1-parallel-workers`.
2. Write this plan file (the only file changed).
3. Run `npm run check` (lint, Prettier check, typecheck and actionlint). It must exit 0. It runs no Playwright.
4. Commit: `git add docs/plans/2026-12-10-p1-ci-sharding.md`, then `git commit -m "docs(plans): record the ci sharding measurements and decision"`. No trailers.
5. Merge `origin/main` and the parallel workers branch as in section 15.
6. Run `npm run check` again.
7. Check the commit identities and trailers (section 15).
8. Push `feat/2026-12-10-p1-ci-sharding` with upstream. No force. One retry on a network error only.

## 15. Verification plan

Local checks:

- `npm run check` exits 0 after the commit (step 3) and after the merges (step 6).
- Numbers: recomputed from the downloaded CI job data for runs listed in section 1. Not re-downloaded for this plan.

Merges (no rebase, no amend, no force):

- `git fetch origin && git merge origin/main && git merge origin/feat/2026-12-10-p1-parallel-workers`. On a conflict: abort and report.

Log checks, run after the merges:

- `git log --format='%an <%ae> | %cn <%ce> | %s' origin/main..HEAD`
- A trailer grep over `git log --format=%B origin/main..HEAD` for co-authored, signed-off, assistant and generated lines. It prints `clean` when none are found.

Push:

- `git push -u origin feat/2026-12-10-p1-ci-sharding`. Retry once only on a network error. Never force.

After the owner has pushed (not run here): re-run the numbers in section 2.2 on the new runs and check whether the push-shape Twenty job is still above 1000 s. That is the trigger for the visual split question.

## 16. Commit plan

1. `docs(plans): record the ci sharding measurements and decision`. Adds `docs/plans/2026-12-10-p1-ci-sharding.md`. No trailers of any kind (no co-author, signed-off, generated-by or session lines). The repo-local identity is used. No force-push.

No other commit: no workflow, config or test change, and no ADR change.

## 17. Docs and ADR

- `docs/adr/0016-twenty-ci.md:51` says sharding is a backlog item that could win back Twenty's time. This plan records that sharding is not worth it yet, on the numbers above. The ADR is not edited in this lane.
- `docs/adr/0020-nightly-report-on-pages.md` is the rule for blob names (section 2.9). Unchanged.
- `docs/adr/0019-allure-report.md` describes how Allure is written from the merged blobs (section 2.9). Unchanged.
- `docs/FRAMEWORK.md`, `README.md`, `.env.example`: no change needed.
- If the owner moves the visual suite (section 12.4), that change needs an ADR of its own, since it changes the `visual` aggregator contract in ADR 0017 and ADR 0018.

## 18. Will NOT do

- Will not shard any product in this lane.
- Will not change `.github/workflows/e2e.yml`, `p1-e2e.yml`, `playwright.config.ts`, `playwright.merge.config.ts`, any test, any fixture or any ADR.
- Will not raise, lower or add any `timeout-minutes` value.
- Will not run Playwright, the harness, Docker, or any product, and will not start or stop a product.
- Will not push a sharded design, and will not open or merge a pull request.
- Will not write the downloaded CI data, or any local file path, into the repository.
- Will not add any trailer to a commit.

## 19. Open questions

1. **Visual suite placement (owner).** On the push shape the visual suite is 388 s of Twenty's 1151 s. Moving it to its own parallel job would cut about 6.5 minutes on one sample, more than any sharding. Should a separate lane measure one more push run and design that split?
2. **Gating shape for the rule (owner).** The rule was applied to both shapes. It passes for Twenty only on the nightly shape. Should the rule use the push shape only, since that is the merge gate? This plan assumes yes.
3. **Cal harness start (owner or follow-up).** How much of the Cal suite step is harness start? The answer decides whether Cal's fixed cost is 131 s or about 381 s (section 2.4). A timing step would settle it.
4. **Merge job time (follow-up).** The 60 s estimate drives the Twenty shard-1 result (3.3 minutes at 60 s, 2.8 at 90 s). A measured merge job would settle it.
5. **Re-measure after the next push run (follow-up).** One push run is a single sample. Two or three would give a median for the gating shape.
