# P1 lane B: Windows tar in actionlint install

## Context

On Windows Git Bash, `npm run check` fails in the `prelint:actions` step (`tsx scripts/actionlint.mts --install-only`) with `tar: Cannot connect to D: resolve failed`. `scripts/actionlint.mts` calls a bare `tar` in `extractArchive()` (`scripts/actionlint.mts:129-152`, `spawnSync("tar", …)` at lines 136 and 145). Git Bash puts GNU tar first on `PATH`. GNU tar reads `D:` as a remote host `D`, so the zip extraction fails. The Jayami123/k6-load-concurrency-suite repo (P6) fixed the same code by calling the built-in bsdtar at `%SystemRoot%\System32\tar.exe` on win32. This lane ports only that change to P1.

The CI job `e2e / lint` runs on `ubuntu-24.04` and is not affected: it installs actionlint with a curl script (`.github/workflows/e2e.yml:144`) and runs `./actionlint` directly. The bug only shows on a Windows developer machine.

## 1. Header

- Repo: `/home/user/wt-b` (git worktree of `/home/user/playwright-e2e-ci-framework`) · GitHub `Jayami123/playwright-e2e-ci-framework` · P1.
- Branch: `fix/2026-12-10-p1-windows-actionlint-tar`, created from `origin/fix/2026-12-10-p1-npm-audit-cross-spawn` (tracking it).
- Base: **lane A head `e4a8ad9106d50a2efb545245651fe8fa0b4bc5c1`** (`fix(deps): bump cross-spawn to 7.1.2 in the lockfile`), stacked on `fix/2026-12-10-p1-npm-audit-cross-spawn`. This lane is not based on `main`. `main` is at `bab549fea03bfcd90be098542a7d62f3e2b499e2` (`git rev-parse origin/main`). The PR targets `main`, and its body says "includes #A (fix/2026-12-10-p1-npm-audit-cross-spawn); merge after #A".
- Harness: `qa-portfolio-harness#v0.3.0` (`package.json:38`). Lockfile entry `node_modules/qa-portfolio-harness` at `package-lock.json:2199-2201`: version `0.3.0`, resolved `#be86e0e608f7ae2ccbe973a57465d2cbe88fb752`. This plan does not touch the harness.
- Plan file: `docs/plans/2026-12-10-p1-windows-actionlint-tar.md`. Written, not committed.
- Status: probes done. Built on this branch.

## 2. Probe findings

All outputs below come from commands run on 2026-12-10 in `/home/user/wt-b`. Node is `v22.23.3`.

1. **Worktree setup**: `git worktree add -b fix/2026-12-10-p1-windows-actionlint-tar /home/user/wt-b origin/fix/2026-12-10-p1-npm-audit-cross-spawn` printed `HEAD is now at e4a8ad9 fix(deps): bump cross-spawn to 7.1.2 in the lockfile`. `git rev-parse HEAD` = `e4a8ad9106d50a2efb545245651fe8fa0b4bc5c1`, as required. `npm ci` ended with the npm audit notice (`Run \`npm audit\` for details.`). The `.env` file was copied into the worktree (git-ignored; not printed).

2. **`scripts/actionlint.mts` lines 125-160** (`cat -n`):
   - `129 async function extractArchive(`, `134 await mkdir(destDir, { recursive: true });`
   - `135 if (asset.ext === "zip") {`
   - `136 const result = spawnSync("tar", ["-xf", archivePath, "-C", destDir, asset.archiveMember], {`
   - `145 const result = spawnSync("tar", ["-xzf", archivePath, "-C", destDir, asset.archiveMember], {`
   - `152 }` closes `extractArchive`. `ensureActionlintBinary` starts at line 154.
   - Head of the file: lines 1-5 are imports (`node:crypto`, `node:fs`, `node:fs/promises`, `node:child_process`, `node:path`). **No header comment.**
   - `grep` for `^export`: **none**. `main()` is declared at line 218 and called at import (`main().catch(...)` at line 229). A unit test cannot import this file.
   - `--install-only` is handled in `main()` at line 220.

3. **`npm run lint:actions; echo exit=$?`** (it ran `prelint:actions` first): `> tsx scripts/actionlint.mts --install-only`, then `/home/user/wt-b/node_modules/.bin/actionlint`, then `> actionlint`. Output ended `exit=0`. The Linux install path works. The Windows failure was not reproduced here (no Windows machine in this session).

4. **Style files**:
   - `src/support/` contains `audit`, `report`, `visual`. There is no `actionlint` directory.
   - `src/support/audit/audit-gate.ts` starts with a `/** … */` doc block describing rules, then `export interface …` and `export function …` (`:47`, `:90`, `:122`). Imports use `.js` suffixes.
   - `scripts/audit-gate.mts` imports `../src/support/audit/audit-gate.js` (the same pattern this plan uses).
   - `tests/unit/audit-gate.spec.ts` starts `import { expect, test } from "@playwright/test";` and imports from `../../src/support/audit/audit-gate.js`.
   - `tests/unit/medusa-money.spec.ts` uses `test.describe("Medusa money helpers", { tag: ["@unit"] }, () => { test("…", () => { … }); });`.
   - Playwright `unit` project: `testDir: "./tests/unit"`, `testMatch: /.*\.spec\.ts/` (`playwright.config.ts:218-220`).

5. **Diff of P6 against P1** (`diff <(sed -n '4,$p' /tmp/claude-0/s/800822505832/scratchpad/research/p6-actionlint.mts) scripts/actionlint.mts`, `diff_exit=1`). P6 lines 1-3 are not in the diff because the `sed` starts at P6 line 4. The entire difference is:
   - P6 has `function tarExecutable(): string {` … `}` (`129,139d128` in the diff, which is P6 lines 132-141), plus a blank line.
   - P6 adds `const tar = tarExecutable();` in `extractArchive` (one line, before the zip branch).
   - P6 uses `spawnSync(tar, …)` at the two call sites, where P1 has `spawnSync("tar", …)`.
   - No other difference. The change to port is exactly these hunks.
   - **P6 header lines 1-3**: `// Ported from Jayami123/playwright-e2e-ci-framework, path scripts/actionlint.mts, commit 2d714c7.`, `// Change from the source: on Windows, zip extraction uses the built-in bsdtar at %SystemRoot%\System32\tar.exe.`, `// Runs with plain node (type stripping).` The third line is P6-specific (P1 runs through `tsx`) and is **not** ported.

6. **P1 history of the file**: `git log --format='%h %s' -3 -- scripts/actionlint.mts` printed `b333b51 chore: add npm run check mirroring CI lint`. One commit only.

7. **Lint and type config** (`git grep` and reads of `eslint.config.js`, `tsconfig.json`, `package.json`):
   - `tsconfig.json` `include`: `src`, `tests`, `scripts`, `global-setup`, `global-teardown`, `playwright.config.ts`, `playwright.merge.config.ts`. `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `noUnusedParameters` are on.
   - `eslint.config.js`: `tseslint.configs.strictTypeChecked` applies to all TypeScript files. `@typescript-eslint/explicit-function-return-type` is an error (`allowExpressions: true`). The only exemption is `scripts/**/*.mjs`. So `scripts/actionlint.mts` and `src/**/*.ts` need explicit return types and type-checked code.
   - `package.json:29-31`: `prelint:actions` runs `tsx scripts/actionlint.mts --install-only`. `lint:actions` runs `actionlint`. `check` = `npm run lint && npx prettier --check . && npm run typecheck && npm run lint:actions`.

8. **Workflow**: `.github/workflows/e2e.yml:144` `Install actionlint`, `:159` `npm audit gate`. The lint job does not run `npm run check` and does not call `scripts/actionlint.mts`. Only the local `prelint:actions` hook does.

9. **`path.win32.join` vs `path.posix.join`** (`node -e`):
   - `p.win32.join("C:\\Windows","System32","tar.exe")` printed `C:\Windows\System32\tar.exe`.
   - `p.posix.join("/x","System32","tar.exe")` printed `/x/System32/tar.exe`.
   - So `path.win32` gives the Windows path on Linux, which lets a Linux unit test check the Windows branch.

10. **Git state**: `git status --porcelain` printed nothing after the `.env` copy (the copy is git-ignored). Branch: `fix/2026-12-10-p1-windows-actionlint-tar`.

11. **P6 commit reference**: `git cat-file -t 2d714c7` = `commit`. `git log -1 2d714c7` = `2d714c7 Merge pull request #45 from Jayami123/dependabot/npm_and_yarn/npm-minor-patch-3f203bab78`. The P6 header cites this commit as the P1 source. `2d714c7` is the P1 main commit that P6 copied from (the state of P1 at that time). It is not the commit that added `tarExecutable`: P6 added `tarExecutable`.

## 3. Resolved decisions

- **Where the logic lives**: a pure helper in `src/support/actionlint/tar-executable.ts`, imported by `scripts/actionlint.mts`. Reason: probe 2 shows `scripts/actionlint.mts` runs `main()` at import and exports nothing, so it cannot be unit-tested. Probe 4 shows the repo already moves testable logic into `src/support/` and tests it under `tests/unit/`.
- **Function signature**: `tarExecutable(platform: NodeJS.Platform, systemRoot: string | undefined): string`. It takes the platform and `SystemRoot` as parameters, so the tests do not depend on the host OS. P6 reads `process.platform` and `process.env.SystemRoot` inside the function. This is the only deliberate difference from P6.
- **Path join**: `path.win32.join` (probe 9). On real Windows it gives the same result as P6's `path.join`. On Linux it gives the Windows path, so the unit test is meaningful. This is the one difference from P6 (P6 uses `path.join`).
- **Behaviour** (same as P6, probe 5):
  - `platform !== "win32"` → `"tar"` (unchanged on Linux and macOS).
  - `platform === "win32"` and `systemRoot` is `undefined` or `""` → throw `SystemRoot is not set, so the Windows tar.exe cannot be located`.
  - Otherwise → `path.win32.join(systemRoot, "System32", "tar.exe")`.
- **Call site**: `scripts/actionlint.mts` calls `tarExecutable(process.platform, process.env.SystemRoot)` once at the top of `extractArchive` (`const tar = …;`) and passes `tar` to both `spawnSync` calls. No other code changes.
- **Header comment**: added to `scripts/actionlint.mts` in P1's voice (text in section 7). The P6 third line (`plain node`) is not copied.
- **No new dependency.** Only `node:path` (already used by the file's import set and by `src/`).

## 4. Goal and scope

Goal: on Windows, `extractArchive()` unpacks the actionlint archive with `%SystemRoot%\System32\tar.exe`, so `npm run check` no longer fails at `prelint:actions` with `tar: Cannot connect to D: resolve failed`. On Linux and macOS the behaviour stays `tar`.

In scope:

- `src/support/actionlint/tar-executable.ts` (new).
- `scripts/actionlint.mts` (header comment, one import, one `const`, two call sites).
- `tests/unit/actionlint-tar.spec.ts` (new).
- This plan file (separate docs commit).

Out of scope: see section 18.

## 5. Test-case mapping

n/a: the P1 test map covers product flows, not build tooling. The behaviour is covered by the unit tests in section 6 and by the Windows owner step in section 15.

## 6. Extra cases

The unit test `tests/unit/actionlint-tar.spec.ts` (tag `@unit`) checks:

1. `tarExecutable("linux", undefined)` → `"tar"`.
2. `tarExecutable("darwin", undefined)` → `"tar"`.
3. `tarExecutable("win32", "C:\\Windows")` → `"C:\\Windows\\System32\\tar.exe"`.
4. `tarExecutable("win32", undefined)` throws with the message `SystemRoot is not set, so the Windows tar.exe cannot be located`.
5. `tarExecutable("win32", "")` throws the same message.

These five cases are the list in the brief. Case 3 is the only one that checks the Windows path, and it runs on Linux because the helper uses `path.win32`.

## 7. Architecture (every file touched)

| File                                                 | Change                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/support/actionlint/tar-executable.ts`           | New. Exports `tarExecutable(platform: NodeJS.Platform, systemRoot: string \| undefined): string` with a `/** … */` doc block that says why (GNU tar and `D:`). Explicit return type.                                                                                                                      |
| `scripts/actionlint.mts`                             | Header comment (lines 1-2, before the imports). Import `tarExecutable` from `../src/support/actionlint/tar-executable.js`. In `extractArchive`, `const tar = tarExecutable(process.platform, process.env.SystemRoot);` before the `if`, and `spawnSync(tar, …)` at lines 136 and 145 in place of `"tar"`. |
| `tests/unit/actionlint-tar.spec.ts`                  | New. Five cases from section 6.                                                                                                                                                                                                                                                                           |
| `docs/plans/2026-12-10-p1-windows-actionlint-tar.md` | This plan. Committed first, in its own docs commit.                                                                                                                                                                                                                                                       |

Header comment text for `scripts/actionlint.mts` (added above the imports):

```ts
// Windows tar: zip/tar extraction uses %SystemRoot%\System32\tar.exe on win32 (bsdtar), as in
// Jayami123/k6-load-concurrency-suite scripts/actionlint.mts tarExecutable(). Git Bash's GNU tar reads "D:" as a remote host.
```

Not touched: `package.json`, `package-lock.json`, `.github/workflows/*`, `eslint.config.js`, `tsconfig.json`, anything under `node_modules/qa-portfolio-harness`, product forks, lane A's files.

## 8. Locators

n/a: no UI or browser test is involved.

## 9. Oracle design

- Primary oracle: `npm test` (`playwright test --project=unit`) passes, including the five cases in `tests/unit/actionlint-tar.spec.ts`. Before the change, the test file does not exist, so the new cases are the negative control: they fail to import until the helper exists.
- Secondary oracle: `npm run lint:actions; echo exit=$?` on Linux prints the actionlint run and `exit=0`, as in probe 3. This shows the Linux path is unchanged.
- Tertiary oracle: `npm run typecheck` passes (checks `src/` and `scripts/` under `strict`).
- Windows oracle (owner step, section 15): `npm run check` on Git Bash does not print `tar: Cannot connect to D: resolve failed`.

## 10. Test data, isolation, cleanup and leak check

n/a: the unit tests create no files and no network calls. The helper is pure. The Linux `lint:actions` run writes only `node_modules/.bin/actionlint` (git-ignored). Before the real commit, `git status --porcelain` must show only the paths in section 7. `.env` is git-ignored and must not be added.

## 11. Known-bug handling

n/a: the bug is a Windows-only tool-resolution issue, not a product bug. There is no known failing product test to tag.

## 12. CI job design

No workflow change. The `e2e / lint` job runs on Ubuntu and calls `./actionlint` directly (`.github/workflows/e2e.yml:144-157`), so it never reaches `scripts/actionlint.mts`. The change is therefore covered by the unit test in `npm test`, which the lint job does not run. This is intended: the fix is for local Windows runs.

## 13. Risks and unknowns (each with a probe)

1. **Windows bsdtar cannot read the actionlint zip.** Probe: not run here (no Windows host). Owner step in section 15 runs `npm run check` on Git Bash. If it fails with a different tar error, stop and report the output.
2. **`SystemRoot` is not set in a non-standard shell.** Probe: not run. The helper throws with a clear message (section 3), so the failure is explicit rather than silent.
3. **Stacking on lane A.** Probe 1: this branch is built on `e4a8ad9`. If lane A gets new commits, merge `origin/fix/2026-12-10-p1-npm-audit-cross-spawn` into this branch (merge commit; never rebase or force-push). Lane A and this lane touch different files (`package-lock.json` only for A; `scripts/actionlint.mts` and new files for B), so a conflict is not expected. Probe: `git diff --stat origin/fix/2026-12-10-p1-npm-audit-cross-spawn...HEAD` must list only this lane's paths after the build.
4. **`path.win32` on a real Windows host.** Probe 9 shows the Linux output only. On Windows, `path.win32.join` and `path.join` are the same function (both use `\`), so the result matches P6. Not run on Windows.
5. **Type-check of `process.platform` as `NodeJS.Platform`.** `@types/node` is `^22` (`package.json:45`). Probe: `npm run typecheck` after the build. If the type rejects `"darwin"` or `"linux"` in the tests, the test uses the `NodeJS.Platform` union directly and this is rechecked then.
6. **Strict lint on the new test.** `tseslint.configs.strictTypeChecked` and `playwright/require-tags` apply to `tests/**/*.ts` (`eslint.config.js`). Probe: `npm run lint` after the build. The test uses `test.describe(…, { tag: ["@unit"] }, …)` as in `tests/unit/medusa-money.spec.ts`.

## 14. Build steps

Run from `/home/user/wt-b` on this branch. Stop and report any output that differs from the expected result.

1. Create `src/support/actionlint/tar-executable.ts` with the helper in section 3. Explicit return type on every function.
2. Create `tests/unit/actionlint-tar.spec.ts` with the five cases in section 6.
3. Run `npm test` (runs all unit tests through the npm script; Playwright is not called directly). Expect the five `actionlint-tar` cases to pass.
4. Edit `scripts/actionlint.mts`: add the header (section 7), the import, the `const tar` line, and replace `"tar"` with `tar` at lines 136 and 145 (now shifted by the import and header lines).
5. Run `npm test` and expect all unit tests to pass.
6. Run `npm run typecheck`, `npm run lint`, and `npx prettier --check .`.
7. Run `npm run lint:actions; echo exit=$?` and expect `exit=0`.
8. Run `npm run check` and expect exit 0.
9. Check the diff with `git diff --stat` and `git status --porcelain`.

## 15. Verification plan

Hard gate before any push. Paste the real output.

1. `npm test` (all unit tests) passes, including the five `actionlint-tar` cases.
2. `npm run check` passes on Linux (lint, prettier, typecheck, `lint:actions`).
3. `npm run lint:actions; echo exit=$?` prints the actionlint run and `exit=0`.
4. **Windows owner step (not run by the agent):** on a Windows machine with Git Bash, `git checkout fix/2026-12-10-p1-windows-actionlint-tar && npm ci && npm run check`. The output must not contain `tar: Cannot connect to D: resolve failed`. If `npm run check` fails for another reason, report that output.
5. The PR targets `main`, and its body says "includes #A (fix/2026-12-10-p1-npm-audit-cross-spawn); merge after #A". Merge lane A first, then this PR.

## 16. Commit plan (Conventional, lowercase, explicit paths, never `git add -A`)

1. `docs(p1): plan the windows tar fix for actionlint`. Adds only `docs/plans/2026-12-10-p1-windows-actionlint-tar.md`.
2. `fix(ci): use the windows system tar to unpack actionlint`. Adds `src/support/actionlint/tar-executable.ts`, `tests/unit/actionlint-tar.spec.ts` and `scripts/actionlint.mts`, by path.

No trailers of any kind (`AGENTS.md`): no `Co-Authored-By`, `Signed-off-by`, `Claude-Session` or generated-by lines.

## 17. Docs and ADR

n/a: no ADR is needed. The plan file is the record. `docs/cloud-environments.md` is not changed.

## 18. Will NOT do

- Not change `.github/workflows/e2e.yml` (the Linux lint job never calls this code).
- Not add a Windows CI runner.
- Not copy P6's third header line (`Runs with plain node`), because P1 runs through `tsx`.
- Not change the actionlint version, its download script, or `ACTIONLINT_INSTALLER_SHA`.
- Not add a dependency or an `overrides` entry.
- Not touch lane A's `package-lock.json` change or the `main` branch.
- Not edit `node_modules/qa-portfolio-harness`, product forks or `.env`.
- Not push, merge or open a PR in this step.

## 19. Open questions

None.
