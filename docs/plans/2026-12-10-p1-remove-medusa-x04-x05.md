# P1 lane D1: remove Medusa X04/X05 (moved to P6)

## Context

P1 runs two Medusa races as expected failures: `P1-MED-FW-X04` (concurrent double cancel, MED-F-02) and `P1-MED-FW-X05` (concurrent cancel and fulfil, MED-F-01). Both live in `tests/medusa/api/races.spec.ts`. The same two races now run in the P6 load and concurrency suite, so P1 keeps a duplicate. This plan removes the P1 copies and recounts the numbers that the landing page and the framework doc quote. The removal was ruled by the owner's backlog (updated 23 Oct 2026).

Facts from this session are marked with the command that produced them. Anything not checked here is marked **not verified**.

## 1. Header

- Repo: `Jayami123/playwright-e2e-ci-framework` (P1, Web E2E & CI).
- Branch: `chore/2026-12-10-p1-remove-medusa-x04-x05`, created from `origin/fix/2026-12-10-p1-npm-audit-cross-spawn` in the worktree `/home/user/wt-d`.
- Base, lane A head: `e4a8ad9106d50a2efb545245651fe8fa0b4bc5c1` (`fix(deps): bump cross-spawn to 7.1.2 in the lockfile`), checked with `git rev-parse HEAD`.
- Main: `bab549fea03bfcd90be098542a7d62f3e2b499e2` (PR #63 merge), checked with `git rev-parse origin/main`.
- Harness: `qa-portfolio-harness` `v0.3.0` (`node -p require(.../package.json).version` = `0.3.0`).
- Medusa fork: `f677db438f27294fc50e4c7c6612e71ff38eeff5` (`MEDUSA_REF` in `.github/workflows/e2e.yml` line 82).
- Plan path: `docs/plans/2026-12-10-p1-remove-medusa-x04-x05.md`.
- Status: probed, planned and approved with corrections (2026-12-10). Built on the branch in this worktree. The lane agent pushes the branch; the owner opens the PR.

## 2. Probe findings

### 2.1 Spec counts reproduced on the base

Command (from the worktree root, `git grep` over tracked spec files, excluding `tests/unit/`):

```
git ls-files 'tests/**/*.spec.ts' | grep -v '^tests/unit/' | wc -l                       -> 58
git grep -hE '^\s*test\(' -- 'tests/*.spec.ts' ':!tests/unit' | wc -l                     -> 151
git grep -hE 'test\.fail\(' -- 'tests/*.spec.ts' ':!tests/unit' | wc -l                   -> 32
git grep -hE 'test\.skip\(' -- 'tests/*.spec.ts' ':!tests/unit' | wc -l                   -> 1
```

151 + 32 + 1 = 184, which is the README count. The 32 is the known-defect count (every `test.fail(` line). The `races.spec.ts` file holds 2 `test(` lines and 2 `test.fail(` lines, so the two X04/X05 declarations are part of the 151 and the 32. The regex `^\s*test\(` does not match `test.describe(` or `test.step(`, so those are not counted.

The same commands with `':!tests/medusa/api/races.spec.ts'` added, run on the base as a prediction, give 149 / 30 / 1 = 180 and 57 files. These are predictions. They are confirmed only after the removal by running the same commands again (section 15).

### 2.2 Reference scan

Command: `git grep -n -E 'races|X04|X05|MED-F-01|MED-F-02|DOUBLE_CANCEL|CANCEL_FULFIL|MEDUSA_RACE' -- src tests docs/FRAMEWORK.md docs/observations README.md scripts .github ':!docs/plans'`, plus the wider scan `git grep -n -E 'MED-F-0[12]|P1-MED-FW-X0[45]|\b184\b|known-defect'` over the whole tree, minus `docs/plans`.

| Hit                                                                                                                             | Decision                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `tests/medusa/api/races.spec.ts` (all)                                                                                          | Delete the file.                                                                                                        |
| `src/products/medusa/races.ts` (all)                                                                                            | Delete the file. Imported only by `races.spec.ts` and `tests/unit/medusa-races.spec.ts`.                                |
| `tests/unit/medusa-races.spec.ts`                                                                                               | Delete the file. It tests only `races.ts` (9 unit tests, listed in 2.4).                                                |
| `src/products/medusa/known-issues.ts` lines 1-2 (`MED_FW_X04_DOUBLE_CANCEL_ISSUE`) and 11-12 (`MED_FW_X05_CANCEL_FULFIL_ISSUE`) | Delete both constants. Their only users are `races.spec.ts`. The other constants (`MED_X06`, `X07`, `X08`, `X13`) stay. |
| `docs/observations/medusa-known-issues.md` (lines 3, 7, 15, 27 and the `## Tests` section)                                      | Keep the bug facts. Add a dated 2026-12-10 line and point to P6. Rewrite the `## Tests` paragraph.                      |
| `docs/FRAMEWORK.md` line 21 (batch 1 status)                                                                                    | Add a dated 2026-12-10 note. Keep the history.                                                                          |
| `docs/FRAMEWORK.md` line 23 (batch 2: "still 11 tests")                                                                         | Add a dated note that the count is 9 since 2026-12-10.                                                                  |
| `docs/FRAMEWORK.md` line 63 (`X04..X05 races`)                                                                                  | Remove the `X04..X05 races` part.                                                                                       |
| `docs/FRAMEWORK.md` lines 232-233 (table rows)                                                                                  | Delete the two rows.                                                                                                    |
| `docs/FRAMEWORK.md` line 331 (`Medusa FW-001..005 and X01..X05`)                                                                | Change to `X01..X03`, with "X04 and X05 moved to P6 on 2026-12-10".                                                     |
| `README.md` line 7 ("184 ... 32")                                                                                               | Recount: 180 and 30 (section 5 and 15).                                                                                 |
| `README.md` line 12 (`10 fresh orders every run`)                                                                               | Reword; the 10 rounds were P1 only. See section 3.                                                                      |
| `docs/adr/0018-medusa-ci.md` lines 8 and 48                                                                                     | Keep the Context (historical). Add one dated amendment bullet under Consequences.                                       |
| `scripts/prepare-pages-report.mts` line 4 and 38                                                                                | No change. The only hits are the words "traces" and "trace"-related, not races.                                         |
| `.github/pull_request_template.md` line 43                                                                                      | No change. Hit is "storageState" text.                                                                                  |
| `src/products/medusa/fixtures.ts`, `names.ts`, `tests/medusa/visual/network-states.visual.spec.ts` line 206                     | No change. "race" there is a name token, not the races module.                                                          |
| `docs/observations/twenty-known-issues.md`, `documenso-*.md`, `cal-*`, `src/products/twenty/*`, `src/products/documenso/*`      | No change. These are other products' X04/X05 IDs.                                                                       |
| `docs/adr/0018` ("X01..X05" in Context) and `docs/FRAMEWORK.md` line 21                                                         | Keep as history; see the amendments in section 17.                                                                      |

Only the files above change. Scripts, `.github`, `package.json`, `playwright.config.ts` and the leak gate need no change (see 2.5).

### 2.3 Live probe through the harness

Setup: `export PATH="/usr/local/bin:$PATH"`, then `set -a; . ./.env; set +a` (variable names only are listed in `.env`; no values printed).

1. `node node_modules/qa-portfolio-harness/scripts/up.mjs medusa` run with the worktree as cwd failed in `assertToolchain`:
   `Medusa needs pnpm 10.11.1 or newer ... pnpm --version failed: This project is configured to use npm because /home/user/wt-d/package.json has a "packageManager" field`.
   pnpm refuses to run in a directory whose `package.json` declares npm. `docs/cloud-environments.md` (lines 115-117) runs pnpm from `/` for this reason. Running `up.mjs` from `/` with the absolute script path worked: `Medusa storefront GET /dk returned HTTP 200` and `UP_EXIT=0`. The worktree is not changed by this.
2. `npm run test:medusa -- --grep "P1-MED-FW-X0[45]" --output=/tmp/claude-0/s/800822505832/scratchpad/d1-probe` (the npm script is `playwright test --project=medusa-chromium`; `--output` is a Playwright flag and the scratchpad path is the session scratchpad):

```
Running 3 tests using 1 worker
  ✓  1 [medusa-setup] › tests/setup/medusa.setup.ts:8:1 › API login writes reusable Medusa admin storageState @medusa @setup (2.6s)
  ✘  2 [medusa-chromium] › tests/medusa/api/races.spec.ts:28:3 › Medusa order races › P1-MED-FW-X04 Concurrent double cancel is rejected once @medusa @api @race (22.4s)
  ✘  3 [medusa-chromium] › tests/medusa/api/races.spec.ts:89:3 › Medusa order races › P1-MED-FW-X05 Concurrent cancel and fulfil do not both succeed @medusa @api @race (19.4s)
  3 passed (1.0m)
TEST_EXIT=0
```

The two `✘` marks are the expected failures of `test.fail`. Playwright counts them in "3 passed". The failure text in each `error-context.md` is the strict assertion, not a working-path assertion:

- X04: `Error: rounds where both cancels won or a change dangled`, diff `- Expected - 1`, `+ Received + 8`.
- X05: `Error: rounds left canceled with an open fulfillment`, diff `- Expected - 1`, `+ Received + 12`.
  So both races reproduced in at least one of the 10 rounds, and both `test.fail` guards held (expected failures, no unexpected pass).

3. `node /home/user/wt-d/node_modules/qa-portfolio-harness/scripts/down.mjs medusa` (from `/`): `Medusa backend stopped and compose stack torn down (volumes kept).` `DOWN_EXIT=0`.

Full baseline (all 11 medusa-chromium tests, two expected failures) is not run here. It is part of the build verification (section 15).

### 2.4 Test counts before the removal

| Command                             | Result                                                                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm run test:medusa -- --list`     | `Total: 11 tests in 6 files` (setup, X01-X05, FW-001..005 minus the one listed in the file, see below)               |
| `npm test -- --list` (unit project) | `Total: 267 tests in 36 files`; 9 of them are `unit/medusa-races.spec.ts` (lines 37, 41, 45, 49, 55, 61, 65, 70, 83) |

The medusa list is: setup (1), `contract.spec.ts` X01-X03 (3), `races.spec.ts` X04-X05 (2), `journeys/auth.spec.ts` FW-001 and FW-005 (2), `journeys/orders.spec.ts` FW-003 and FW-004 (2), `journeys/products.spec.ts` FW-002 (1). That is 11.

### 2.5 CI and scripts

- `git grep -n '@race\|races\.spec\|races' -- .github scripts package.json playwright.config.ts` returned no hit for races or the `@race` tag. The `@race` tag is used only in `races.spec.ts`.
- The Medusa CI job runs `npm run test:medusa -- --retries=0` (`.github/workflows/e2e.yml` lines 1781 and 1793) with no grep. It stays unchanged.
- The leak gate `scripts/count-medusa-qa-leaks.mts` is run by `e2e.yml` line 1922. It does not reference races.
- `e2e.yml` line 121 filters Medusa changes by `tests/medusa/` and `src/products/medusa/`. The removal still triggers the Medusa job. No change.
- `medusaQa` (fixture in `src/products/medusa/fixtures.ts`) is used by 11 other files, so it stays.

### 2.6 Medusa expected failures after the removal

`git grep -n 'test\.fail' -- tests/medusa tests/setup` shows: 4 in `tests/medusa/a11y/admin.a11y.spec.ts` (X06, X07, X08, X13; these run only in the Docker `visual-*` projects, not in `medusa-chromium`), and 2 in `races.spec.ts` (X04, X05). After the removal, `medusa-chromium` has no `test.fail`. Expected `npm run test:medusa` result after the removal: 9 tests, all passed, 0 expected failures.

### 2.7 P6 precondition: not verified from this session

- `gh pr view 32 --repo Jayami123/k6-load-concurrency-suite` returned `HTTP 403: GitHub GraphQL is not available from Claude Code sessions`. `gh api repos/Jayami123/k6-load-concurrency-suite/contents/...` returned `HTTP 403` ("GitHub access to this repository is not enabled for this session").
- The public pages (`pull/32`, `actions/runs/39914092582`, the `blob/main/...med-race-009...` link) returned `403` through the proxy.
- **Gate 1.1 passed (2026-12-10).** The orchestrator verified from the public GitHub pages: `Jayami123/k6-load-concurrency-suite` PR #32 "feat: add medusa budget and order-state races" is Merged (Oct 23, 2026; merge commit `8cccc568f5bf36440080e14bb34e9127bc1c82fb`, base `main`), and run `39914092582` (workflow "perf", push to `main` at `8cccc56`, Oct 23, 2026) shows Success.
- The P6 spec files were read from `raw.githubusercontent.com` at that merge commit in this session: `tests/medusa/races/med-race-008-double-cancel.spec.ts` (`P6-MED-RACE-008`) and `tests/medusa/races/med-race-009-cancel-vs-fulfil.spec.ts` (`P6-MED-RACE-009`), both HTTP 200, each with `test.fail`.
- The 403 responses from `gh` and from the public GitHub pages in this session are a session access limit, not a missing repo.

### 2.8 P6 trial counts (for the README wording)

- `/tmp/claude-0/s/800822505832/scratchpad/research/p6-cancel-vs-fulfil.md` (the X05 draft) gives a table where each run's denominator is 50: `2/50`, `13/50`, `12/50`, `9/50` for "Both 200". So "50 trials per run" is stated for X05 in that file.
- The X05 spec copy `/tmp/claude-0/s/800822505832/scratchpad/research/med-race-009-cancel-vs-fulfil.spec.ts` uses `trials = raceTrialsFromEnv()` on full runs and a PR floor `MED_RACE_009_PR_TRIALS = 13` on pull requests. So PR runs can be 13 trials. The 50 is a full-run figure, not a PR figure.
- The P6 draft README copy (`/tmp/claude-0/s/800822505832/scratchpad/p6-readme-raw.md`) says "50 trials per run" for the X04 case (`P6-MED-RACE-008`), not for X05.

### 2.9 Other facts

- `docs/observations/medusa-known-issues.md` has 4 sections for batch 2 (X06, X07, X08, X13) that stay unchanged. Their `## Tests` paragraph refers to `tests/medusa/a11y/admin.a11y.spec.ts` and stays.
- The P7 claim audit (it quotes P1 counts 184 and 32) is not in this checkout: `git grep -n 'claim audit'` finds nothing, and the only P7 text is `P7-OBS-*` observation IDs in `docs/observations/cal-*` and `docs/adr/0006`, `0007`, `0014`. **Not verified** for its content.

## 3. Resolved decisions

1. **Delete the P1 race code and tests.** Delete `tests/medusa/api/races.spec.ts`, `src/products/medusa/races.ts` and `tests/unit/medusa-races.spec.ts`. Remove `MED_FW_X04_DOUBLE_CANCEL_ISSUE` and `MED_FW_X05_CANCEL_FULFIL_ISSUE` from `src/products/medusa/known-issues.ts`. Nothing else imports them (2.2).
2. **Keep the bug facts, moved by pointer.** `docs/observations/medusa-known-issues.md` keeps the MED-F-01 and MED-F-02 sections (observed, expected, evidence). It gets this dated line under the title, in this form:
   `2026-12-10: P1 no longer runs P1-MED-FW-X04 and P1-MED-FW-X05. The same two races are held in P6 as P6-MED-RACE-008 (double cancel) and P6-MED-RACE-009 (cancel vs fulfil), in [k6-load-concurrency-suite](https://github.com/Jayami123/k6-load-concurrency-suite): [med-race-008-double-cancel.spec.ts](https://github.com/Jayami123/k6-load-concurrency-suite/blob/main/tests/medusa/races/med-race-008-double-cancel.spec.ts) and [med-race-009-cancel-vs-fulfil.spec.ts](https://github.com/Jayami123/k6-load-concurrency-suite/blob/main/tests/medusa/races/med-race-009-cancel-vs-fulfil.spec.ts).`
   The `## Tests` paragraph is replaced by one sentence pointing to P6 for the two races and to `tests/medusa/a11y/admin.a11y.spec.ts` for the batch 2 cases.
3. **README (landing page, `README.md`).**
   - Line 7: `Across 180 browser test declarations in the end-to-end specs I wrote 30 known-defect tests (test.fail) that pin product bugs.` (numbers from section 5, recomputed in section 15).
   - Line 12: replace the sentence "I repeat the race on 10 fresh orders every run so one lucky timing can't hide it." with exactly: "My concurrency test suite repeats the race many times per run, so one lucky timing can't hide it." The P6 suite runs at least 13 trials on pull requests and 50 on full runs (2.8), so "many times per run" is true, and no number is written. No link (the finding bullets have none). No "Claude" or "Cursor" mention. The first half of the bullet stays: "On Medusa, a cancel and a fulfillment sent together both went through."
4. **Framework doc (`docs/FRAMEWORK.md`).** Amend, do not rewrite history:
   - Line 21: after "X04 and X05 are expected failures" add "(moved to P6 on 2026-12-10, see below)".
   - Line 23: after "`npm run test:medusa` is still 11 tests" add "(9 tests since 2026-12-10)".
   - Line 63: `tests/medusa/api/             X01..X03 contract`.
   - Lines 232-233: delete both rows.
   - Line 331: `Medusa FW-001..005 and X01..X03 (Phase 4 batch 1; X04 and X05 moved to P6 on 2026-12-10)`.
   - Add a short "2026-12-10" line under batch 1 with the P6 pointer.
5. **ADR 0018.** Add one dated amendment bullet under `## Consequences`: "Amendment 2026-12-10: X04 and X05 moved to P6 (P6-MED-RACE-008 and -009). The Context above is the batch 1 record and is not edited." No new ADR.
6. **No CI change.** No workflow, script, harness or config edit.
7. **Attribution.** Commit messages carry no attribution trailer. `AGENTS.md` forbids `Claude-Session` and "Generated with" lines, and the session reminder says project rules win over it, so the trailer is not added.

## 4. Goal and scope

- Goal: P1 no longer runs X04 and X05. The P6 suite keeps them. P1's count numbers match what P1 runs.
- In scope: the files in section 7 only.
- Out of scope: any change to the P6 repo, the product forks, the harness, the CI workflow, the leak gate, the `medusaQa` fixture, the P7 claim audit, or new race tests.

## 5. Test-case mapping

| P1 case                                                 | P1 status after the change | Held in P6 as                                                                 |
| ------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------- |
| `P1-MED-FW-X04` Concurrent double cancel (MED-F-02)     | removed                    | `P6-MED-RACE-008` (double cancel, `med-race-008-double-cancel.spec.ts`)       |
| `P1-MED-FW-X05` Concurrent cancel and fulfil (MED-F-01) | removed                    | `P6-MED-RACE-009` (cancel vs fulfil, `med-race-009-cancel-vs-fulfil.spec.ts`) |

Counts, recomputed by the same commands as 2.1 (predicted here, confirmed in section 15):

| Count                                            | Before              | After (predicted)   |
| ------------------------------------------------ | ------------------- | ------------------- |
| Spec files (58 is the base, excl. `tests/unit/`) | 58                  | 57                  |
| `test(` declarations                             | 151                 | 149                 |
| `test.fail(` (known-defect tests)                | 32                  | 30                  |
| `test.skip(`                                     | 1                   | 1                   |
| Total (`test(` + `test.fail(` + `test.skip(`)    | 184                 | 180                 |
| `npm run test:medusa -- --list`                  | 11 tests, 6 files   | 9 tests, 5 files    |
| `npm test -- --list` (unit project)              | 267 tests, 36 files | 258 tests, 35 files |

The medusa list after removal: setup, X01-X03, FW-001..005.

## 6. Extra cases

n/a: no new cases. The removal does not add or change any test besides the two deleted.

## 7. Architecture (every file touched)

| File                                                | Change                                                                            |
| --------------------------------------------------- | --------------------------------------------------------------------------------- |
| `tests/medusa/api/races.spec.ts`                    | Delete (146 lines).                                                               |
| `src/products/medusa/races.ts`                      | Delete (56 lines).                                                                |
| `tests/unit/medusa-races.spec.ts`                   | Delete (92 lines).                                                                |
| `src/products/medusa/known-issues.ts`               | Delete the two `MED_FW_X0[45]` constants (lines 1-2 and 11-12). Keep the others.  |
| `docs/observations/medusa-known-issues.md`          | Dated pointer line (section 3.2); `## Tests` paragraph rewritten. Bug facts kept. |
| `docs/FRAMEWORK.md`                                 | Lines 21, 23, 63, 232-233, 331 (section 3.4).                                     |
| `README.md`                                         | Lines 7 and 12 (section 3.3).                                                     |
| `docs/adr/0018-medusa-ci.md`                        | One dated amendment bullet under Consequences.                                    |
| `docs/plans/2026-12-10-p1-remove-medusa-x04-x05.md` | This plan (new).                                                                  |

Not touched: `playwright.config.ts`, `package.json`, `.github/**`, `scripts/**`, `src/products/medusa/fixtures.ts`, `names.ts`, `tests/medusa/**` (other than the deleted file), `global-setup`, `global-teardown`, `node_modules/qa-portfolio-harness`, the product forks under `PRODUCTS_ROOT`, the P6 repo.

## 8. Locators

n/a: the removal adds no locator. The deleted spec uses only the API client (`api.cancelOrder`, `api.getOrder`, `api.listOrderChanges`, `api.createFulfillment`, `api.getEuropeanWarehouseId`), no UI locators.

## 9. Oracle design

n/a: no new oracle. The race oracles (`doubleCancelRoundViolates`, `cancelFulfilRoundViolates`, `summariseRaceRounds`) are deleted with `races.ts`. The P6 suite has its own oracles in its repo. The P1 unit tests for these oracles (9 tests) are deleted with them.

## 10. Test data, isolation, cleanup and leak check

- The deleted spec created 20 orders per run (10 rounds for each of 2 tests) through `medusaQa.createOrder`, and the fixture cancelled and archived them. After the removal the Medusa suite creates fewer orders. The fixture and its cleanup stay (11 other files use it).
- Leak gate: `scripts/count-medusa-qa-leaks.mts` (run by `e2e.yml` line 1922) must report 0 after the build run. The sweep line in the probe output read `Medusa qa sweep: before=0 deleted=0 after=0`, so the baseline was clean before the probe.
- No change to seed data, `.env` variables, or the admin storageState setup.

## 11. Known-bug handling

- The two `test.fail` guards in P1 are deleted with their tests. No unexpected-pass risk remains in P1 for these races.
- The bug facts (observed, expected, probe runs) stay in `docs/observations/medusa-known-issues.md`, with the P6 pointer. The P6 suite owns the guard now.
- The P1 batch 2 `test.fail` cases (X06, X07, X08, X13) are unchanged.

## 12. CI job design

No workflow change expected, and none planned. The Medusa job (`medusa-self-hosted`) runs `npm run test:medusa -- --retries=0` (no grep), so it picks up the new count (9) automatically. The first CI run after the merge should show 9 medusa tests with no expected failures. That is the check; confirm it on the PR run.

## 13. Risks and unknowns (each with a probe)

1. **P6 precondition (gate 1.1): passed (2.7).** PR #32 merged (commit `8cccc568f5bf36440080e14bb34e9127bc1c82fb`), run `39914092582` success, both spec files present at that commit. The gate is re-checked only if the P6 repo changes before the push.
2. **P6 PR trial count may be lower than P1's coverage.** P1 runs 10 rounds per test on every run, pull requests included. P6's X05 PR floor is 13 trials (2.8). Probe: from the P6 X05 table, the full runs use 50 per run. Decision needed: accept the lower PR-run coverage (section 19, question 1). The probe in 2.3 showed P1's 10 rounds reproduced both races in this environment, so the races are reachable, but the detection rate per PR run is not computed here.
3. **Count method.** The 151/32/1 reproduction is exact (2.1). Risk: a later `test(` on a line with other text would not be counted; the same commands are reused, so the method stays the same.
4. **Harness cwd.** `up.mjs` must run with cwd `/` because pnpm refuses the repo's `packageManager: npm` (2.3). This does not change with the removal, but the build must use the same pattern and must not edit the harness.
5. **P7 claim audit quotes 184 and 32.** It is not in this checkout (2.9). It cannot be verified or edited here. Goes on the backlog (section 18).
6. **Landing page wording.** Removing "10 fresh orders" changes a public claim. The replacement says "many times per run" (3.3), which the P6 trial counts support (13 on pull requests, 50 on full runs). Risk is low.
7. **Historical docs go stale.** ADR 0018 Context and FRAMEWORK line 21 still say X01..X05. Risk accepted: amendments are dated (section 3.5).
8. **Attribution.** `AGENTS.md` forbids attribution trailers, and that rule is settled: no trailer (section 3.7).

## 14. Build steps

Run in `/home/user/wt-d` on `chore/2026-12-10-p1-remove-medusa-x04-x05`. Set `export PATH="/usr/local/bin:$PATH"` and `set -a; . ./.env; set +a` in each shell.

1. Commit 1 (plan only): `git add docs/plans/2026-12-10-p1-remove-medusa-x04-x05.md`, after `npx prettier --write` on it, then commit (section 16).
2. Gate 1.1 (section 13.1): passed on 2026-12-10 (2.7).
3. Baseline on the base commit, before any edit: `npm run test:medusa -- --list` (expect 11 / 6 files); `npm test -- --list` (expect 267 / 36 files); the count commands of 2.1 (expect 58, 151, 32, 1); the full Medusa baseline run through the harness (a baseline run, not run 1 of 2; expect 11 tests with 2 expected failures). The two verification runs come after the change (section 15 step 5).
4. Delete the three files (section 7) with `git rm` by path.
5. Edit `src/products/medusa/known-issues.ts` to drop the two constants.
6. Run `npm run typecheck` and `npx eslint` on the changed TypeScript (or `npm run lint`).
7. Commit 2 (code and tests only): `git add` by path for the deleted files and `known-issues.ts`.
8. Edit `docs/observations/medusa-known-issues.md`, `docs/FRAMEWORK.md`, `docs/adr/0018-medusa-ci.md`, `README.md`. Recount with the 2.1 commands and set the README numbers from the output (not from this plan).
9. Run `npx prettier --write` on the changed markdown, then `npm run check`.
10. Commit 3 (docs and counts): `git add` by path.
11. Verification (section 15). Stop the harness with `down.mjs` at the end of every Medusa run.
12. The lane agent pushes the branch; the owner opens the PR.

## 15. Verification plan

1. `npm run check` (lint, prettier check, typecheck, actionlint) on the final tree. Must pass.
2. `npm test` (unit project). Expect 258 tests in 35 files (predicted, section 5).
3. Counts after the removal, with the same commands as 2.1 (not the predicted ones): 57 files, 149 `test(`, 30 `test.fail(`, 1 `test.skip(`, total 180. Write the output into the PR description, not into a file.
4. `npm run test:medusa -- --list` after removal: 9 tests, 5 files (listed names printed).
5. Medusa suite twice through the harness, separate output folders:
   - `cd / && node /home/user/wt-d/node_modules/qa-portfolio-harness/scripts/up.mjs medusa` (with `.env` exported);
   - `npm run test:medusa -- --retries=0 --output=<scratchpad>/run1`, then `--output=<scratchpad>/run2`;
   - `down.mjs medusa` at the end (always).
     Expect 9 passed, 0 failed, 0 expected-fail in each run. Before the removal (baseline run) expect 11 tests with 2 expected failures (X04, X05), so the difference is exactly those two. 0 flaky (no retries used; the report `flaky` count is 0).
6. Leak gate: `npx tsx scripts/count-medusa-qa-leaks.mts` prints 0 leaks after both runs.
7. `git grep -n 'races\|MED_FW_X0[45]\|P1-MED-FW-X0[45]' -- src tests docs README.md scripts .github` returns only the dated history lines (FRAMEWORK line 21, observation file, ADR 0018).

## 16. Commit plan

No `Co-Authored-By`, "Generated with", `Claude-Session` or "Generated by Claude Code" lines. The commit identity comes from the environment.

1. `docs(p1): plan the removal of medusa x04 and x05` (this plan file only).
2. `chore(p1): remove medusa x04 and x05 races now held in p6` (`races.spec.ts`, `races.ts`, `medusa-races.spec.ts`, `known-issues.ts`).
3. `docs(p1): recount tests and point the medusa race to p6` (`README.md`, `docs/FRAMEWORK.md`, `docs/observations/medusa-known-issues.md`, `docs/adr/0018-medusa-ci.md`).

`git add` by path only. No `git add -A`. No force-push. The lane agent pushes the branch; the owner opens the PR.

## 17. Docs and ADR

- Observation file: dated pointer (section 3.2).
- FRAMEWORK: amendments and two row deletions (section 3.4).
- ADR 0018: one amendment bullet (section 3.5). No new ADR, since this changes which suite owns the test, not an architecture decision.
- README: lines 7 and 12 (section 3.3).
- P7 audit: not edited (section 18).

## 18. Will NOT do

- No edit to the P6 repo, to `node_modules/qa-portfolio-harness`, or to any product fork under `PRODUCTS_ROOT`.
- No edit to the P7 claim audit (not in this checkout). Its count refresh (180 and 30) goes on the batch backlog list.
- No new race tests in P1, no change to the `medusaQa` fixture, no CI or script change.
- No `DANGEROUS_BYPASS_RATE_LIMITS` in `.env`.
- The lane agent pushes the branch; the owner opens the PR.

## 19. Open questions

None. Settled by the owner: (1) removal ruled by the owner's backlog (updated 23 Oct 2026), so P1 stops running the races; (2) no number in the landing page bullet; (3) the P7 claim audit counts refresh goes on the batch backlog list, not edited here; (4) keep the dated ADR 0018 amendment bullet.
