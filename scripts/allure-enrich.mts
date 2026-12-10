import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  annotationsByKeyFromPlaywrightReport,
  type DocFile,
  type EnrichContext,
  enrichResult,
  enrichmentSummary,
  environmentProperties,
  executorInfo,
  KNOWN_ISSUE_RULES_FILE,
  knownIssueRules,
  containsStrippedAttachment,
  parseAllureResult,
  PUBLIC_STRIPPED_FILE,
  referencedAttachmentSources,
  resolveAllureResultsDir,
  stripTracesAndVideos,
  type AllureResultFile,
  type RuntimeInfo,
  runtimeInfoFromEnv,
} from "../src/core/allure-enrich.js";
import { resolvePlaywrightJsonReportFile } from "../src/core/playwright-json-summary.js";

/**
 * Rewrites every `*-result.json` in an allure-results directory in place (labels, links, severity,
 * known issues), then writes environment.properties, executor.json and known-issue-rules.json.
 *
 * Usage: allure-enrich.mts [--public] [results-dir]
 *
 * `--public` also removes Playwright trace and video attachments from every `*-result.json` and
 * `*-container.json` (including nested steps), deletes their files, and deletes any stray zip, webm
 * or mp4 left in the directory. Unlike the default mode it fails (exit 1) when a trace or video is
 * still referenced after the scrub, so a public report is never written with one.
 *
 * Otherwise never fails the build: missing optional inputs are reported as warnings and the rest
 * still runs. Only the safe environment variables listed in runtimeInfoFromEnv are read.
 */

const args = process.argv.slice(2);
const publicMode = args.includes("--public");
const positional = args.filter((arg) => !arg.startsWith("--"));
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const resultsDir = path.resolve(root, positional[0] ?? resolveAllureResultsDir());

function warn(message: string): void {
  console.warn(`[allure-enrich] warning: ${message}`);
}

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
}

function loadDocs(): DocFile[] {
  const dir = path.join(root, "docs", "observations");
  if (!fs.existsSync(dir)) {
    warn(`no observation docs at ${dir}; issue links fall back to text`);
    return [];
  }
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((fileName) => ({ fileName, text: fs.readFileSync(path.join(dir, fileName), "utf8") }));
}

function loadPlaywrightAnnotations(): ReturnType<typeof annotationsByKeyFromPlaywrightReport> {
  const file = path.resolve(root, resolvePlaywrightJsonReportFile());
  if (!fs.existsSync(file)) {
    warn(`no Playwright JSON report at ${file}; runtime annotations are not joined`);
    return new Map();
  }
  return annotationsByKeyFromPlaywrightReport(readJson(file));
}

/** Public mode: throws before anything is written when a trace or video is still referenced. */
function assertNoStrippedAttachments(docs: readonly unknown[]): void {
  if (docs.some((doc) => containsStrippedAttachment(doc))) {
    throw new Error("public mode: a trace or video attachment is still referenced after the scrub");
  }
}

/**
 * Public mode: deletes the files of dropped attachments that no remaining document references, and
 * every stray zip, webm or mp4 in the directory.
 */
function removePublicStrippedFiles(docs: readonly unknown[], removed: ReadonlySet<string>): void {
  const referenced = new Set<string>();
  for (const doc of docs) {
    for (const source of referencedAttachmentSources(doc)) referenced.add(source);
  }
  for (const source of removed) {
    if (!referenced.has(source)) fs.rmSync(path.join(resultsDir, source), { force: true });
  }
  for (const name of fs.readdirSync(resultsDir)) {
    if (PUBLIC_STRIPPED_FILE.test(name)) fs.rmSync(path.join(resultsDir, name), { force: true });
  }
}

function readGit(args: readonly string[]): string | undefined {
  try {
    const out = execFileSync("git", [...args], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const value = out.trim();
    return value === "" ? undefined : value;
  } catch {
    return undefined;
  }
}

function playwrightVersion(): string | undefined {
  try {
    const require = createRequire(path.join(root, "package.json"));
    const pkg = readJson(require.resolve("@playwright/test/package.json")) as { version?: unknown };
    return typeof pkg.version === "string" ? pkg.version : undefined;
  } catch {
    warn("could not read the Playwright version from node_modules");
    return undefined;
  }
}

function main(): void {
  if (!fs.existsSync(resultsDir)) {
    warn(`results directory ${resultsDir} does not exist; nothing to enrich`);
    return;
  }

  const ctx: EnrichContext = { annotationsByKey: loadPlaywrightAnnotations(), docs: loadDocs() };

  const files = fs
    .readdirSync(resultsDir)
    .filter((name) => name.endsWith("-result.json"))
    .sort();
  const enriched: AllureResultFile[] = [];
  const writes: [string, unknown][] = [];
  const removedSources = new Set<string>();
  let skipped = 0;
  for (const name of files) {
    const file = path.join(resultsDir, name);
    let parsed: AllureResultFile | undefined;
    try {
      parsed = parseAllureResult(readJson(file));
    } catch (error) {
      warn(`${name} is not valid JSON (${error instanceof Error ? error.name : "error"}); skipped`);
      skipped += 1;
      continue;
    }
    if (parsed === undefined) {
      warn(`${name} is not an Allure result; skipped`);
      skipped += 1;
      continue;
    }
    let result = enrichResult(parsed, ctx);
    enriched.push(result);
    if (publicMode) {
      const scrubbed = stripTracesAndVideos(result);
      result = scrubbed.value;
      for (const source of scrubbed.removedSources) removedSources.add(source);
    }
    writes.push([file, result]);
  }

  if (publicMode) {
    for (const name of fs.readdirSync(resultsDir).filter((n) => n.endsWith("-container.json"))) {
      const file = path.join(resultsDir, name);
      let container: Record<string, unknown>;
      try {
        container = readJson(file) as Record<string, unknown>;
      } catch {
        warn(`${name} is not valid JSON; skipped`);
        skipped += 1;
        continue;
      }
      const scrubbed = stripTracesAndVideos(container);
      for (const source of scrubbed.removedSources) removedSources.add(source);
      writes.push([file, scrubbed.value]);
    }
  }

  if (publicMode) {
    assertNoStrippedAttachments(writes.map(([, doc]) => doc));
  }
  for (const [file, doc] of writes) {
    fs.writeFileSync(file, JSON.stringify(doc));
  }
  if (publicMode) {
    removePublicStrippedFiles(
      writes.map(([, doc]) => doc),
      removedSources,
    );
  }

  fs.writeFileSync(
    path.join(resultsDir, KNOWN_ISSUE_RULES_FILE),
    `${JSON.stringify(knownIssueRules(enriched, ctx), null, 2)}\n`,
  );

  const projects = [
    ...new Set(
      enriched
        .map((r) => r.parameters.find((p) => p.name === "Project")?.value)
        .filter((p): p is string => p !== undefined),
    ),
  ].sort();
  const env = runtimeInfoFromEnv(process.env);
  const commitSha = env.commitSha ?? readGit(["rev-parse", "HEAD"]);
  const branch = env.branch ?? readGit(["rev-parse", "--abbrev-ref", "HEAD"]);
  const pwVersion = playwrightVersion();
  const info: RuntimeInfo = {
    nodeVersion: process.version,
    platform: os.platform(),
    osVersion: `${os.release()} ${os.arch()}`,
    ...(pwVersion === undefined ? {} : { playwrightVersion: pwVersion }),
    projects,
    ...(commitSha === undefined ? {} : { commitSha }),
    ...(branch === undefined ? {} : { branch }),
    ...(env.pipeline === undefined ? {} : { pipeline: env.pipeline }),
    ...(env.ci === undefined ? {} : { ci: env.ci }),
  };
  fs.writeFileSync(path.join(resultsDir, "environment.properties"), environmentProperties(info));
  fs.writeFileSync(
    path.join(resultsDir, "executor.json"),
    `${JSON.stringify(executorInfo(info), null, 2)}\n`,
  );

  const summary = enrichmentSummary(enriched);
  console.log(
    `[allure-enrich] ${resultsDir}: ${Object.entries(summary)
      .map(([key, value]) => `${key}=${String(value)}`)
      .join(
        " ",
      )} skipped=${String(skipped)} projects=${projects.join(",")}${publicMode ? " public=true" : ""}`,
  );
}

main();
