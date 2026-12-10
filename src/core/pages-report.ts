/**
 * Pure rules for the report that is published to GitHub Pages (scripts/prepare-pages-report.mts
 * does the file I/O). The Playwright HTML report sits at the site root and the Allure report under
 * `allure/`; both are public, so no analytics script may reach a visitor and no trace or video may
 * be published.
 */

/** Allure's awesome and dashboard pages load Google Tag Manager's gtag.js with this exact host. */
const GTAG_LOADER_SRC =
  /<script\b[^>]*\bsrc\s*=\s*(["'])https:\/\/www\.googletagmanager\.com\/gtag\/js\?[^"'<>]*\1[^>]*>\s*<\/script>\s*/giu;

/** One inline script element. The body cannot run past its own closing tag. */
const INLINE_SCRIPT = /<script\b[^>]*>(?:(?!<\/script>)[\s\S])*<\/script>\s*/giu;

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

/**
 * Pure. Removes Google Tag Manager's loader script and the inline `dataLayer` / `gtag()` init
 * script from one HTML document. Every other script element is kept byte for byte.
 */
export function stripGtagScripts(html: string): AnalyticsStripResult {
  let loadersRemoved = 0;
  const withoutLoader = html.replace(GTAG_LOADER_SRC, () => {
    loadersRemoved += 1;
    return "";
  });
  let initsRemoved = 0;
  const cleaned = withoutLoader.replace(INLINE_SCRIPT, (block) => {
    if (!GTAG_INIT_DATALAYER.test(block) || !GTAG_INIT_FUNCTION.test(block)) return block;
    initsRemoved += 1;
    return "";
  });
  return { html: cleaned, loadersRemoved, initsRemoved };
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
