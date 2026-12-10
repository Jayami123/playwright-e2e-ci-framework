import fs from "node:fs";
import path from "node:path";
import {
  analyticsHits,
  forbiddenSitePathReason,
  stripGtagScripts,
} from "../src/core/pages-report.js";

/**
 * Prepares the site that is published to GitHub Pages, in place:
 * 1. removes Playwright traces and videos from the HTML report (as before);
 * 2. removes Google Tag Manager's gtag loader and inline init from every HTML file under allure/;
 * 3. fails (exit 1) if anything in the whole site still carries analytics text, or a trace, video or
 *    zip file. Nothing is published when this fails.
 */
const argument = process.argv[2];
if (argument === undefined) {
  console.error("usage: prepare-pages-report.mts <report-dir>");
  process.exit(2);
}
const dir: string = argument;

function walk(target: string, out: string[]): void {
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
}

function sitePath(file: string): string {
  return path.relative(dir, file).split(path.sep).join("/");
}

fs.rmSync(path.join(dir, "trace"), { recursive: true, force: true });
const files: string[] = [];
walk(dir, files);
for (const file of files) {
  const inData = path.relative(dir, file).split(path.sep)[0] === "data";
  if ((inData && file.endsWith(".zip")) || /\.(webm|mp4)$/i.test(file)) {
    fs.rmSync(file, { force: true });
  }
}

const allureDir = path.join(dir, "allure");
if (fs.existsSync(allureDir)) {
  const allureFiles: string[] = [];
  walk(allureDir, allureFiles);
  let stripped = 0;
  for (const file of allureFiles.filter((f) => f.endsWith(".html"))) {
    const html = fs.readFileSync(file, "utf8");
    const result = stripGtagScripts(html);
    if (result.loadersRemoved + result.initsRemoved > 0) {
      fs.writeFileSync(file, result.html);
      stripped += 1;
      console.log(
        `removed analytics from ${sitePath(file)}: loaders=${String(result.loadersRemoved)} inits=${String(result.initsRemoved)}`,
      );
    }
  }
  console.log(
    `allure: analytics stripped from ${String(stripped)} of ${String(allureFiles.length)} files`,
  );
}

// Verification of the whole site. Analytics text is matched on the raw bytes (latin1 keeps one
// character per byte), so no file type is skipped. Reports names only, never content.
const problems: string[] = [];
const left: string[] = [];
walk(dir, left);
for (const file of left) {
  const rel = sitePath(file);
  const reason = forbiddenSitePathReason(rel);
  if (reason !== undefined) problems.push(`${rel}: ${reason}`);
  const hits = analyticsHits(fs.readFileSync(file).toString("latin1"));
  if (hits.length > 0) problems.push(`${rel}: contains ${hits.join(", ")}`);
}
if (problems.length > 0) {
  for (const problem of problems) console.error(`not allowed in the public site: ${problem}`);
  process.exit(1);
}
console.log(`scrubbed ${dir}: ${String(left.length)} files remain, no traces, videos or analytics`);
