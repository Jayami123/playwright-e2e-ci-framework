# Changelog

## Unreleased

- Harness pinned to v0.2.9 (Medusa adapter). CI stubs `products/medusa-dtc-starter` (the v0.2.9 default Medusa root) instead of `products/medusa`. No Medusa tests yet.
- Visual CI: a `visual:test` Docker step in each product job and an `e2e / visual` aggregator that fails when a requested visual run did not pass.
- `Update visual baselines` workflow: regenerates one product's baselines on a feature branch and uploads the changed PNGs for review (never commits).
- GitHub Pages publishes the merged report with traces and videos removed, behind a secret-scan gate.
- Allure 3 report published under `/allure/` beside the Playwright report: enriched by epic, feature, story, severity, test id, links, known issues and categories, with trend history carried between deploys ([ADR 0019](docs/adr/0019-allure-report.md)). Traces, videos and Google Tag Manager analytics are removed from the public site, and the scrubbed report is an Actions artifact (`allure-report`, 14 days).
- Documenso (VIS-001..005, X01..X07) and Twenty (VIS-001..004, I18N-001..002, X01..X06) visual, i18n and a11y cases, with known-bug evidence attached to the Playwright report.
- Browser installs and apt downloads retry on transient failures.
- Nightly runs publish their Chromium and Firefox Playwright and Allure reports under `/nightly/`, with their own Allure trend. Each Pages build restores the other report's pages, so neither run removes the other ([ADR 0020](docs/adr/0020-nightly-report-on-pages.md)).
- Blob reports are named after their job (`report-<id>.zip`). A Pages build fails on duplicate names instead of silently dropping a report.
