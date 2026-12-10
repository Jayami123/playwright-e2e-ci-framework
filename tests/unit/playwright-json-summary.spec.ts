import { expect, test } from "@playwright/test";
import {
  formatPlaywrightJobSummary,
  parsePlaywrightJsonReport,
  resolvePlaywrightBlobReportFile,
  totalTestsInSummary,
} from "../../src/core/playwright-json-summary.js";

const sampleReport = {
  suites: [
    {
      title: "tests/cal/tz-i18n/dst.spec.ts",
      specs: [
        {
          title: "P1-CAL-DST-001 Spring-forward day shows no phantom slot",
          tests: [{ status: "expected", expectedStatus: "passed", annotations: [] }],
        },
        {
          title: "P1-CAL-DST-002 Fall-back day: the duplicated hour is unambiguous",
          tests: [
            {
              status: "expected",
              expectedStatus: "failed",
              annotations: [
                {
                  type: "issue",
                  description:
                    "P7-OBS-CAL-DST-002: both 01:30 instants listed, POST /api/book/event 409",
                },
              ],
            },
          ],
        },
        {
          title: "P1-CAL-DST-003 Cross-hemisphere viewer on DST day",
          tests: [
            {
              status: "expected",
              expectedStatus: "failed",
              annotations: [
                {
                  type: "issue",
                  description: "P7-OBS-CAL-DST-003: organiser slots one hour early",
                },
              ],
            },
          ],
        },
      ],
      suites: [
        {
          title: "nested",
          specs: [
            {
              title: "P1-CAL-TZ-003 Half-hour and 45-minute offsets (Asia/Kathmandu)",
              tests: [
                {
                  status: "expected",
                  expectedStatus: "failed",
                  annotations: [
                    {
                      type: "issue",
                      description: "P7-OBS-CAL-TZ-003: first slot 15 min off organiser grid",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      title: "flaky-and-fail",
      specs: [
        {
          title: "unrelated pass",
          tests: [{ status: "expected", expectedStatus: "passed", annotations: [] }],
        },
        {
          title: "unexpected boom",
          tests: [{ status: "unexpected", expectedStatus: "passed", annotations: [] }],
        },
        {
          title: "flaky once",
          tests: [{ status: "flaky", expectedStatus: "passed", annotations: [] }],
        },
        {
          title: "skipped setup",
          tests: [{ status: "skipped", expectedStatus: "passed", annotations: [] }],
        },
      ],
    },
  ],
};

test.describe("Playwright JSON job summary", () => {
  test("counts passed, failed, flaky, and expected failures", { tag: ["@unit"] }, () => {
    const summary = parsePlaywrightJsonReport(sampleReport);
    expect(summary.totals).toEqual({
      passed: 2,
      failed: 1,
      flaky: 1,
      expectedFailures: 3,
      skipped: 1,
    });
    expect(totalTestsInSummary(summary)).toBe(8);
    expect(summary.knownProductBugs.map((row) => `${row.title} (${row.issueId})`)).toEqual([
      "P1-CAL-DST-002 Fall-back day: the duplicated hour is unambiguous (P7-OBS-CAL-DST-002)",
      "P1-CAL-DST-003 Cross-hemisphere viewer on DST day (P7-OBS-CAL-DST-003)",
      "P1-CAL-TZ-003 Half-hour and 45-minute offsets (Asia/Kathmandu) (P7-OBS-CAL-TZ-003)",
    ]);
  });

  test("formats a job summary line from the parsed report", { tag: ["@unit"] }, () => {
    const markdown = formatPlaywrightJobSummary(parsePlaywrightJsonReport(sampleReport));
    expect(markdown).toContain("| 2 | 1 | 1 | 3 |");
    expect(markdown).toContain(
      "Known product bugs still reproducing: P1-CAL-DST-002 (P7-OBS-CAL-DST-002), P1-CAL-DST-003 (P7-OBS-CAL-DST-003), P1-CAL-TZ-003 (P7-OBS-CAL-TZ-003)",
    );
  });

  test("formats browser label and elapsed seconds in the heading", { tag: ["@unit"] }, () => {
    const markdown = formatPlaywrightJobSummary(parsePlaywrightJsonReport(sampleReport), {
      browserLabel: "Firefox",
      elapsedSeconds: 142.6,
    });
    expect(markdown).toContain("## Playwright results (Firefox, 143s wall-clock)");
  });

  test("does not list an expected failure that unexpectedly passed", { tag: ["@unit"] }, () => {
    const summary = parsePlaywrightJsonReport({
      suites: [
        {
          specs: [
            {
              title: "P1-CAL-DST-002 Fall-back day: the duplicated hour is unambiguous",
              tests: [
                {
                  status: "unexpected",
                  expectedStatus: "failed",
                  annotations: [
                    {
                      type: "issue",
                      description: "P7-OBS-CAL-DST-002: both 01:30 instants listed",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(summary.totals.failed).toBe(1);
    expect(summary.totals.expectedFailures).toBe(0);
    expect(summary.knownProductBugs).toEqual([]);
    expect(formatPlaywrightJobSummary(summary)).toContain(
      "Known product bugs still reproducing: none",
    );
  });
});

test.describe("Playwright blob report file name", () => {
  test("names the zip after the job when P1_PW_REPORT_ID is set", { tag: ["@unit"] }, () => {
    expect(resolvePlaywrightBlobReportFile({ P1_PW_REPORT_ID: "visual-cal" })).toBe(
      "report-visual-cal.zip",
    );
    expect(resolvePlaywrightBlobReportFile({ P1_PW_REPORT_ID: "firefox" })).toBe(
      "report-firefox.zip",
    );
  });

  test("keeps Playwright's default when the job has no report id", { tag: ["@unit"] }, () => {
    expect(resolvePlaywrightBlobReportFile({})).toBeUndefined();
    expect(resolvePlaywrightBlobReportFile({ P1_PW_REPORT_ID: "   " })).toBeUndefined();
  });

  test("keeps the zip name a plain file name", { tag: ["@unit"] }, () => {
    expect(resolvePlaywrightBlobReportFile({ P1_PW_REPORT_ID: " a/b c.d " })).toBe(
      "report-a-b-c.d.zip",
    );
  });
});
