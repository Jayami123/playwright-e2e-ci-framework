/**
 * Pure rules for the GitHub Pages site that holds two reports. The push-to-main report owns the site
 * root (`main`), and the nightly report lives under `nightly/`. A Pages deploy replaces the whole
 * site, so each pages-build restores the last successful site and replaces only its own part
 * (scripts/restore-pages-site.mts does the GitHub and file I/O).
 */

export const PAGES_VARIANTS = ["main", "nightly"] as const;
export type PagesVariant = (typeof PAGES_VARIANTS)[number];

/** The subtree that the nightly report owns, relative to the site root. */
export const NIGHTLY_SITE_DIR = "nightly";

/** The file that actions/upload-pages-artifact puts inside the artifact zip (a plain tar). */
export const PAGES_ARTIFACT_TAR = "artifact.tar";

export function isPagesVariant(value: string): value is PagesVariant {
  return (PAGES_VARIANTS as readonly string[]).includes(value);
}

/** Pure. The directory under the site root that a variant owns: "" for main, "nightly" for nightly. */
export function siteSubdirForVariant(variant: PagesVariant): string {
  return variant === "main" ? "" : NIGHTLY_SITE_DIR;
}

/** Pure. Human label for the Allure environment table. */
export function pipelineLabel(variant: PagesVariant): string {
  return variant === "main" ? "main push" : "nightly";
}

/**
 * Pure. The top-level entries of a restored site that a build of `variant` replaces. The main build
 * replaces everything except the nightly subtree. The nightly build replaces only the nightly subtree.
 */
export function entriesToReplace(variant: PagesVariant, entries: readonly string[]): string[] {
  return variant === "main"
    ? entries.filter((entry) => entry !== NIGHTLY_SITE_DIR)
    : entries.filter((entry) => entry === NIGHTLY_SITE_DIR);
}

/** The Pages artifact that a run's pages-build uploaded (`github-pages-<run_attempt>`). */
export function pagesArtifactName(runAttempt: number): string {
  return `github-pages-${String(runAttempt)}`;
}

export interface RestoreCandidateArtifact {
  readonly id: number;
  readonly name: string;
  readonly expired: boolean;
}

export interface RestoreCandidate {
  readonly runId: number;
  readonly workflowPath: string;
  readonly headBranch: string | undefined;
  readonly runAttempt: number;
  /** Conclusion of the latest attempt's pages-build job, or undefined when it did not run. */
  readonly pagesBuildConclusion: string | undefined;
  readonly artifacts: readonly RestoreCandidateArtifact[];
}

export interface RestoreSelection {
  readonly runId: number;
  readonly artifactId: number;
  readonly artifactName: string;
}

export interface RestoreSelectionOptions {
  readonly currentRunId: number;
  readonly branch: string;
  readonly workflowPath: string;
}

/**
 * Pure. The most recent run of this workflow on `branch` whose pages-build succeeded and whose Pages
 * artifact has not expired. Candidates come newest first, as the Actions API lists them. The current
 * run, other workflows and other branches are skipped. Undefined when nothing qualifies, in which
 * case the restored part of the site is empty.
 */
export function selectRestorableRun(
  candidates: readonly RestoreCandidate[],
  options: RestoreSelectionOptions,
): RestoreSelection | undefined {
  for (const run of candidates) {
    if (run.runId === options.currentRunId) continue;
    if (run.workflowPath !== options.workflowPath) continue;
    if (run.headBranch !== options.branch) continue;
    if (run.pagesBuildConclusion !== "success") continue;
    const name = pagesArtifactName(run.runAttempt);
    const artifact = run.artifacts.find((a) => a.name === name && !a.expired);
    if (artifact === undefined) continue;
    return { runId: run.runId, artifactId: artifact.id, artifactName: artifact.name };
  }
  return undefined;
}
