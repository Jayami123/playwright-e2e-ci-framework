# P1 lane F: audit of the 2026-12-10 run (plan)

## Context

This lane records the 2026-12-10 P1 run. The audit record itself is [docs/observations/2026-12-10-p1-audit.md](../observations/2026-12-10-p1-audit.md): findings summary, worker probe, final proof, leak gates, flake log, owner rulings, backlog and report-format judgements. This plan states what the lane changes and how it is built. It repeats no figures from the audit.

The lane changes no test, no workflow, no config and no README text.

## 1. Header

- Repo: the owner's P1 repository, `playwright-e2e-ci-framework`.
- Branch: `docs/2026-12-10-p1-audit-findings`, from `origin/chore/2026-12-10-p1-remove-medusa-x04-x05` (`da16313`), with `origin/main` (`af3851a`) merged in. Merge was clean.
- Status: two commits, built as in section 14. Not pushed until the checks pass.
- Plan file: `docs/plans/2026-12-10-p1-audit-findings.md`.
- Audit file: `docs/observations/2026-12-10-p1-audit.md`.
- Commit identity: the repo-local identity for this checkout, as the run brief requires.

## 2. Probe findings

Recorded in the audit file, sections "Worker probe", "Final proof at two workers" and "Leak gates". Not repeated here.

## 3. Resolved decisions

1. The audit is an observation record, not a plan. It goes under `docs/observations/`, and this file is the plan.
2. No standalone flake-log file. The flake log is a section of the audit file.
3. Draft issue IDs are not listed. The public and held drafts are listed in `docs/upstream/README.md` (added in #78, not on this branch). Private-first items have no IDs in the repo.
4. The pending required-check action is recorded as "not yet required; the owner adds it in the protect-main ruleset".
5. The README is not edited.
6. The Allure and HTML/PDF judgements are in the audit file. No change is proposed to ADR 0019 or 0020, and no HTML or PDF artifact is built.

## 4. Goal and scope

Goal: put the run's record in the repo, in the observations folder, with this plan beside it.

In scope: the two files above.

Out of scope: tests, workflows, `playwright.config.ts`, README, CHANGELOG (pin mismatch is backlog only), ADRs, the product forks, `node_modules`, any Playwright, harness, docker or product run.

## 5. Test-case mapping

n/a: no test cases are added or changed.

## 6. Extra cases

n/a.

## 7. Architecture (every file touched)

| File                                         | Change                    | Commit |
| -------------------------------------------- | ------------------------- | ------ |
| `docs/observations/2026-12-10-p1-audit.md`   | Create: the audit record. | 1      |
| `docs/plans/2026-12-10-p1-audit-findings.md` | Create: this plan.        | 2      |

## 8. Locators

n/a.

## 9. Oracle design

n/a: no assertion changes. The counts in the audit come from the three `git grep` commands in its "Test counts" section, re-run on this branch.

## 10. Test data, isolation, cleanup and leak check

n/a: no data change. Leak figures are recorded in the audit only.

## 11. Known-bug handling

n/a: no `test.fail`, `test.fixme` or `test.skip` is added or removed.

## 12. CI job design

No workflow edit. CI keeps retries 2 with `failOnFlakyTests`. The Medusa job stays at one worker (owner ruling, recorded in the audit).

### 12.1 Edits

None.

### 12.2 Required check

Pending owner action, recorded in the audit. Not yet required; the owner adds `e2e / medusa-self-hosted` in the protect-main ruleset.

### 12.3 Adjustments

n/a.

## 13. Risks and unknowns

1. Local proof runs passed no retry flag (`CI` unset, config retries 0). CI retries are 2 with `failOnFlakyTests`. The local proof does not exercise that.
2. Four-worker failures are labelled from load, not rerun.
3. P1-TW-CSV-X02 is an open candidate, not a confirmed product bug.

## 14. Build steps

1. Confirm the branch and that the two new files are the only untracked changes.
2. Run the forbidden-word check on both files.
3. Run `npm run check`. It must exit 0.
4. Commit 1: `git add docs/observations/2026-12-10-p1-audit.md`, then commit.
5. Commit 2: `git add docs/plans/2026-12-10-p1-audit-findings.md`, then commit.
6. Fetch, merge `origin/main` and `origin/chore/2026-12-10-p1-remove-medusa-x04-x05`. On a conflict, abort the merge and report.
7. Run `npm run check` again.
8. Push with `git push -u origin docs/2026-12-10-p1-audit-findings`. Never force. One retry on a network error only.

## 15. Verification plan

- `npm run check` exits 0, before the commits and after the merges.
- The three `git grep` counts in the audit sum to 180.
- A case-insensitive search of both files for tool names, the banned words in the repo rules, machine-local temporary paths and the personal name prints nothing.
- `git log --format='%an <%ae> | %cn <%ce> | %s' origin/main..HEAD` and a search of the message bodies for co-author, sign-off or generated lines.

## 16. Commit plan

1. `docs(observations): add the 2026-12-10 p1 audit and flake log`. Adds `docs/observations/2026-12-10-p1-audit.md`.
2. `docs(plans): plan the p1 audit findings lane`. Adds `docs/plans/2026-12-10-p1-audit-findings.md`.

No trailers of any kind. Paths are added explicitly, never `-A`. No force-push.

## 17. Docs and ADR

- README: no edit (owner ruling via coordinator).
- CHANGELOG: no edit. The pin mismatch (v0.2.9 against `package.json` v0.3.0) is backlog only.
- ADR 0019 and 0020: no change.
- `docs/observations/`: one new file, the audit.

## 18. Will NOT do

- No README, CHANGELOG or ADR edit.
- No draft issue IDs and no private-first IDs in the repo.
- No rendered HTML or PDF.
- No test, workflow or config change.
- No Playwright, harness, docker or product run.
- No ruleset write attempt.
- No force-push.

## 19. Open questions

None that the files cannot settle. Items the owner has ruled on are recorded in the audit file, and backlog ordering is left open there by ruling.
