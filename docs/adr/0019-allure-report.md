# 0019. Allure 3 report published beside the Playwright report

- Status: Accepted
- Date: 2026-12-10
- See also: [ADR 0020](0020-nightly-report-on-pages.md) for the nightly report under `nightly/`, and for how each Pages build keeps the other report. The steps below describe the main variant.

## Context

The Playwright HTML report is the public view of every run, but it has no trends, no grouping by feature or severity, and no record of which known product bug a failure matches. Allure 3 adds those views. Its output is a static site, so it can sit beside the Playwright report on GitHub Pages. It also embeds Google Tag Manager analytics and, by default, keeps traces and videos. A public site must not carry either.

## Decision

- **Two reports, one source.** The Playwright HTML report stays at the site root. Allure 3 (`allure` 3.34.1, `allure-playwright` 3.16.0) is written by the same `playwright.merge.config.ts` reporter list during `merge-reports`, so both reports come from the same merged blob reports. The live-Cal `merge-reports` job uses the same config; it writes `allure-results` that nothing uploads.
- **Enrichment before generation.** `scripts/allure-enrich.mts` rewrites each `*-result.json` (`src/core/allure-enrich.ts`, pure functions):
  - **Epic** is the product: the first `tests/<product>/` folder, else the Playwright project prefix. **Feature** is the area folder (`tests/<product>/<area>/`), or the file name for files directly under a product. **Story** is the innermost `describe` block.
  - **Severity** comes from a `P0`..`P3` priority annotation (blocker, critical, normal, minor). Without one, `@smoke` is critical and everything else keeps its own or defaults to normal.
  - **`testId`** and `ALLURE_ID` labels come from the `testId` annotation. **Tags** are normalised.
  - **Links** come from `issue`, `known-issue` and `observation` annotations: a URL as written, else the `docs/observations/` file that names the id. Annotations added at runtime are joined from the Playwright JSON report, which `allure-playwright` cannot see.
  - **Known issues** become `knownIssue` labels. `known-issue-rules.json` is written next to the results and read by `allurerc.mjs`, so the Allure known-issue resolution is built from the current annotations every run.
  - **Categories** (first match wins) are: known product bugs, visual diffs, accessibility violations, test and infrastructure defects (timeouts, connection errors, setup failures), then product defects.
- **Trends through the published history.** `allurerc.mjs` appends to `allure-history/history.jsonl` (`historyLimit` 30). Pages-build downloads `allure/history/history.jsonl` from the last deploy before generating, and publishes the updated file in the same place afterwards. A 404 on the first deploy starts an empty history. A download failure, or a file with a line that is not a JSON object, is discarded with a warning (`scripts/allure-history.mts`), so it never blocks a deploy. `known-issues.json` is an output of `allure generate`, not an input, so it is not persisted.
- **Public safety.** Pages-build is the only publisher, and it runs these steps in order:
  1. `allure-enrich --public` removes Playwright trace and video attachments (`.zip`, `.webm`, `.mp4`, and the `trace` and `video` names) from results and containers, at any depth, deletes their files, and fails if one is still referenced. Screenshots, Markdown and text attachments stay, because the Playwright report already publishes them.
  2. `prepare-pages-report.mts` removes the Google Tag Manager loader script and the inline `gtag` init from every Allure HTML page, then fails if any file in the site still contains `googletagmanager` or `gtag(`, or if a trace, video or zip remains.
  3. `scan-report-secrets.mts` scans the whole site, which includes `allure/`, before anything is uploaded.
  4. Only the scrubbed `site/allure` tree is uploaded as the `allure-report` artifact (14 days). The whole `site/` is deployed as the Pages artifact (ADR 0020).

## Alternatives

- **Allure 2 classic or the default plugin set:** not used. The awesome plugin is the one that groups by epic, feature and story, and the default agent plugin writes an extra single-file index and results file, which is switched off in `allurerc.mjs`.
- **Publish traces and videos in Allure:** rejected. They can contain cookies, request bodies and typed input. The Playwright report already omits them.
- **Turn analytics off through the `allure` config:** not possible. The awesome and dashboard plugins hard-code `analyticsEnable: true` (no option), so the HTML is changed after generation and checked.
- **Persist `known-issues.json`:** rejected. It is derived from the current run's annotations.
- **Serialise pages-build without history:** rejected. Two overlapping runs would both extend the same history. The `pages-build` concurrency group prevents that.

## Consequences

- Pages-build takes longer (allure generate runs over every result). The job timeout is 20 minutes.
- A new analytics snippet in Allure's HTML would fail the build (the site check), not leak. Allure upgrades need a local run of `npm run allure:generate` followed by the prepare step.
- History depends on the last successful deploy. A failed deploy keeps the previous history.
- The root Allure summary page has no `<title>` (Allure writes an empty one). The awesome and dashboard pages are titled.
