# P1 lane A: npm audit gate (cross-spawn)

## Context

The required CI job `e2e / lint` fails on `main` at the step "npm audit gate" (`scripts/audit-gate.mts`). The first failing nightly run is 46605357170 (created 2026-12-01T08:15:57Z, event `schedule`). The latest failing run on `main` is 48218510379 (event `schedule`, conclusion `failure`, head `bab549fea03bfcd90be098542a7d62f3e2b499e2`). Its job 148012374623 reports three blocking advisories, all for `cross-spawn`. The package is `7.0.6` and comes only from `eslint@9.39.5` (a dev dependency). The in-range fix is a lockfile-only bump to `cross-spawn@7.1.2`, which the gate accepts locally. No allowlist entry and no `overrides` pin are needed.

## 1. Header

- Repo: `/home/user/playwright-e2e-ci-framework` · GitHub `Jayami123/playwright-e2e-ci-framework` · P1.
- Branch: `fix/2026-12-10-p1-npm-audit-cross-spawn` (created from `origin/main`, tracking it).
- Base: **main @ `bab549fea03bfcd90be098542a7d62f3e2b499e2`** (`git rev-parse HEAD` after `git checkout -b`, and `origin/main` at the same SHA).
- Harness: `qa-portfolio-harness#v0.3.0` (`package.json` dependency `github:Jayami123/qa-portfolio-harness#v0.3.0`). Lockfile entry `node_modules/qa-portfolio-harness` at `package-lock.json:2199-2201`: version `0.3.0`, resolved `git+ssh://git@github.com/Jayami123/qa-portfolio-harness.git#be86e0e608f7ae2ccbe973a57465d2cbe88fb752`. This plan does not touch the harness.
- Plan file: `docs/plans/2026-12-10-p1-npm-audit-cross-spawn.md`. Written, not committed.
- Status: Probes done. Built on this branch.

## 2. Probe findings

All numbers below come from commands run on 2026-12-10 in this session.

1. **`npm ci`** (tail): ends with the npm audit notice `To address all issues, run: npm audit fix` and `Run npm audit for details.` The install completed. Exit code was not captured in this probe; a later `npm ci` in the revert step exited 0.
2. **`npx tsx scripts/audit-gate.mts`**: exit 1. Three `::error::blocking advisory` lines, then `audit gate failed`:
   - `GHSA-GHV9-86VM-4V8M cross-spawn critical`
   - `GHSA-M6QR-M48X-3XHH cross-spawn high`
   - `GHSA-W3GC-668G-RF8F cross-spawn high`
3. **`npm ls cross-spawn`**: `eslint@9.39.5` → `cross-spawn@7.0.6`. Only one path.
4. **Versions**: `npm view cross-spawn versions` (tail) lists `7.0.6`, `7.1.0`, `7.1.1`, `7.1.2`, `8.0.0`. `npm view eslint version` = `10.16.0`. `npm ls eslint` = `eslint@9.39.5` at top level, deduped under `eslint-config-prettier@10.1.8`, `eslint-plugin-playwright@2.12.1` and `typescript-eslint@8.71.2`.
5. **`npm audit --json`** (saved to `/tmp/claude-0/s/800822505832/scratchpad/audit.json`, exit 1). For `cross-spawn`: node-level `severity: critical`, `range: 7.0.0 - 7.1.0`, `fixAvailable: true`, `isDirect: false`, `effects: []`. Advisories:
   - `1250823` GHSA-ghv9-86vm-4v8m, critical, range `>=7.0.0 <7.1.0`, "Command injection on Windows when spawning batch files"
   - `1251546` GHSA-m6qr-m48x-3xhh, high, range `>=7.0.4 <7.1.0`, "Argument injection on Windows via backslashes before a double quote"
   - `1251581` GHSA-w3gc-668g-rf8f, high, range `>=7.0.0 <7.1.1`, "Command injection on Windows when the command is not a plain program name or path"
   - `metadata.vulnerabilities`: `critical 1, high 0, moderate 7, total 8`. This was not broken down per package in this run. The `high 0` count does not match the two `high` advisories above, so the metadata is not a reliable source for the gate (see section 13).
6. **eslint's declared range**: `npm view eslint@9.39.5 dependencies.cross-spawn` = `^7.0.6`. So `7.1.2` is inside eslint's range and a normal update can reach it.
7. **PR #67 `package-lock.json` patch**: no `cross-spawn` lines. The `grep` found nothing and the fallback printed `no cross-spawn change in #67`. PR #67 is `chore(deps-dev): bump the npm-minor-patch group across 1 directory with 7 updates` (head `a681feda0b3972bd116424d0311c43475c25c41f`).
8. **Job log** for job 148012374623 (2026-12-09T03:08:48Z): the same three `##[error]blocking advisory` lines, then `audit gate failed`.
9. **Files read**:
   - `scripts/audit-gate.mts`: runs `npm audit --json`, parses `.github/audit-allowlist.json` with `parseAllowlist`, calls `evaluateAudit(findingsFromAuditReport(report), allowlist, today)`. It fails on `result.blocking`, on `result.expired` and on `result.stale`. On success it prints `audit gate passed (<n> allowlisted advisories, as of <date>)`. The blocking threshold lives in `src/support/audit/audit-gate.ts` (read: `src/support/audit/audit-gate.ts:36`, high and critical block).
   - `.github/audit-allowlist.json`: `[]`.
   - `package.json`: `"audit:gate": "tsx scripts/audit-gate.mts"`. `"check": "npm run lint && npx prettier --check . && npm run typecheck && npm run lint:actions"`. `"overrides": { "zod": "^4.6.6" }`. No `overrides` for `cross-spawn`. `eslint` is `^9.36.0`.
10. **In-range fix test** (`npm update cross-spawn`, then reverted):
    - `npm ls cross-spawn` after the update: `eslint@9.39.5` → `cross-spawn@7.1.2`.
    - `npx tsx scripts/audit-gate.mts; echo exit=$?` → `audit gate passed (0 allowlisted advisories, as of 2026-12-10)`, `exit=0`.
    - `git diff --stat`: `package-lock.json | 6 +++---`, `1 file changed, 3 insertions(+), 3 deletions(-)`. Only `package-lock.json` changed. `package.json` did not change.
    - Revert: `git checkout -- package.json package-lock.json && npm ci` (exit 0). `git status --porcelain` empty. `npm ls cross-spawn` back to `7.0.6`.

Other facts checked:

- PR #68 is `feat(report): publish an allure report on github pages` (head `93d2a741a9487e15f78eb8c38893157a59dea415`). Its `package-lock.json` patch does contain `node_modules/cross-spawn` at `7.1.2` (integrity `sha512-8BPK2r…`). It also adds `node_modules/crc-32` and removes the `7.0.6` entry. So #68 carries the same lockfile version, but its title does not say it is a cross-spawn bump.
- The orchestrator read the check runs of PR #68's head `93d2a741a9487e15f78eb8c38893157a59dea415` on 2026-12-10: `e2e / lint` completed with conclusion `success`.
- PR #66 is `ci(deps): bump the actions group across 1 directory with 4 updates` (head `b529133f864f98322c8839bcfab3d70d296d9a3c`). Not touched.
- `gh pr view 67` failed with HTTP 403 (GraphQL is not available from this session). The REST API was used instead.

## 3. Resolved decisions

- **Fix route, in standard order.**
  1. A normal in-range update (`npm update cross-spawn`) moves `cross-spawn` to `7.1.2`. The gate passes (probe 10). **Chosen.**
  2. Patched `eslint` (a newer eslint that declares a fixed `cross-spawn`): not used, because step 1 works. The latest eslint is `10.16.0` (probe 4), a major bump that is out of scope. Whether a newer 9.x exists was not checked.
  3. `overrides` pin for `cross-spawn`: not used. It is only a fallback when step 1 fails, and it did not fail.
- **Allowlist entry: NOT used.** `.github/audit-allowlist.json` stays `[]`. An allowlist would hide a critical Windows command-injection advisory that has a fix.
- **Scope of the change**: the lockfile only. `package.json` is not changed because eslint's declared range `^7.0.6` already allows `7.1.2`.
- **Commit style**: see section 16.

## 4. Goal and scope

Goal: `npm run audit:gate` (and CI job `e2e / lint`) passes on `main` with no allowlist entries, by moving `cross-spawn` from `7.0.6` to `7.1.2` through the lockfile.

In scope:

- `package-lock.json` only.
- Local verification of the gate and of `npm run check`.
- This plan file (a separate docs commit).

Out of scope: see section 18.

## 5. Test-case mapping

n/a: no test case in the P1 test map covers the dependency audit. The only oracle is the audit gate itself (section 9).

## 6. Extra cases

n/a: the change is a lockfile version bump. The extra checks are the probes in section 2 and the verification steps in section 15.

## 7. Architecture (every file touched)

| File                                                | Change                                                                                                                                                                 |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package-lock.json`                                 | `node_modules/cross-spawn` goes from `7.0.6` to `7.1.2` (`resolved` and `integrity` updated with it). Probe 10 showed 3 insertions and 3 deletions, all in this entry. |
| `docs/plans/2026-12-10-p1-npm-audit-cross-spawn.md` | This plan. Committed first, in its own docs commit.                                                                                                                    |

Not touched: `package.json`, `.github/audit-allowlist.json`, `.github/workflows/*`, `scripts/audit-gate.mts`, `src/support/audit/*`, anything under `node_modules/qa-portfolio-harness`, product forks, PRs #66, #67, #68 and their branches.

## 8. Locators

n/a: no UI or browser test is involved.

## 9. Oracle design

- Primary oracle: `npx tsx scripts/audit-gate.mts; echo exit=$?` prints `audit gate passed (0 allowlisted advisories, as of <today>)` and `exit=0`. Probe 10 gave this result.
- Secondary oracle: `npm audit --json` reports no `cross-spawn` entry with a range below `7.1.1`. The gate and `npm ls cross-spawn` both show `7.1.2`.
- Negative control: on the base commit the gate prints the three `::error::blocking advisory` lines and exits 1 (probe 2). The fix must reverse that and nothing else.

## 10. Test data, isolation, cleanup and leak check

n/a: no test data is created. The probes wrote only `/tmp/claude-0/s/800822505832/scratchpad/audit.json`. The revert in probe 10 restored `package.json` and `package-lock.json` (`git status --porcelain` empty). Before the real commit, check that `git status --porcelain` shows only the intended paths.

## 11. Known-bug handling

n/a: no product bug is involved. The three advisories are dependency vulnerabilities, fixed by the version bump.

## 12. CI job design

No workflow change. The existing `e2e / lint` job runs the audit gate, and the lockfile bump is the whole fix. After the fix is pushed, the expected result is `e2e / lint` green on the PR and on the next scheduled run on `main`.

The step is `npm audit gate` at `.github/workflows/e2e.yml:159-163` in the `e2e / lint` job. No workflow step is added or edited, so no timeout cap changes.

## 13. Risks and unknowns (each with a probe)

1. **Overlap with PR #68's lockfile.** PR #68 (`feat(report): publish an allure report on github pages`, head `93d2a741a9487e15f78eb8c38893157a59dea415`) already has `node_modules/cross-spawn` at `7.1.2` in its lockfile patch (probe 7b). If #68 merges first, this fix becomes a no-op. If this branch merges first, #68 will conflict in `package-lock.json`. Probe: after the fix commit, `git merge-tree` against `origin/claude/festive-wright-m6fzmu` shows conflicts. Not run yet.
2. **Dependabot #67** (`chore(deps-dev): bump the npm-minor-patch group across 1 directory with 7 updates`, head `a681feda0b3972bd116424d0311c43475c25c41f`). Probe 7: its lockfile patch does not touch `cross-spawn`. A later rebase or regeneration of #67 could still reset `cross-spawn` to `7.0.6`, so the gate could fail again. Mitigation: re-run the gate after #67 merges.
3. Gate threshold: `src/support/audit/audit-gate.ts:36` sets `GATED_SEVERITIES = new Set(["high", "critical"])`, so moderate advisories do not block. Checked.
4. **Metadata counts.** `metadata.vulnerabilities` says `high 0`, but `cross-spawn` has two `high` advisories. The gate does not use this summary, but the mismatch is unexplained. Probe: list the non-`cross-spawn` entries in `audit.json` and their severities. Not done in this run.
5. **`7.1.2` does not fix everything.** All three advisory ranges stop below `7.1.2` (`<7.1.0`, `<7.1.0`, `<7.1.1`). Probe 10 showed the gate passes at `7.1.2`.
6. **Platform.** The advisories are Windows-specific, and CI runs on Linux. The gate checks advisories, not runtime behaviour, so Linux CI is not a test of the fix. Probe: n/a, this is a policy note.
7. **PR #68 claim.** The user brief said #68 "bumps cross-spawn". Its title does not say so, but its lockfile does (probe 7b). Probe: confirmed the lockfile hunk only.

## 14. Build steps

Run from the repo root, on branch `fix/2026-12-10-p1-npm-audit-cross-spawn`:

1. `export PATH="/usr/local/bin:$PATH"`.
2. `npm update cross-spawn`. Expected: only `package-lock.json` changes, `cross-spawn` `7.0.6` → `7.1.2`. If `package.json` changes, stop and report.
3. `npm ls cross-spawn`. Expected: `eslint@9.39.5` → `cross-spawn@7.1.2`.
4. `npx tsx scripts/audit-gate.mts; echo exit=$?`. Expected: `audit gate passed`, `exit=0`.
5. `git diff --stat`. Expected: `package-lock.json` only, 3 insertions and 3 deletions.
6. Read `src/support/audit/audit-gate.ts` for the threshold (risk 3). Record the result in the build log.
7. Write this plan file (already written). Run `npx prettier --check docs/plans/2026-12-10-p1-npm-audit-cross-spawn.md` and fix any formatting with `npx prettier --write` on that path only.

## 15. Verification plan

Hard gate before any push, with real output pasted:

1. `npx tsx scripts/audit-gate.mts; echo exit=$?` → `audit gate passed`, `exit=0`.
2. `npm run check` (lint, prettier, typecheck, actionlint) → exit 0. This is required by `AGENTS.md`.
3. `npm test` (`playwright test --project=unit`) → exit 0.
4. After push: `e2e / lint` green on the branch's PR. The gate runs in CI on this lockfile.

If `npm run check` or `npm test` fails for reasons unrelated to the lockfile, stop and report. Do not bypass.

## 16. Commit plan

Conventional Commits, lowercase subject, small logical commits, `git add` by explicit path, no force-push.

1. `docs(p1): plan the npm audit cross-spawn fix`. Stages `docs/plans/2026-12-10-p1-npm-audit-cross-spawn.md` only.
2. `fix(deps): bump cross-spawn to 7.1.2 in the lockfile`. Stages `package-lock.json` only.

Trailers: none (AGENTS.md).

## 17. Docs and ADR

n/a: no ADR and no user-facing doc changes. This plan file is the only doc.

## 18. Will NOT do

- No allowlist entry in `.github/audit-allowlist.json`.
- No `overrides` pin, unless step 2 of section 14 fails (it did not).
- No change to `package.json`.
- No change to eslint, the harness, the product forks, or `scripts/audit-gate.mts`.
- No change to PRs #66, #67, #68 or their branches.
- No `DANGEROUS_BYPASS_RATE_LIMITS`. No secrets in any file.
- No `git add -A`, no force-push, no push without the verification gate.

## 19. Open questions

1. **Ordering with PR #68.** Should this fix merge before or after #68, given the shared `cross-spawn` lockfile entry? Owner to decide.
2. **Who owns the nightly job.** The failing `schedule` runs (46605357170 and 48218510379) show the gate has been red on `main` since 1 Dec. Owner to confirm whether a notification is wanted in addition to this fix.
