# 0020. Nightly report on the same Pages site, with its own history

- Status: Accepted
- Date: 2026-12-10

## Context

Nightly runs (the `schedule` trigger, and a manual run with `browser_matrix`) run Chromium and Firefox for every product, so they produce more results than a push to `main`. They published nothing. Their blob reports were not uploaded, and pages-build ran only on push. A GitHub Pages deploy replaces the whole site, so a second publisher must keep the pages of the first. Trends from different pipelines are not comparable (different browsers and test counts), so each pipeline keeps its own history.

Playwright names a blob zip from the command filters: `report.zip` for an unfiltered run and `report-<project>.zip` for a `--project` run. A pages-build merges every blob artifact into one directory, so two artifacts with the same zip name would silently keep only one of them. The jobs did not collide, because their filters differ, but the names depended on which filters a job happened to use (the visual names depend on a hash of the test directory).

## Decision

- **Two variants on one site.** `main` (push to `main`) owns the site root: the Playwright HTML report at `/` and the Allure report at `/allure/`. `nightly` (schedule, or `workflow_dispatch` with `browser_matrix` on `main`) owns `nightly/`: the Playwright HTML report at `/nightly/` and Allure at `/nightly/allure/`. The variant is set by `P1_REPORT_VARIANT` (`src/core/pages-restore.ts`).
- **Separate launches.** The nightly Allure report is titled "P1 E2E nightly — Chromium and Firefox" (`allurerc.mjs`), and its `environment.properties` records `Pipeline=nightly` (`main push` for the main variant). Its history is `nightly/allure/history/history.jsonl`, fetched and published separately, so the main trend never receives nightly points.
- **Blobs for nightly.** Each matrix browser on `main` uploads its blob directory as `blob-nightly-<product>-<browser>`, kept 3 days. Pull requests and other branches upload none. Every blob-producing job sets `P1_PW_REPORT_ID`, and the blob reporter then writes `report-<id>.zip` (`playwright.config.ts`). Each blob zip name is unique per job and browser.
- **One build at a time.** pages-build (concurrency group `pages-build`, unchanged) runs these steps:
  1. Download every `blob-*` artifact into its own directory. Fail if two zips share a name, otherwise copy them into one directory.
  2. `scripts/restore-pages-site.mts restore <variant> site`. Picks the most recent run of this workflow on `main` whose pages-build succeeded and whose `github-pages-<run_attempt>` artifact has not expired (`selectRestorableRun`, pure and tested). It extracts that artifact's tar into `site/`, then removes what this variant replaces: `main` removes everything except `nightly/`, `nightly` removes only `nightly/`. If nothing can be restored, it logs a warning and continues with an empty site.
  3. Merge the blobs into `report-build/` (Playwright HTML), fetch the variant's history, run `allure-enrich --public`, and generate Allure into `report-build/allure/`.
  4. `restore-pages-site.mts place <variant> report-build site`. Copies the build into the root (`main`) or into `site/nightly/` (`nightly`).
  5. `prepare-pages-report.mts site` and `scan-report-secrets.mts site`, over the whole site including the restored part. Both are idempotent.
  6. Upload `allure-report` (the variant's own Allure tree, 14 days), and the Pages artifact `site` with `retention-days: 30`, so the other variant's next run can restore it.
- **Permissions.** pages-build gains `actions: read`, which lists previous runs and downloads their Pages artifact through `GITHUB_TOKEN`. Nothing else changes. `pages-deploy` is unchanged.
- **Scrub covers every depth.** `prepare-pages-report.mts` removes traces, trace directories, videos and zip files anywhere in the site, not only at the root. The nightly subtree is therefore scrubbed like the root, and the final check is unchanged.

## Alternatives

- **A second Pages site or repository.** Rejected. Pages serves one site per repository, and a second URL would split the reports.
- **Build both variants in one job.** Rejected. Every run would need both blob sets, and the nightly and push runs would take each other's time.
- **Write nightly into the root history.** Rejected. It would mix browsers and test counts into the push trend.
- **Carry the other variant in an artifact of the same run.** Rejected. Runs of different events do not share artifacts, so the previous deploy is the only place to find the other variant's pages.

## Consequences

- pages-build calls the Actions API. If the call fails, the other variant's pages are missing until its next run (a warning is logged, the build still succeeds).
- Restore uses the newest successful build. If a deploy is still running when the next build starts, the restored part can be one deploy old. The `pages-build` group serialises builds but not deploys, so this window is accepted.
- Pages artifacts now last 30 days (the action default is 1). A variant that has not run for longer than that reappears at its next run.
- Before the first push to `main` after this change, the only restorable artifacts are the 1-day artifacts of earlier deploys, which have likely expired. A nightly run in that window publishes `nightly/` only, and the root reappears on the next push to `main`.
- A duplicate blob zip name now fails pages-build, where it previously dropped a report without a message.
- The restored content is re-scrubbed and re-scanned on every build, so a restored page is checked the same way as a new one.
