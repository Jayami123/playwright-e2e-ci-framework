import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  entriesToReplace,
  isPagesVariant,
  PAGES_ARTIFACT_TAR,
  type PagesVariant,
  type RestoreCandidate,
  selectRestorableRun,
  siteSubdirForVariant,
} from "../src/core/pages-restore.js";

/**
 * Keeps both reports on one GitHub Pages site. A Pages deploy replaces the whole site, so pages-build
 * restores the last successful site before it builds, and replaces only the subtree it owns.
 *
 *   restore-pages-site.mts restore <main|nightly> <site-dir>
 *     Downloads the Pages artifact of the most recent successful pages-build on main (see
 *     selectRestorableRun), extracts it into <site-dir>, then removes the entries that this variant
 *     replaces (entriesToReplace). Never fails the build: when nothing can be restored, it logs a
 *     GitHub warning and leaves <site-dir> empty, so the other variant's pages come back on its next run.
 *
 *   restore-pages-site.mts place <main|nightly> <build-dir> <site-dir>
 *     Copies the freshly built report of this variant into its subtree of <site-dir>: the site root for
 *     main, `nightly/` for nightly.
 *
 * Environment: GITHUB_REPOSITORY, GITHUB_RUN_ID and GH_TOKEN (read by the gh CLI) on CI.
 * P1_PAGES_WORKFLOW_PATH (default .github/workflows/p1-e2e.yml) and P1_PAGES_BRANCH (default main)
 * narrow the search. P1_RESTORE_FIXTURE is for offline tests only: a JSON file with the same runs,
 * jobs and artifacts the API returns, plus `zips` mapping an artifact id to a local zip file.
 */

const DEFAULT_WORKFLOW_PATH = ".github/workflows/p1-e2e.yml";
/** The most recent runs to examine. Each one costs two API calls, and most deploys are recent. */
const MAX_RUNS_EXAMINED = 20;

interface RawJob {
  readonly name: string;
  readonly conclusion: string | null;
}

interface RawArtifact {
  readonly id: number;
  readonly name: string;
  readonly expired: boolean;
}

interface RawRun {
  readonly id: number;
  readonly path: string;
  readonly head_branch: string | null;
  readonly run_attempt: number;
  readonly jobs: readonly RawJob[];
  readonly artifacts: readonly RawArtifact[];
}

/** Where runs and artifacts come from: the GitHub API on CI, a fixture file in offline tests. */
interface PagesSource {
  listRuns(branch: string, workflowPath: string): RawRun[];
  downloadArtifact(artifactId: number): Buffer;
}

function ghApi(endpoint: string): Buffer {
  return execFileSync("gh", ["api", endpoint], { maxBuffer: 1024 * 1024 * 1024 });
}

function apiSource(repository: string): PagesSource {
  return {
    listRuns(branch, workflowPath) {
      const runsPage = JSON.parse(
        ghApi(
          `repos/${repository}/actions/runs?branch=${branch}&status=completed&per_page=50`,
        ).toString("utf8"),
      ) as {
        workflow_runs: {
          id: number;
          path: string;
          head_branch: string | null;
          run_attempt: number;
        }[];
      };
      return runsPage.workflow_runs
        .filter((run) => run.path === workflowPath)
        .slice(0, MAX_RUNS_EXAMINED)
        .map((run) => {
          const jobs = JSON.parse(
            ghApi(`repos/${repository}/actions/runs/${String(run.id)}/jobs?per_page=100`).toString(
              "utf8",
            ),
          ) as { jobs: RawJob[] };
          const artifacts = JSON.parse(
            ghApi(
              `repos/${repository}/actions/runs/${String(run.id)}/artifacts?per_page=100`,
            ).toString("utf8"),
          ) as { artifacts: RawArtifact[] };
          return { ...run, jobs: jobs.jobs, artifacts: artifacts.artifacts };
        });
    },
    downloadArtifact(artifactId) {
      return ghApi(`repos/${repository}/actions/artifacts/${String(artifactId)}/zip`);
    },
  };
}

function fixtureSource(fixturePath: string): PagesSource {
  const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf8")) as {
    runs: RawRun[];
    zips: Record<string, string>;
  };
  return {
    listRuns: () => fixture.runs,
    downloadArtifact(artifactId) {
      const file = fixture.zips[String(artifactId)];
      if (file === undefined) throw new Error(`no fixture zip for artifact ${String(artifactId)}`);
      return fs.readFileSync(path.resolve(path.dirname(fixturePath), file));
    },
  };
}

function toCandidate(run: RawRun): RestoreCandidate {
  const pagesBuild = run.jobs.find((job) => job.name === "pages-build");
  return {
    runId: run.id,
    workflowPath: run.path,
    headBranch: run.head_branch ?? undefined,
    runAttempt: run.run_attempt,
    pagesBuildConclusion: pagesBuild?.conclusion ?? undefined,
    artifacts: run.artifacts,
  };
}

function warn(message: string): void {
  console.warn(`::warning title=Pages restore::${message}`);
}

function emptyDir(dir: string): void {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function restore(variant: PagesVariant, siteDir: string): void {
  emptyDir(siteDir);
  const branch = process.env.P1_PAGES_BRANCH?.trim() || "main";
  const workflowPath = process.env.P1_PAGES_WORKFLOW_PATH?.trim() || DEFAULT_WORKFLOW_PATH;
  const currentRunId = Number(process.env.GITHUB_RUN_ID ?? "0");
  const fixture = process.env.P1_RESTORE_FIXTURE?.trim();
  const source =
    fixture !== undefined && fixture !== ""
      ? fixtureSource(fixture)
      : apiSource(process.env.GITHUB_REPOSITORY?.trim() ?? "");

  let selection;
  try {
    const candidates = source.listRuns(branch, workflowPath).map(toCandidate);
    selection = selectRestorableRun(candidates, { currentRunId, branch, workflowPath });
  } catch (error) {
    warn(`could not list previous runs (${error instanceof Error ? error.name : "error"})`);
    return;
  }
  if (selection === undefined) {
    warn(
      `no previous successful pages-build on ${branch} with a Pages artifact; the other report's pages start empty until its next run`,
    );
    return;
  }

  const work = fs.mkdtempSync(path.join(os.tmpdir(), "pages-restore-"));
  try {
    const zipPath = path.join(work, "artifact.zip");
    fs.writeFileSync(zipPath, source.downloadArtifact(selection.artifactId));
    execFileSync("unzip", ["-o", "-q", zipPath, PAGES_ARTIFACT_TAR, "-d", work]);
    execFileSync("tar", [
      "--no-same-owner",
      "-xf",
      path.join(work, PAGES_ARTIFACT_TAR),
      "-C",
      siteDir,
    ]);
  } catch (error) {
    emptyDir(siteDir);
    warn(
      `could not extract run ${String(selection.runId)} (${error instanceof Error ? error.name : "error"}); starting from an empty site`,
    );
    return;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }

  const replaced = entriesToReplace(variant, fs.readdirSync(siteDir));
  for (const entry of replaced) {
    fs.rmSync(path.join(siteDir, entry), { recursive: true, force: true });
  }
  console.log(
    `restored run ${String(selection.runId)} (${selection.artifactName}); replaced for ${variant}: ${replaced.join(", ") || "nothing"}`,
  );
}

function place(variant: PagesVariant, buildDir: string, siteDir: string): void {
  if (!fs.existsSync(path.join(buildDir, "index.html"))) {
    throw new Error(`no index.html in ${buildDir}; the ${variant} report was not built`);
  }
  const target = path.join(siteDir, siteSubdirForVariant(variant));
  fs.mkdirSync(target, { recursive: true });
  fs.cpSync(buildDir, target, { recursive: true });
  console.log(`placed the ${variant} report at ${path.relative(process.cwd(), target) || "."}`);
}

const [command, variantArg, ...rest] = process.argv.slice(2);
if (variantArg === undefined || !isPagesVariant(variantArg)) {
  console.error("usage: restore-pages-site.mts <restore|place> <main|nightly> <paths...>");
  process.exit(2);
}
if (command === "restore" && rest.length === 1) {
  restore(variantArg, rest[0] ?? "");
} else if (command === "place" && rest.length === 2) {
  place(variantArg, rest[0] ?? "", rest[1] ?? "");
} else {
  console.error("usage: restore-pages-site.mts <restore|place> <main|nightly> <paths...>");
  process.exit(2);
}
