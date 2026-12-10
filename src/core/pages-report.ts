/**
 * Pure rules for the report that is published to GitHub Pages (scripts/prepare-pages-report.mts
 * does the file I/O). The Playwright HTML report sits at the site root and the Allure report under
 * `allure/`; both are public, so no analytics script may reach a visitor and no trace or video may
 * be published.
 */

const SCRIPT_OPEN = "<script";
const SCRIPT_CLOSE = "</script";

/** Allure's awesome and dashboard pages load Google Tag Manager's gtag.js from this prefix. */
const GTAG_LOADER_PREFIX = "https://www.googletagmanager.com/gtag/js";

/** The inline init that Allure writes next to the loader: `dataLayer` plus a `gtag()` function. */
const GTAG_INIT_DATALAYER = /\bwindow\.dataLayer\b|\bdataLayer\.push\b/u;
const GTAG_INIT_FUNCTION = /\bfunction\s+gtag\s*\(\s*\)/u;

/** Text that must not appear anywhere in the published site (matched case-insensitively). */
export const FORBIDDEN_SITE_TEXT: readonly string[] = ["googletagmanager", "gtag("];

export interface AnalyticsStripResult {
  readonly html: string;
  /** `<script src="https://www.googletagmanager.com/gtag/js?...">` elements removed. */
  readonly loadersRemoved: number;
  /** Inline gtag init scripts removed. */
  readonly initsRemoved: number;
}

/** One script element found by the scanner. `start` and `end` index the original document. */
interface ScriptElement {
  /** Index of the `<` of `<script`. */
  readonly start: number;
  /** Index just past the element: its closing `>` and the whitespace after it. */
  readonly end: number;
  readonly isLoader: boolean;
  readonly isInit: boolean;
}

function isSpace(ch: string): boolean {
  return ch !== "" && " \t\n\r\f".includes(ch);
}

/** A `<script` tag is real only when a space, `>` or `/` follows the name (not `<scripts>`). */
function isTagBoundary(ch: string): boolean {
  return ch !== "" && " \t\n\r\f/>".includes(ch);
}

/**
 * Lowercases ASCII letters only. `toLowerCase()` can change the length of a string (`İ` becomes
 * two code units), which would shift every index; this keeps each index the same as the original.
 */
function asciiLower(text: string): string {
  return text.replace(/[A-Z]+/gu, (run) => run.toLowerCase());
}

/**
 * Index of the `>` that ends an open tag, or -1. A `>` inside a quoted attribute value does not
 * end the tag (`data-x="a>b"`).
 */
function findTagEnd(lower: string, from: number): number {
  let quote = "";
  let expectValue = false;
  for (let at = from; at < lower.length; at += 1) {
    const ch = lower.charAt(at);
    if (quote !== "") {
      if (ch === quote) quote = "";
    } else if (ch === ">") {
      return at;
    } else if (ch === "=") {
      expectValue = true;
      continue;
    } else if (expectValue && (ch === '"' || ch === "'")) {
      quote = ch;
    }
    if (!isSpace(ch)) expectValue = false;
  }
  return -1;
}

/** Index of the next `</script` followed by a tag boundary, or -1. */
function findCloseTag(lower: string, from: number): number {
  let at = lower.indexOf(SCRIPT_CLOSE, from);
  while (at !== -1 && !isTagBoundary(lower.charAt(at + SCRIPT_CLOSE.length))) {
    at = lower.indexOf(SCRIPT_CLOSE, at + 1);
  }
  return at;
}

/**
 * The value of the first `src` attribute in a lowercased open tag (`<script ...>`), or undefined
 * when there is none. Handles double-quoted, single-quoted and unquoted values.
 */
function srcAttribute(tag: string): string | undefined {
  let at = SCRIPT_OPEN.length;
  while (at < tag.length) {
    while (at < tag.length && (isSpace(tag.charAt(at)) || tag.charAt(at) === "/")) at += 1;
    if (at >= tag.length || tag.charAt(at) === ">") return undefined;

    const nameStart = at;
    while (at < tag.length && !isSpace(tag.charAt(at)) && !"=/>".includes(tag.charAt(at))) {
      at += 1;
    }
    const name = tag.slice(nameStart, at);
    while (at < tag.length && isSpace(tag.charAt(at))) at += 1;

    let value = "";
    if (tag.charAt(at) === "=") {
      at += 1;
      while (at < tag.length && isSpace(tag.charAt(at))) at += 1;
      const quote = tag.charAt(at);
      if (quote === '"' || quote === "'") {
        const close = tag.indexOf(quote, at + 1);
        const stop = close === -1 ? tag.length : close;
        value = tag.slice(at + 1, stop);
        at = stop + 1;
      } else {
        const valueStart = at;
        while (at < tag.length && !isSpace(tag.charAt(at)) && tag.charAt(at) !== ">") at += 1;
        value = tag.slice(valueStart, at);
      }
    }
    if (name === "src") return value;
  }
  return undefined;
}

/**
 * Reads the script element that starts at `start` (a real `<script` tag). Without a closing
 * `</script ...>`, the rest of the document is the element, so a gtag element fails closed.
 */
function readScriptElement(html: string, lower: string, start: number): ScriptElement {
  const tagGt = findTagEnd(lower, start + SCRIPT_OPEN.length);
  const tagEnd = tagGt === -1 ? lower.length : tagGt + 1;

  const closeAt = findCloseTag(lower, tagEnd);
  const closeGt = closeAt === -1 ? -1 : lower.indexOf(">", closeAt + SCRIPT_CLOSE.length);
  let bodyEnd = html.length;
  let end = html.length;
  if (closeGt !== -1) {
    bodyEnd = closeAt;
    end = closeGt + 1;
    while (end < html.length && isSpace(lower.charAt(end))) end += 1;
  }

  const src = srcAttribute(lower.slice(start, tagEnd));
  const isLoader = src !== undefined && src.trim().startsWith(GTAG_LOADER_PREFIX);
  const body = html.slice(tagEnd, bodyEnd);
  const isInit = !isLoader && GTAG_INIT_DATALAYER.test(body) && GTAG_INIT_FUNCTION.test(body);
  return { start, end, isLoader, isInit };
}

/** One pass over the document: removes each gtag loader and init, keeps every other element. */
function stripOnce(html: string): AnalyticsStripResult & { readonly changed: boolean } {
  const lower = asciiLower(html);
  const pieces: string[] = [];
  let cursor = 0;
  let loadersRemoved = 0;
  let initsRemoved = 0;
  let from = 0;
  for (;;) {
    const start = lower.indexOf(SCRIPT_OPEN, from);
    if (start === -1) break;
    if (!isTagBoundary(lower.charAt(start + SCRIPT_OPEN.length))) {
      from = start + 1;
      continue;
    }
    const element = readScriptElement(html, lower, start);
    // Text inside a script is never markup, so the search resumes after the whole element.
    from = element.end;
    if (!element.isLoader && !element.isInit) continue;
    if (element.isLoader) loadersRemoved += 1;
    else initsRemoved += 1;
    pieces.push(html.slice(cursor, element.start));
    cursor = element.end;
  }
  pieces.push(html.slice(cursor));
  const out = pieces.join("");
  return { html: out, loadersRemoved, initsRemoved, changed: out !== html };
}

/**
 * Pure. Removes Google Tag Manager's loader script and the inline `dataLayer` / `gtag()` init
 * script from one HTML document. Every other script element is kept byte for byte. Passes repeat
 * until one changes nothing, so a removal that forms a new `<script` tag is handled too.
 */
export function stripGtagScripts(html: string): AnalyticsStripResult {
  let current = html;
  let loadersRemoved = 0;
  let initsRemoved = 0;
  let changed: boolean;
  do {
    const pass = stripOnce(current);
    current = pass.html;
    loadersRemoved += pass.loadersRemoved;
    initsRemoved += pass.initsRemoved;
    changed = pass.changed;
  } while (changed);
  return { html: current, loadersRemoved, initsRemoved };
}

/** Pure. Forbidden analytics text found in a file's text, by name. Empty when clean. */
export function analyticsHits(text: string): string[] {
  const lower = text.toLowerCase();
  return FORBIDDEN_SITE_TEXT.filter((needle) => lower.includes(needle));
}

/**
 * Pure. Why a published path must not exist, or undefined when it may. Traces are the Playwright
 * `trace/` folder (any depth), `*.trace` and `*.network` files; videos are `.webm` and `.mp4`; zip
 * archives are never published (Playwright's `data/*.zip` attachments and traces).
 */
export function forbiddenSitePathReason(relativePath: string): string | undefined {
  const segments = relativePath.split("/");
  if (segments.includes("trace")) return "trace directory";
  if (/\.(zip|webm|mp4)$/iu.test(relativePath)) return "zip or video file";
  if (/\.(trace|network)$/iu.test(relativePath)) return "trace file";
  return undefined;
}
