/**
 * Allure trend history carried between Pages deploys (scripts/allure-history.mts does the I/O).
 *
 * The report's `historyPath` (allure-history/history.jsonl) is appended to on every `allure generate`.
 * The pages-build job downloads the previously published copy before generating, and publishes the
 * updated copy inside the site so the next run can fetch it. A missing or corrupt copy never blocks
 * a deploy: it starts an empty history instead.
 */

export const DEFAULT_PAGES_URL = "https://jayami123.github.io/playwright-e2e-ci-framework/";
/** Path of the published history, relative to the Pages site root. */
export const PUBLISHED_HISTORY_PATH = "allure/history/history.jsonl";
/** Larger than any history the report keeps (historyLimit 30); anything bigger is not trusted. */
export const MAX_HISTORY_BYTES = 10 * 1024 * 1024;

/**
 * Pure. The URL of the published history for a Pages base URL (trailing slash optional). `siteSubdir`
 * is the directory the variant owns under the site root: "" for main, "nightly" for nightly.
 */
export function publishedHistoryUrl(pagesUrl: string, siteSubdir = ""): string {
  const base = pagesUrl.endsWith("/") ? pagesUrl : `${pagesUrl}/`;
  const subdir = siteSubdir === "" ? "" : `${siteSubdir.replace(/\/+$/u, "")}/`;
  return `${base}${subdir}${PUBLISHED_HISTORY_PATH}`;
}

export type HistoryValidation =
  | { readonly ok: true; readonly lines: number }
  | { readonly ok: false; readonly reason: string; readonly badLines: readonly number[] };

/**
 * Pure. Every non-empty line must parse as a JSON object. One bad line rejects the whole file, so a
 * truncated or overwritten history is discarded instead of being appended to.
 */
export function validateHistoryJsonl(text: string): HistoryValidation {
  const badLines: number[] = [];
  let lines = 0;
  text.split(/\r?\n/u).forEach((line, index) => {
    if (line.trim() === "") return;
    lines += 1;
    try {
      const value: unknown = JSON.parse(line);
      if (typeof value !== "object" || value === null || Array.isArray(value))
        badLines.push(index + 1);
    } catch {
      badLines.push(index + 1);
    }
  });
  if (badLines.length > 0) {
    return {
      ok: false,
      reason: `${String(badLines.length)} line(s) are not JSON objects`,
      badLines,
    };
  }
  return { ok: true, lines };
}
