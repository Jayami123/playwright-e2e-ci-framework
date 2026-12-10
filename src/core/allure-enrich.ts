/**
 * Enrichment of Allure 3 results written by `allure-playwright`.
 *
 * Pure functions only: scripts/allure-enrich.mts does the file I/O. Every rule is idempotent, so
 * running the enrichment on its own output gives the same output again.
 *
 * Inputs per result:
 * - the `allure-playwright` result (labels, links, steps, parameters);
 * - the Playwright JSON report (`test-results/results.json`), which keeps annotations that a test
 *   pushes at runtime (`test.info().annotations.push`). `allure-playwright` only sees static ones.
 */

import { isPagesVariant, pipelineLabel } from "./pages-restore.js";

export const ALLURE_RESULTS_DIR_ENV = "P1_ALLURE_RESULTS_DIR";
export const DEFAULT_ALLURE_RESULTS_DIR = "allure-results";
/** Written next to the results by the CLI; read by allurerc.mjs to build Allure known-issue rules. */
export const KNOWN_ISSUE_RULES_FILE = "known-issue-rules.json";

/** Allure results directory: `P1_ALLURE_RESULTS_DIR` when set and non-empty, else the default. */
export function resolveAllureResultsDir(
  env: Readonly<Record<string, string | undefined>> = process.env,
): string {
  const raw = env[ALLURE_RESULTS_DIR_ENV]?.trim();
  return raw === undefined || raw === "" ? DEFAULT_ALLURE_RESULTS_DIR : raw;
}

export const REPOSITORY_URL = "https://github.com/Jayami123/playwright-e2e-ci-framework";
export const OBSERVATIONS_URL_PREFIX = `${REPOSITORY_URL}/blob/main/docs/observations/`;

/** Label names written by `allure-playwright` or by this module. */
export const LABEL = {
  ALLURE_ID: "ALLURE_ID",
  TEST_ID: "testId",
  TAG: "tag",
  SEVERITY: "severity",
  EPIC: "epic",
  FEATURE: "feature",
  STORY: "story",
  SUITE: "suite",
  SUB_SUITE: "subSuite",
  BROWSER: "browser",
  KNOWN_ISSUE: "knownIssue",
  PRIORITY: "priority",
} as const;

const PARAMETER_PROJECT = "Project";
const SMOKE_TAG = "smoke";

export const PRIORITY_SEVERITY: Readonly<Record<string, string>> = {
  P0: "blocker",
  P1: "critical",
  P2: "normal",
  P3: "minor",
};

const PRODUCT_NAMES: Readonly<Record<string, string>> = {
  cal: "Cal.com",
  documenso: "Documenso",
  twenty: "Twenty",
  medusa: "Medusa",
  unit: "Framework unit tests",
  setup: "Setup",
};

const AREA_NAMES: Readonly<Record<string, string>> = {
  a11y: "Accessibility",
  api: "API",
  auth: "Authentication",
  fixture: "Fixtures",
  fw: "Framework primitives",
  i18n: "Internationalisation",
  import: "CSV import",
  journeys: "User journeys",
  live: "Live data",
  "rate-limit": "Rate limiting",
  smoke: "Smoke",
  tz: "Time zones",
  "tz-i18n": "Time zones and i18n",
  visual: "Visual regression",
};

/** Annotation types the specs use. Anything else is ignored. */
export const ANNOTATION_TYPES: readonly string[] = [
  "testId",
  "priority",
  "issue",
  "observation",
  "known-issue",
  "axe-blocking",
  "cleanup-failed",
];
const LINKED_ANNOTATION_TYPES: ReadonlySet<string> = new Set([
  "issue",
  "known-issue",
  "observation",
]);
/** Link types this module owns. They are rebuilt from the annotations on every run. */
const MANAGED_LINK_TYPES: ReadonlySet<string> = new Set(["issue", "link"]);
/** Prefixes of the notes written for annotations that have no link. */
const KNOWN_ISSUE_NOTE = "Known issue: ";
const OBSERVATION_NOTE = "Observation: ";

export interface TestAnnotation {
  readonly type: string;
  readonly description: string;
}

export interface AllureLabel {
  readonly name: string;
  readonly value: string;
}

export interface AllureLink {
  readonly type?: string;
  readonly name?: string;
  readonly url: string;
}

export interface AllureParameter {
  readonly name: string;
  readonly value: string;
  readonly excluded?: boolean;
}

export interface AllureStepLike {
  readonly name: string;
}

/** The parts of an `*-result.json` this module reads. Every other field is kept untouched. */
export interface AllureResultFile extends Record<string, unknown> {
  readonly name: string;
  readonly status: string;
  readonly labels: readonly AllureLabel[];
  readonly links: readonly AllureLink[];
  readonly parameters: readonly AllureParameter[];
  readonly steps: readonly AllureStepLike[];
  readonly description?: string;
}

export interface DocFile {
  readonly fileName: string;
  readonly text: string;
}

export interface KnownIssueRecord {
  readonly type: "issue" | "observation";
  readonly description: string;
  /** Observation or bug id, e.g. `P7-OBS-DOC-2FA-002` or `MED-F-02`. Undefined when the text has none. */
  readonly id: string | undefined;
  /** Observation document that names the id, when one exists in docs/observations. */
  readonly docFileName: string | undefined;
}

export interface EnrichContext {
  /** Annotations keyed by {@link joinKeyFromResult}, read from the Playwright JSON report. */
  readonly annotationsByKey: ReadonlyMap<string, readonly TestAnnotation[]>;
  readonly docs: readonly DocFile[];
}

export interface RuntimeInfo {
  readonly nodeVersion: string;
  readonly platform: string;
  readonly osVersion?: string;
  readonly playwrightVersion?: string;
  readonly projects: readonly string[];
  readonly commitSha?: string;
  readonly branch?: string;
  /** Which pipeline produced the report: "main push" or "nightly" (see pipelineLabel). */
  readonly pipeline?: string;
  readonly ci?: {
    readonly serverUrl: string;
    readonly repository: string;
    readonly runId: string;
    readonly runNumber?: string;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function unique<T>(values: readonly T[], keyOf: (value: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const value of values) {
    const key = keyOf(value);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(value);
    }
  }
  return out;
}

/** Title-cases a folder or slug: `rate-limit` becomes `Rate Limit`. Never throws. */
export function titleCaseSlug(slug: string): string {
  return slug
    .split(/[-_\s]+/u)
    .filter((word) => word !== "")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/** Path segments of a suite label such as `cal/auth/2fa.spec.ts`. */
function pathSegments(suite: string | undefined): string[] {
  return (suite ?? "")
    .split("/")
    .map((segment) => segment.trim())
    .filter((segment) => segment !== "");
}

/** Product folder: the first segment under `tests/`. Falls back to the Playwright project name. */
export function productEpic(suite: string | undefined, projectName: string | undefined): string {
  const segments = pathSegments(suite);
  const folder = segments.length >= 2 ? segments[0] : undefined;
  if (folder !== undefined) {
    return PRODUCT_NAMES[folder] ?? titleCaseSlug(folder);
  }
  const projectPrefix = (projectName ?? "").split("-")[0] ?? "";
  const fromProject = PRODUCT_NAMES[projectPrefix];
  if (fromProject !== undefined) {
    return fromProject;
  }
  return projectPrefix === "" ? "Unknown product" : titleCaseSlug(projectPrefix);
}

/**
 * Feature: the area folder (`tests/<product>/<area>/x.spec.ts`). Files directly under the product
 * folder (for example `tests/setup/cal.setup.ts`, `tests/unit/totp.spec.ts`) use the file name.
 */
export function areaFeature(suite: string | undefined): string {
  const segments = pathSegments(suite);
  const area = segments.length >= 3 ? segments[1] : undefined;
  if (area !== undefined) {
    return AREA_NAMES[area] ?? titleCaseSlug(area);
  }
  const file = segments.at(-1) ?? "";
  const base = file.replace(/\.(spec|setup)\.ts$/u, "").replace(/\.ts$/u, "");
  return base === "" ? "Unknown feature" : titleCaseSlug(base.replace(/\./gu, " "));
}

/** Story: the innermost `describe` block title, the last element of the `subSuite` label. */
export function innermostDescribe(subSuite: string | undefined): string | undefined {
  const parts = (subSuite ?? "")
    .split(" > ")
    .map((part) => part.trim())
    .filter((part) => part !== "");
  return parts.at(-1);
}

/** Browser from a project name such as `cal-firefox` or `documenso-rate-limit-chromium`. */
export function browserFromProject(projectName: string | undefined): string | undefined {
  const name = projectName ?? "";
  if (/chromium/u.test(name)) {
    return "chromium";
  }
  if (/firefox/u.test(name)) {
    return "firefox";
  }
  if (/webkit/u.test(name)) {
    return "webkit";
  }
  return undefined;
}

/** Playwright tags: strip the leading `@` and keep the first occurrence of each. */
export function normalizeTags(tags: readonly string[]): string[] {
  return unique(
    tags.map((tag) => tag.trim().replace(/^@/u, "")).filter((tag) => tag !== ""),
    (tag) => tag,
  );
}

/**
 * Severity: the `priority` annotation wins (P0 blocker, P1 critical, P2 normal, P3 minor). Without
 * one, a `@smoke` test is critical. Otherwise an existing severity label is kept, else normal.
 */
export function resolveSeverity(input: {
  readonly priority: string | undefined;
  readonly tags: readonly string[];
  readonly existing: string | undefined;
}): string {
  const fromPriority = input.priority === undefined ? undefined : PRIORITY_SEVERITY[input.priority];
  if (fromPriority !== undefined) {
    return fromPriority;
  }
  if (input.tags.includes(SMOKE_TAG)) {
    return "critical";
  }
  return input.existing ?? "normal";
}

/** Matches the observation or bug id in an issue text. Returns candidates in text order. */
const OBSERVATION_ID = /P\d+-OBS-[A-Z0-9]+(?:-[A-Z0-9]+)*/gu;
const BUG_ID_PREFIX = /^(?:PRODUCT BUG\s+)?([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)\s*:/u;
const BARE_ID = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+$/u;

/**
 * Ids named in an issue text: observation ids first, else a `PRODUCT BUG <id>:` prefix, else the
 * whole text when it is a bare id (the form an observation link keeps in its name).
 */
export function idCandidates(description: string): string[] {
  const observations = [...description.matchAll(OBSERVATION_ID)].map((match) => match[0]);
  if (observations.length > 0) {
    return unique(observations, (id) => id);
  }
  const trimmed = description.trim();
  const bug = BUG_ID_PREFIX.exec(trimmed);
  if (bug?.[1] !== undefined) {
    return [bug[1]];
  }
  return BARE_ID.test(trimmed) ? [trimmed] : [];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

/** Observation document that names the id as a whole token (not a prefix of a longer id). */
export function docFileForId(id: string, docs: readonly DocFile[]): string | undefined {
  const token = new RegExp(`(?<![A-Za-z0-9-])${escapeRegExp(id)}(?![A-Za-z0-9-])`, "u");
  const match = [...docs]
    .sort((a, b) => a.fileName.localeCompare(b.fileName))
    .find((doc) => token.test(doc.text));
  return match?.fileName;
}

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\/\S+$/u.test(value.trim());
}

/** Known-issue facts for one annotation. The id is the first candidate, the doc the first match. */
export function knownIssueRecord(
  annotation: TestAnnotation,
  docs: readonly DocFile[],
): KnownIssueRecord | undefined {
  if (!LINKED_ANNOTATION_TYPES.has(annotation.type)) {
    return undefined;
  }
  const type = annotation.type === "observation" ? "observation" : "issue";
  const description = annotation.description.trim();
  const id = idCandidates(description)[0];
  const docFileName = id === undefined ? undefined : docFileForId(id, docs);
  return { type, description, id, docFileName };
}

/** Allure link type: `issue` for issues and known issues, `link` for observations. */
function linkType(record: KnownIssueRecord): string {
  return record.type === "observation" ? "link" : "issue";
}

/** Issue link for an annotation: a URL as given, else the observation doc, else none. */
export function linkForRecord(record: KnownIssueRecord): AllureLink | undefined {
  if (isHttpUrl(record.description)) {
    return { type: linkType(record), name: record.description, url: record.description.trim() };
  }
  if (record.id !== undefined && record.docFileName !== undefined) {
    return {
      type: linkType(record),
      name: record.id,
      url: `${OBSERVATIONS_URL_PREFIX}${record.docFileName}`,
    };
  }
  return undefined;
}

export function testIdOf(annotations: readonly TestAnnotation[]): string | undefined {
  const found = annotations.find((annotation) => annotation.type === "testId");
  const value = found?.description.trim();
  return value === undefined || value === "" ? undefined : value;
}

export function priorityOf(annotations: readonly TestAnnotation[]): string | undefined {
  const found = annotations.find((annotation) => annotation.type === "priority");
  const value = found?.description.trim();
  return value === undefined || value === "" ? undefined : value;
}

/** Joins a Playwright test (file suite, describe chain, project, title) to its allure result. */
export function joinKey(parts: {
  readonly project: string;
  readonly file: string;
  readonly describe: string;
  readonly title: string;
}): string {
  return JSON.stringify([parts.project, parts.file, parts.describe, parts.title]);
}

export function joinKeyFromResult(result: AllureResultFile): string {
  const project = result.parameters.find((p) => p.name === PARAMETER_PROJECT)?.value ?? "";
  const file = result.labels.find((l) => l.name === LABEL.SUITE)?.value ?? "";
  const describe = result.labels.find((l) => l.name === LABEL.SUB_SUITE)?.value ?? "";
  return joinKey({ project, file, describe, title: result.name });
}

function annotationArray(value: unknown): TestAnnotation[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const out: TestAnnotation[] = [];
  for (const item of value) {
    if (isRecord(item) && typeof item.type === "string" && typeof item.description === "string") {
      out.push({ type: item.type, description: item.description });
    }
  }
  return out;
}

/**
 * Reads the Playwright JSON report and returns each test's annotations (static and runtime) keyed by
 * {@link joinKey}. Accepts the report as parsed JSON; unknown shapes are skipped.
 */
export function annotationsByKeyFromPlaywrightReport(
  report: unknown,
): Map<string, TestAnnotation[]> {
  const map = new Map<string, TestAnnotation[]>();
  const visitSuite = (suite: unknown, chain: readonly string[]): void => {
    if (!isRecord(suite)) {
      return;
    }
    const title = typeof suite.title === "string" ? suite.title : "";
    const nextChain = title === "" ? chain : [...chain, title];
    for (const spec of Array.isArray(suite.specs) ? suite.specs : []) {
      if (!isRecord(spec) || typeof spec.title !== "string") {
        continue;
      }
      for (const test of Array.isArray(spec.tests) ? spec.tests : []) {
        if (!isRecord(test)) {
          continue;
        }
        const [file = "", ...describes] = nextChain;
        const key = joinKey({
          project: typeof test.projectName === "string" ? test.projectName : "",
          file,
          describe: describes.join(" > "),
          title: spec.title,
        });
        const merged = unique(
          [...(map.get(key) ?? []), ...annotationArray(test.annotations)],
          (a) => `${a.type}\u0000${a.description}`,
        );
        map.set(key, merged);
      }
    }
    for (const child of Array.isArray(suite.suites) ? suite.suites : []) {
      visitSuite(child, nextChain);
    }
  };
  if (isRecord(report) && Array.isArray(report.suites)) {
    for (const suite of report.suites) {
      visitSuite(suite, []);
    }
  }
  return map;
}

/** Annotations that `allure-playwright` wrote as annotation steps (`type: description`). */
function annotationsFromSteps(result: AllureResultFile): TestAnnotation[] {
  const out: TestAnnotation[] = [];
  for (const step of result.steps) {
    const separator = step.name.indexOf(": ");
    if (separator === -1) {
      continue;
    }
    const type = step.name.slice(0, separator);
    if (ANNOTATION_TYPES.includes(type)) {
      out.push({ type, description: step.name.slice(separator + 2) });
    }
  }
  return out;
}

/**
 * Annotations recorded as links. `allure-playwright` writes an `issue` link whose url is the URL or
 * the raw text. An observation-doc link keeps the id in its name. Reading them back is what keeps a
 * second run identical to the first.
 */
function annotationsFromLinks(result: AllureResultFile): TestAnnotation[] {
  const out: TestAnnotation[] = [];
  for (const link of result.links) {
    if (link.type === "issue") {
      const isDocLink = link.url.startsWith(OBSERVATIONS_URL_PREFIX) && link.name !== undefined;
      out.push({ type: "issue", description: isDocLink ? (link.name ?? link.url) : link.url });
    } else if (link.type === "link") {
      out.push({ type: "observation", description: link.name ?? link.url });
    }
  }
  return out;
}

/** The `Known issue:` and `Observation:` notes written for annotations that have no link. */
function annotationsFromNotes(description: string | undefined): TestAnnotation[] {
  const out: TestAnnotation[] = [];
  for (const line of (description ?? "").split("\n")) {
    if (line.startsWith(KNOWN_ISSUE_NOTE)) {
      out.push({ type: "issue", description: line.slice(KNOWN_ISSUE_NOTE.length) });
    } else if (line.startsWith(OBSERVATION_NOTE)) {
      out.push({ type: "observation", description: line.slice(OBSERVATION_NOTE.length) });
    }
  }
  return out;
}

/** Every annotation of one result, from steps, links, notes and the Playwright JSON report. */
export function annotationsOfResult(
  result: AllureResultFile,
  ctx: EnrichContext,
): TestAnnotation[] {
  const fromJson = ctx.annotationsByKey.get(joinKeyFromResult(result)) ?? [];
  return unique(
    [
      ...annotationsFromSteps(result),
      ...annotationsFromLinks(result),
      ...annotationsFromNotes(result.description),
      ...fromJson,
    ],
    (a) => `${a.type}\u0000${a.description}`,
  );
}

/** Known-issue records of one result, in a fixed order so the output does not depend on read order. */
function sortedRecords(
  annotations: readonly TestAnnotation[],
  docs: readonly DocFile[],
): KnownIssueRecord[] {
  const records = annotations
    .map((annotation) => knownIssueRecord(annotation, docs))
    .filter((record): record is KnownIssueRecord => record !== undefined);
  // Keyed by what the output shows (the id when there is one), so the first pass and a second pass
  // over its output sort and de-duplicate the same way.
  const keyOf = (r: KnownIssueRecord): string => `${r.type}\u0000${r.id ?? r.description}`;
  return unique(records, keyOf).sort((a, b) => compareCodeUnits(keyOf(a), keyOf(b)));
}

function compareCodeUnits(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

function linkKey(link: AllureLink): string {
  return `${link.type ?? ""}\u0000${link.url}`;
}

/**
 * Enriches one result. Keeps every field it does not own, and rewrites only the labels, links and
 * description it manages.
 */
export function enrichResult(result: AllureResultFile, ctx: EnrichContext): AllureResultFile {
  const annotations = annotationsOfResult(result, ctx);
  const testId = testIdOf(annotations);
  const priority = priorityOf(annotations);
  const project = result.parameters.find((p) => p.name === PARAMETER_PROJECT)?.value;
  const suite = result.labels.find((l) => l.name === LABEL.SUITE)?.value;
  const subSuite = result.labels.find((l) => l.name === LABEL.SUB_SUITE)?.value;

  const tags = normalizeTags(result.labels.filter((l) => l.name === LABEL.TAG).map((l) => l.value));
  const existingSeverity = result.labels.find((l) => l.name === LABEL.SEVERITY)?.value;
  const severity = resolveSeverity({ priority, tags, existing: existingSeverity });

  const records = sortedRecords(annotations, ctx.docs);

  const managed = new Set<string>([
    LABEL.ALLURE_ID,
    LABEL.TEST_ID,
    LABEL.TAG,
    LABEL.SEVERITY,
    LABEL.EPIC,
    LABEL.FEATURE,
    LABEL.STORY,
    LABEL.BROWSER,
    LABEL.KNOWN_ISSUE,
    LABEL.PRIORITY,
  ]);
  const kept = result.labels.filter((l) => !managed.has(l.name));

  const story = innermostDescribe(subSuite);
  const browser = browserFromProject(project);
  const knownIssueValues = records.map((record) => record.id ?? record.description);
  const labels: AllureLabel[] = [
    ...kept,
    ...(priority === undefined ? [] : [{ name: LABEL.PRIORITY, value: priority }]),
    ...(testId === undefined
      ? []
      : [
          { name: LABEL.ALLURE_ID, value: testId },
          { name: LABEL.TEST_ID, value: testId },
        ]),
    ...tags.map((tag) => ({ name: LABEL.TAG, value: tag })),
    { name: LABEL.SEVERITY, value: severity },
    { name: LABEL.EPIC, value: productEpic(suite, project) },
    { name: LABEL.FEATURE, value: areaFeature(suite) },
    ...(story === undefined ? [] : [{ name: LABEL.STORY, value: story }]),
    ...(browser === undefined ? [] : [{ name: LABEL.BROWSER, value: browser }]),
    ...knownIssueValues.map((value) => ({ name: LABEL.KNOWN_ISSUE, value })),
  ];

  const keptLinks = result.links.filter((link) => !MANAGED_LINK_TYPES.has(link.type ?? ""));
  const computedLinks = records
    .map((record) => linkForRecord(record))
    .filter((link): link is AllureLink => link !== undefined);
  const links = unique([...keptLinks, ...computedLinks], linkKey);

  const unlinked = records.filter((record) => linkForRecord(record) === undefined);
  const notes = unlinked.map((record) =>
    record.type === "observation"
      ? `${OBSERVATION_NOTE}${record.description}`
      : `${KNOWN_ISSUE_NOTE}${record.description}`,
  );
  const baseDescription = result.description ?? "";
  const missingNotes = notes.filter((note) => !baseDescription.includes(note));
  const description = [baseDescription, ...missingNotes].filter((part) => part !== "").join("\n");

  return {
    ...result,
    labels: unique(labels, (l) => `${l.name}\u0000${l.value}`),
    links,
    ...(description === "" ? {} : { description }),
  };
}

export interface KnownIssueRule {
  readonly resolution: "issue";
  readonly issue: { readonly id: string; readonly type: string };
  readonly comment: string;
  readonly testCaseId: readonly string[];
}

/**
 * Allure known-issue rules, one per issue id (Allure rejects duplicate ids). A rule lists every test
 * that names the id, by its ALLURE_ID (the testId annotation). Allure applies a rule only to that
 * test's failed or broken results.
 */
export function knownIssueRules(
  results: readonly AllureResultFile[],
  ctx: EnrichContext,
): KnownIssueRule[] {
  const byId = new Map<string, { type: string; testIds: string[] }>();
  for (const result of results) {
    const annotations = annotationsOfResult(result, ctx);
    const testId = testIdOf(annotations);
    if (testId === undefined) {
      continue;
    }
    for (const record of sortedRecords(annotations, ctx.docs)) {
      if (record.id === undefined) {
        continue;
      }
      const entry = byId.get(record.id) ?? {
        type: record.type === "observation" ? "observation" : "issue",
        testIds: [],
      };
      if (!entry.testIds.includes(testId)) {
        entry.testIds.push(testId);
      }
      byId.set(record.id, entry);
    }
  }
  return [...byId.entries()]
    .sort(([a], [b]) => compareCodeUnits(a, b))
    .map(([id, entry]) => ({
      resolution: "issue" as const,
      issue: { id, type: entry.type },
      comment: id,
      testCaseId: [...entry.testIds].sort(compareCodeUnits),
    }));
}

/**
 * Allure 2 `environment.properties` values. Only backslashes and newlines are escaped: Allure shows
 * the text as read, so a URL keeps its `:` unescaped. Keys here are fixed and contain no specials.
 */
export function escapeProperty(value: string): string {
  return value.replace(/\\/gu, "\\\\").replace(/\n/gu, "\\n");
}

export function environmentProperties(info: RuntimeInfo): string {
  const browsers = unique(
    info.projects
      .map((project) => browserFromProject(project))
      .filter((b): b is string => b !== undefined),
    (b) => b,
  );
  const entries: [string, string | undefined][] = [
    ["Playwright.version", info.playwrightVersion],
    ["Node.version", info.nodeVersion],
    ["OS.platform", info.platform],
    ["OS.version", info.osVersion],
    ["Browsers", browsers.length === 0 ? undefined : browsers.join(", ")],
    ["Projects", info.projects.length === 0 ? undefined : info.projects.join(", ")],
    ["Pipeline", info.pipeline],
    ["Git.commit", info.commitSha],
    ["Git.branch", info.branch],
    ["CI.run.url", info.ci === undefined ? undefined : runUrl(info.ci)],
  ];
  return entries
    .filter((entry): entry is [string, string] => entry[1] !== undefined && entry[1] !== "")
    .map(([key, value]) => `${escapeProperty(key)}=${escapeProperty(value)}`)
    .join("\n")
    .concat("\n");
}

function runUrl(ci: NonNullable<RuntimeInfo["ci"]>): string {
  return `${ci.serverUrl}/${ci.repository}/actions/runs/${ci.runId}`;
}

export interface ExecutorInfo {
  readonly name: string;
  readonly type: string;
  readonly url?: string;
  readonly buildOrder?: number;
  readonly buildName?: string;
  readonly buildUrl?: string;
}

/** Allure 2 `executor.json`. Allure 3 reads it from the results directory. */
export function executorInfo(info: RuntimeInfo): ExecutorInfo {
  if (info.ci === undefined) {
    return { name: "Local run", type: "local" };
  }
  const runNumber = info.ci.runNumber === undefined ? undefined : Number(info.ci.runNumber);
  return {
    name: "GitHub Actions",
    type: "github",
    url: `${info.ci.serverUrl}/${info.ci.repository}`,
    ...(runNumber === undefined || !Number.isInteger(runNumber) ? {} : { buildOrder: runNumber }),
    buildName: `${info.ci.repository} run ${info.ci.runNumber ?? info.ci.runId}`,
    buildUrl: runUrl(info.ci),
  };
}

/** The safe subset of the environment. Only these variables are ever read or written. */
export function runtimeInfoFromEnv(env: Readonly<Record<string, string | undefined>>): {
  readonly commitSha?: string;
  readonly branch?: string;
  readonly pipeline?: string;
  readonly ci?: RuntimeInfo["ci"];
} {
  const sha = env.GITHUB_SHA?.trim();
  const branch = env.GITHUB_REF_NAME?.trim();
  // Only a known variant name is written; any other value is ignored rather than copied into the report.
  const variant = env.P1_REPORT_VARIANT?.trim() ?? "";
  const pipeline = isPagesVariant(variant) ? pipelineLabel(variant) : undefined;
  const serverUrl = env.GITHUB_SERVER_URL?.trim();
  const repository = env.GITHUB_REPOSITORY?.trim();
  const runId = env.GITHUB_RUN_ID?.trim();
  const runNumber = env.GITHUB_RUN_NUMBER?.trim();
  return {
    ...(sha === undefined || sha === "" ? {} : { commitSha: sha }),
    ...(branch === undefined || branch === "" ? {} : { branch }),
    ...(pipeline === undefined ? {} : { pipeline }),
    ...(serverUrl && repository && runId
      ? {
          ci: {
            serverUrl,
            repository,
            runId,
            ...(runNumber === undefined || runNumber === "" ? {} : { runNumber }),
          },
        }
      : {}),
  };
}

/** Per-results summary for the CLI log. Counts only, no values from the environment. */
export function enrichmentSummary(results: readonly AllureResultFile[]): Record<string, number> {
  const count = (predicate: (r: AllureResultFile) => boolean): number =>
    results.filter(predicate).length;
  return {
    results: results.length,
    withTestId: count((r) => r.labels.some((l) => l.name === LABEL.ALLURE_ID)),
    withPriority: count((r) => r.labels.some((l) => l.name === LABEL.PRIORITY)),
    withKnownIssue: count((r) => r.labels.some((l) => l.name === LABEL.KNOWN_ISSUE)),
    withLinks: count((r) => r.links.length > 0),
  };
}

/** Parses a results file. Returns undefined when the shape is not an Allure result. */
export function parseAllureResult(raw: unknown): AllureResultFile | undefined {
  if (!isRecord(raw) || typeof raw.name !== "string" || typeof raw.status !== "string") {
    return undefined;
  }
  const labels = Array.isArray(raw.labels)
    ? raw.labels.filter(
        (l): l is AllureLabel =>
          isRecord(l) && typeof l.name === "string" && typeof l.value === "string",
      )
    : [];
  const links = Array.isArray(raw.links)
    ? raw.links.filter((l): l is AllureLink => isRecord(l) && typeof l.url === "string")
    : [];
  const parameters = Array.isArray(raw.parameters)
    ? raw.parameters.filter(
        (p): p is AllureParameter =>
          isRecord(p) && typeof p.name === "string" && typeof p.value === "string",
      )
    : [];
  const steps = Array.isArray(raw.steps)
    ? raw.steps.filter((s): s is AllureStepLike => isRecord(s) && typeof s.name === "string")
    : [];
  return {
    ...raw,
    name: raw.name,
    status: raw.status,
    labels,
    links,
    parameters,
    steps,
    ...(typeof raw.description === "string" ? { description: raw.description } : {}),
  };
}

/**
 * Public output (`--public`). Playwright traces and videos are not published to GitHub Pages: they
 * can carry cookies, request bodies and typed input. Screenshots, Markdown and text attachments stay,
 * because the Playwright HTML report already publishes them.
 */
const TRACE_ATTACHMENT_NAME = "trace";
const VIDEO_ATTACHMENT_NAME = "video";
const TRACE_ATTACHMENT_TYPE = "application/vnd.allure.playwright-trace";
const ZIP_ATTACHMENT_TYPE = "application/zip";
const VIDEO_ATTACHMENT_TYPE = /^video\//iu;
const ARCHIVE_OR_VIDEO_SOURCE = /\.(zip|webm|mp4)$/iu;
/** Files in the results directory that are never published in public mode, referenced or not. */
export const PUBLIC_STRIPPED_FILE = /\.(zip|webm|mp4)$/iu;

/** An attachment entry as allure-playwright writes it (`name`, `source`, `type`). */
export interface AllureAttachment {
  readonly name?: unknown;
  readonly source?: unknown;
  readonly type?: unknown;
}

/** Pure. True for Playwright traces and videos (and any zip or video file), which public output drops. */
export function isStrippedAttachment(attachment: AllureAttachment): boolean {
  const name = typeof attachment.name === "string" ? attachment.name : "";
  const type = typeof attachment.type === "string" ? attachment.type : "";
  const source = typeof attachment.source === "string" ? attachment.source : "";
  return (
    name === TRACE_ATTACHMENT_NAME ||
    name === VIDEO_ATTACHMENT_NAME ||
    type === TRACE_ATTACHMENT_TYPE ||
    type === ZIP_ATTACHMENT_TYPE ||
    VIDEO_ATTACHMENT_TYPE.test(type) ||
    ARCHIVE_OR_VIDEO_SOURCE.test(source)
  );
}

export interface PublicScrubResult<T> {
  /** The document without trace and video attachments, at any depth (steps, befores, afters). */
  readonly value: T;
  /** Attachment `source` file names that were dropped. They may still be referenced elsewhere. */
  readonly removedSources: readonly string[];
}

/**
 * Pure. Removes trace and video attachments from an `*-result.json` or `*-container.json` document,
 * at every depth: the top-level `attachments`, each step's `attachments`, nested `steps`, and the
 * container `befores` and `afters`. Every other field is kept. Idempotent.
 */
export function stripTracesAndVideos<T extends Record<string, unknown>>(
  document: T,
): PublicScrubResult<T> {
  const removedSources: string[] = [];
  const value = scrubNode(document, removedSources) as T;
  return { value, removedSources };
}

function scrubNode(node: Record<string, unknown>, removed: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "attachments" && Array.isArray(value)) {
      out[key] = value.filter((entry: unknown) => {
        if (!isRecord(entry)) return true;
        if (!isStrippedAttachment(entry)) return true;
        if (typeof entry.source === "string") removed.push(entry.source);
        return false;
      });
    } else if (Array.isArray(value)) {
      out[key] = value.map((entry: unknown) =>
        isRecord(entry) ? scrubNode(entry, removed) : entry,
      );
    } else if (isRecord(value)) {
      out[key] = scrubNode(value, removed);
    } else {
      out[key] = value;
    }
  }
  return out;
}

/** Pure. Every attachment `source` a document still references, at any depth. */
export function referencedAttachmentSources(document: unknown): Set<string> {
  const sources = new Set<string>();
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry);
      return;
    }
    if (!isRecord(node)) return;
    if (Array.isArray(node.attachments)) {
      for (const entry of node.attachments) {
        if (isRecord(entry) && typeof entry.source === "string") sources.add(entry.source);
      }
    }
    for (const value of Object.values(node)) visit(value);
  };
  visit(document);
  return sources;
}

/** Pure. True when any attachment in the document is one that public output must not contain. */
export function containsStrippedAttachment(document: unknown): boolean {
  if (Array.isArray(document)) return document.some((entry) => containsStrippedAttachment(entry));
  if (!isRecord(document)) return false;
  if (Array.isArray(document.attachments)) {
    if (document.attachments.some((entry) => isRecord(entry) && isStrippedAttachment(entry))) {
      return true;
    }
  }
  return Object.values(document).some((value) => containsStrippedAttachment(value));
}
