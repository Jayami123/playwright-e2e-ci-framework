import { expect, test } from "@playwright/test";
import { publishedHistoryUrl } from "../../src/core/allure-history.js";
import {
  entriesToReplace,
  isPagesVariant,
  pagesArtifactName,
  pipelineLabel,
  type RestoreCandidate,
  selectRestorableRun,
  siteSubdirForVariant,
} from "../../src/core/pages-restore.js";

const WORKFLOW = ".github/workflows/p1-e2e.yml";
const OPTIONS = { currentRunId: 900, branch: "main", workflowPath: WORKFLOW };

function run(overrides: Partial<RestoreCandidate> & { runId: number }): RestoreCandidate {
  return {
    workflowPath: WORKFLOW,
    headBranch: "main",
    runAttempt: 1,
    pagesBuildConclusion: "success",
    artifacts: [
      {
        id: overrides.runId * 10,
        name: pagesArtifactName(overrides.runAttempt ?? 1),
        expired: false,
      },
    ],
    ...overrides,
  };
}

test.describe("Pages variants", () => {
  test("main owns the site root and nightly owns nightly/", { tag: ["@unit"] }, () => {
    expect(siteSubdirForVariant("main")).toBe("");
    expect(siteSubdirForVariant("nightly")).toBe("nightly");
    expect(pipelineLabel("main")).toBe("main push");
    expect(pipelineLabel("nightly")).toBe("nightly");
    expect(isPagesVariant("nightly")).toBe(true);
    expect(isPagesVariant("Nightly")).toBe(false);
    expect(isPagesVariant("")).toBe(false);
  });

  test(
    "the nightly history lives under nightly/ and never beside the root history",
    { tag: ["@unit"] },
    () => {
      expect(
        publishedHistoryUrl("https://example.test/site/", siteSubdirForVariant("nightly")),
      ).toBe("https://example.test/site/nightly/allure/history/history.jsonl");
      expect(publishedHistoryUrl("https://example.test/site/", siteSubdirForVariant("main"))).toBe(
        "https://example.test/site/allure/history/history.jsonl",
      );
    },
  );

  test("a main build replaces everything but nightly/", { tag: ["@unit"] }, () => {
    const entries = ["index.html", "data", "allure", "nightly"];
    expect(entriesToReplace("main", entries)).toEqual(["index.html", "data", "allure"]);
  });

  test("a nightly build replaces only nightly/", { tag: ["@unit"] }, () => {
    expect(entriesToReplace("nightly", ["index.html", "allure", "nightly"])).toEqual(["nightly"]);
    expect(entriesToReplace("nightly", ["index.html"])).toEqual([]);
  });
});

test.describe("choosing the previous site to restore", () => {
  test(
    "picks the newest successful pages-build on main with a live artifact",
    { tag: ["@unit"] },
    () => {
      const selection = selectRestorableRun([run({ runId: 500 }), run({ runId: 400 })], OPTIONS);
      expect(selection).toEqual({ runId: 500, artifactId: 5000, artifactName: "github-pages-1" });
    },
  );

  test(
    "skips the current run, other branches, other workflows and failed builds",
    { tag: ["@unit"] },
    () => {
      const selection = selectRestorableRun(
        [
          run({ runId: 900 }),
          run({ runId: 800, headBranch: "feature" }),
          run({ runId: 700, workflowPath: ".github/workflows/other.yml" }),
          run({ runId: 600, pagesBuildConclusion: "failure" }),
          run({ runId: 550, pagesBuildConclusion: undefined }),
          run({ runId: 500 }),
        ],
        OPTIONS,
      );
      expect(selection?.runId).toBe(500);
    },
  );

  test(
    "skips a run whose Pages artifact expired or belongs to another attempt",
    { tag: ["@unit"] },
    () => {
      const expired = run({
        runId: 500,
        artifacts: [{ id: 1, name: "github-pages-1", expired: true }],
      });
      const otherAttempt = run({
        runId: 400,
        runAttempt: 2,
        artifacts: [{ id: 2, name: "github-pages-1", expired: false }],
      });
      expect(selectRestorableRun([expired, otherAttempt], OPTIONS)).toBeUndefined();
    },
  );

  test("uses the artifact of the run's latest attempt", { tag: ["@unit"] }, () => {
    const rerun = run({
      runId: 300,
      runAttempt: 2,
      artifacts: [
        { id: 31, name: "github-pages-1", expired: false },
        { id: 32, name: "github-pages-2", expired: false },
      ],
    });
    expect(selectRestorableRun([rerun], OPTIONS)).toEqual({
      runId: 300,
      artifactId: 32,
      artifactName: "github-pages-2",
    });
  });

  test("returns nothing when no run qualifies", { tag: ["@unit"] }, () => {
    expect(selectRestorableRun([], OPTIONS)).toBeUndefined();
  });
});
