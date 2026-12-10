import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_PAGES_URL,
  MAX_HISTORY_BYTES,
  publishedHistoryUrl,
  validateHistoryJsonl,
} from "../src/core/allure-history.js";

/**
 * Downloads the history that the last Pages deploy published, so this run's trends continue it.
 *
 * Usage: allure-history.mts fetch <destination-file>
 * Base URL: P1_PAGES_URL (default: the public Pages site).
 *
 * Never fails the deploy. A 404 (first deploy) is logged as a notice. Any other failure, and a
 * download that is not valid JSON Lines, is logged as a GitHub warning and leaves no file behind, so
 * generation starts an empty history.
 */

const [command, target] = process.argv.slice(2);
if (command !== "fetch" || target === undefined) {
  console.error("usage: allure-history.mts fetch <destination-file>");
  process.exit(2);
}
const destination: string = target;

const url = publishedHistoryUrl(process.env.P1_PAGES_URL?.trim() || DEFAULT_PAGES_URL);

function discard(reason: string): void {
  console.warn(`::warning title=Allure history::${reason}; the trend starts empty for this run`);
  fs.rmSync(destination, { force: true });
}

async function main(): Promise<void> {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.rmSync(destination, { force: true });

  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(30_000), redirect: "follow" });
  } catch (error) {
    discard(`could not download ${url} (${error instanceof Error ? error.name : "error"})`);
    return;
  }
  if (response.status === 404) {
    console.log(`::notice title=Allure history::no published history at ${url} (first deploy)`);
    return;
  }
  if (!response.ok) {
    discard(`download of ${url} failed with HTTP ${String(response.status)}`);
    return;
  }
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > MAX_HISTORY_BYTES) {
    discard(`published history is larger than ${String(MAX_HISTORY_BYTES)} bytes`);
    return;
  }
  const text = await response.text();
  if (Buffer.byteLength(text, "utf8") > MAX_HISTORY_BYTES) {
    discard(`published history is larger than ${String(MAX_HISTORY_BYTES)} bytes`);
    return;
  }
  const validation = validateHistoryJsonl(text);
  if (!validation.ok) {
    discard(
      `published history is corrupt (${validation.reason}; lines ${validation.badLines.slice(0, 5).join(",")})`,
    );
    return;
  }
  fs.writeFileSync(destination, text);
  console.log(`downloaded ${String(validation.lines)} history line(s) from ${url}`);
}

await main();
