export const PLAYWRIGHT_JSON_REPORT_FILE = "test-results/results.json";
export const PLAYWRIGHT_JUNIT_REPORT_FILE = "test-results/junit.xml";

const P1_PW_REPORT_ID_ENV = "P1_PW_REPORT_ID";

function playwrightReportSuffix(env: EnvLike = process.env): string | undefined {
  const raw = env[P1_PW_REPORT_ID_ENV];
  if (raw === undefined) {
    return undefined;
  }
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function resolvePlaywrightJsonReportFile(): string {
  const suffix = playwrightReportSuffix();
  return suffix === undefined ? PLAYWRIGHT_JSON_REPORT_FILE : `test-results/results-${suffix}.json`;
}

export function resolvePlaywrightJUnitReportFile(): string {
  const suffix = playwrightReportSuffix();
  return suffix === undefined ? PLAYWRIGHT_JUNIT_REPORT_FILE : `test-results/junit-${suffix}.xml`;
}

export function resolvePlaywrightBlobReportDir(): string {
  const suffix = playwrightReportSuffix();
  return suffix === undefined ? "blob-report" : `blob-report-${suffix}`;
}

type EnvLike = Readonly<Record<string, string | undefined>>;

/**
 * The blob zip file name for this job, or undefined to keep Playwright's default. Playwright names an
 * unfiltered run `report.zip` and a `--project` run `report-<project>.zip`, so jobs that share those
 * filters would write the same name, and an artifact merge keeps only one of them. A job that sets
 * `P1_PW_REPORT_ID` gets `report-<id>.zip`, unique per job and browser like its blob directory.
 */
export function resolvePlaywrightBlobReportFile(env: EnvLike = process.env): string | undefined {
  const suffix = playwrightReportSuffix(env);
  if (suffix === undefined) {
    return undefined;
  }
  return `report-${suffix.replace(/[^A-Za-z0-9._-]+/gu, "-")}.zip`;
}

export interface PlaywrightJobSummaryFormatOptions {
  readonly browserLabel?: string;
  readonly elapsedSeconds?: number;
}

export interface PlaywrightRunTotals {
  readonly passed: number;
  readonly failed: number;
  readonly flaky: number;
  readonly expectedFailures: number;
  readonly skipped: number;
}

export interface KnownProductBugRow {
  readonly title: string;
  readonly issueId: string;
  readonly issue: string;
}

export interface PlaywrightJobSummary {
  readonly totals: PlaywrightRunTotals;
  readonly knownProductBugs: readonly KnownProductBugRow[];
}

const ISSUE_ANNOTATION_TYPE = "issue";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function issueIdFromDescription(description: string): string {
  const beforeColon = description.split(":")[0];
  const trimmed = (beforeColon ?? description).trim();
  return trimmed === "" ? description : trimmed;
}

function titleId(title: string): string {
  const first = title.trim().split(/\s+/)[0];
  return first ?? title;
}

function collectIssueDescription(annotations: unknown): string | undefined {
  if (!Array.isArray(annotations)) {
    return undefined;
  }
  for (const annotation of annotations) {
    if (!isRecord(annotation)) {
      continue;
    }
    if (asString(annotation.type) !== ISSUE_ANNOTATION_TYPE) {
      continue;
    }
    const description = asString(annotation.description);
    if (description !== undefined && description.trim() !== "") {
      return description;
    }
  }
  return undefined;
}

function walkSuites(
  suites: unknown,
  onSpec: (title: string, testNode: Record<string, unknown>) => void,
): void {
  if (!Array.isArray(suites)) {
    return;
  }
  for (const suite of suites) {
    if (!isRecord(suite)) {
      continue;
    }
    const specs = suite.specs;
    if (Array.isArray(specs)) {
      for (const spec of specs) {
        if (!isRecord(spec)) {
          continue;
        }
        const title = asString(spec.title) ?? "";
        const tests = spec.tests;
        if (!Array.isArray(tests)) {
          continue;
        }
        for (const testNode of tests) {
          if (isRecord(testNode)) {
            onSpec(title, testNode);
          }
        }
      }
    }
    walkSuites(suite.suites, onSpec);
  }
}

export function parsePlaywrightJsonReport(raw: unknown): PlaywrightJobSummary {
  if (!isRecord(raw)) {
    throw new Error("Playwright JSON report root must be an object");
  }
  const totals: {
    passed: number;
    failed: number;
    flaky: number;
    expectedFailures: number;
    skipped: number;
  } = {
    passed: 0,
    failed: 0,
    flaky: 0,
    expectedFailures: 0,
    skipped: 0,
  };
  const knownProductBugs: KnownProductBugRow[] = [];
  const seenBugs = new Set<string>();

  walkSuites(raw.suites, (title, testNode) => {
    const status = asString(testNode.status);
    const expectedStatus = asString(testNode.expectedStatus);
    if (status === "skipped") {
      totals.skipped += 1;
      return;
    }
    if (status === "flaky") {
      totals.flaky += 1;
      return;
    }
    if (status === "unexpected") {
      totals.failed += 1;
      return;
    }
    if (status === "expected" && expectedStatus === "failed") {
      totals.expectedFailures += 1;
      const issue = collectIssueDescription(testNode.annotations);
      if (issue !== undefined) {
        const key = `${title}\n${issue}`;
        if (!seenBugs.has(key)) {
          seenBugs.add(key);
          knownProductBugs.push({
            title,
            issueId: issueIdFromDescription(issue),
            issue,
          });
        }
      }
      return;
    }
    if (status === "expected") {
      totals.passed += 1;
    }
  });

  return { totals, knownProductBugs };
}

export function totalTestsInSummary(summary: PlaywrightJobSummary): number {
  const { totals } = summary;
  return totals.passed + totals.failed + totals.flaky + totals.expectedFailures + totals.skipped;
}

function formatSummaryHeading(options: PlaywrightJobSummaryFormatOptions | undefined): string {
  const browserLabel = options?.browserLabel?.trim();
  const elapsed = options?.elapsedSeconds;
  const hasBrowser = browserLabel !== undefined && browserLabel !== "";
  const hasElapsed = elapsed !== undefined && Number.isFinite(elapsed) && elapsed >= 0;
  if (!hasBrowser && !hasElapsed) {
    return "## Playwright results";
  }
  const parts: string[] = [];
  if (hasBrowser) {
    parts.push(browserLabel);
  }
  if (hasElapsed) {
    parts.push(`${String(Math.round(elapsed))}s wall-clock`);
  }
  return `## Playwright results (${parts.join(", ")})`;
}

export function formatPlaywrightJobSummary(
  summary: PlaywrightJobSummary,
  options?: PlaywrightJobSummaryFormatOptions,
): string {
  const { totals, knownProductBugs } = summary;
  const compact =
    knownProductBugs.length === 0
      ? "Known product bugs still reproducing: none"
      : `Known product bugs still reproducing: ${knownProductBugs
          .map((row) => `${titleId(row.title)} (${row.issueId})`)
          .join(", ")}`;
  const lines = [
    formatSummaryHeading(options),
    "",
    "| passed | failed | flaky | expected failures |",
    "| ---: | ---: | ---: | ---: |",
    `| ${String(totals.passed)} | ${String(totals.failed)} | ${String(totals.flaky)} | ${String(totals.expectedFailures)} |`,
    "",
    compact,
  ];
  if (knownProductBugs.length > 0) {
    lines.push("");
    for (const row of knownProductBugs) {
      lines.push(`- ${row.title} (${row.issueId})`);
    }
  }
  lines.push("");
  return lines.join("\n");
}
