// Allure 3 report configuration. Run through `npm run allure:generate` after `npm run allure:enrich`.
//
// The results directory is `allure-results` unless P1_ALLURE_RESULTS_DIR is set (the same variable
// playwright.merge.config.ts and scripts/allure-enrich.mts read). Known-issue rules are produced by
// the enrichment step (`known-issue-rules.json` in the results directory) and read here.
//
// There is no quality gate: the report is always written, even when tests fail.
import { existsSync, readFileSync } from "node:fs";

const RESULTS_DIR = process.env.P1_ALLURE_RESULTS_DIR?.trim() || "allure-results";
const KNOWN_ISSUE_RULES = `${RESULTS_DIR}/known-issue-rules.json`;

const knownIssueRules = existsSync(KNOWN_ISSUE_RULES)
  ? JSON.parse(readFileSync(KNOWN_ISSUE_RULES, "utf8"))
  : [];

// P1_REPORT_VARIANT selects the nightly report (Chromium and Firefox, under nightly/ on Pages). Unset
// or "main" keeps the push-to-main report name, so local runs are unchanged.
const REPORT_NAME =
  process.env.P1_REPORT_VARIANT?.trim() === "nightly"
    ? "P1 E2E nightly — Chromium and Firefox"
    : "P1 E2E — Cal.com, Documenso, Twenty, Medusa";
const REPOSITORY_URL = "https://github.com/Jayami123/playwright-e2e-ci-framework";

export default {
  name: REPORT_NAME,
  output: "allure-report",
  resultsDir: RESULTS_DIR,
  // Persist allure-history/ between runs (see docs/ and the workflow). One line is appended per generate.
  historyPath: "allure-history/history.jsonl",
  historyLimit: 30,
  // Epic, feature and story come from the enrichment step. Labels map to behaviours in the report.
  plugins: {
    // Allure adds an agent plugin when none is configured. It writes an extra single-file index.html
    // and test-results.json beside the report, so it is switched off here.
    agent: { enabled: false },
    awesome: {
      options: {
        reportName: REPORT_NAME,
        reportLanguage: "en",
        theme: "auto",
        singleFile: false,
        groupBy: ["epic", "feature", "story"],
      },
    },
    dashboard: {
      options: {
        reportName: REPORT_NAME,
        reportLanguage: "en",
        singleFile: false,
      },
    },
  },
  // First matching rule wins. Failures not matched fall through to the Allure default categories.
  categories: [
    {
      name: "Known product bugs",
      matchers: { statuses: ["failed", "broken"], labels: { knownIssue: /.+/ } },
    },
    {
      name: "Visual diffs",
      matchers: {
        statuses: ["failed"],
        message: /toHaveScreenshot|Screenshot comparison|pixel|maxDiffPixel/i,
      },
    },
    {
      name: "Accessibility violations",
      matchers: { statuses: ["failed"], message: /axe|WCAG|accessibility|violation/i },
    },
    {
      // Playwright reports failed assertions, timeouts and hook errors as `failed` in Allure, so
      // infrastructure is also recognised by message. `broken` is Playwright's own timedOut status.
      name: "Test and infrastructure defects",
      matchers: [
        { statuses: ["broken"] },
        {
          statuses: ["failed"],
          message:
            /timeout|timed out|ECONNREFUSED|ECONNRESET|net::ERR_|browser has been closed|Target (page|context|browser).*closed|global ?setup|Setup failed/i,
        },
      ],
    },
    {
      name: "Product defects",
      matchers: { statuses: ["failed"] },
    },
  ],
  resolutions: {
    // Written by `allure generate` from the current run's known-issue results, never read back. It sits
    // in the results directory, not in allure-history/, so it is not part of the persisted history.
    knownIssuesPath: `${RESULTS_DIR}/known-issues.json`,
    // Known-issue ids are observation or bug ids. The template searches the repo for the id, which
    // finds the docs/observations file that names it. Per-test links point at the file directly.
    links: {
      issue: {
        urlTemplate: `${REPOSITORY_URL}/search?q=%s&type=code`,
        nameTemplate: "%s",
      },
      observation: {
        urlTemplate: `${REPOSITORY_URL}/search?q=%s&type=code`,
        nameTemplate: "%s",
      },
    },
    rules: knownIssueRules,
  },
};
