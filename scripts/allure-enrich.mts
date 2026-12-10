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
  parseAllureResult,
  resolveAllureResultsDir,
  type AllureResultFile,
  type RuntimeInfo,
  runtimeInfoFromEnv,
} from "../src/core/allure-enrich.js";
import { resolvePlaywrightJsonReportFile } from "../src/core/playwright-json-summary.js";

/**
 * Rewrites every `*-result.json` in an allure-results directory in place (labels, links, severity,
 * known issues), then writes environment.properties, executor.json and known-issue-rules.json.
 *
 * Never fails the build: missing optional inputs are reported as warnings and the rest still runs.
 * Only the safe environment variables listed in runtimeInfoFromEnv are read.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const resultsDir = path.resolve(root, process.argv[2] ?? resolveAllureResultsDir());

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
  const enrichedFiles: [string, AllureResultFile][] = [];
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
    const result = enrichResult(parsed, ctx);
    enriched.push(result);
    enrichedFiles.push([file, result]);
  }

  for (const [file, result] of enrichedFiles) {
    fs.writeFileSync(file, JSON.stringify(result));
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
      .join(" ")} skipped=${String(skipped)} projects=${projects.join(",")}`,
  );
}

main();
