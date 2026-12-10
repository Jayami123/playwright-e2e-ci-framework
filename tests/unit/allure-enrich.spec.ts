import { expect, test } from "@playwright/test";
import {
  type AllureResultFile,
  annotationsByKeyFromPlaywrightReport,
  areaFeature,
  browserFromProject,
  containsStrippedAttachment,
  docFileForId,
  enrichResult,
  type EnrichContext,
  environmentProperties,
  escapeProperty,
  executorInfo,
  idCandidates,
  innermostDescribe,
  joinKey,
  joinKeyFromResult,
  knownIssueRecord,
  knownIssueRules,
  linkForRecord,
  normalizeTags,
  OBSERVATIONS_URL_PREFIX,
  parseAllureResult,
  productEpic,
  referencedAttachmentSources,
  resolveAllureResultsDir,
  resolveSeverity,
  runtimeInfoFromEnv,
  stripTracesAndVideos,
  isStrippedAttachment,
  titleCaseSlug,
} from "../../src/core/allure-enrich.js";

const DOCS = [
  { fileName: "cal-2fa-known-issues.md", text: "## P7-OBS-CAL-2FA-002 replay" },
  { fileName: "documenso-2fa-known-issues.md", text: "## P7-OBS-DOC-2FA-002 replay" },
  {
    fileName: "medusa-known-issues.md",
    text: "## MED-F-02 (`P1-MED-FW-X04`): concurrent double cancel",
  },
];

const EMPTY_CTX: EnrichContext = { annotationsByKey: new Map(), docs: DOCS };

/** A minimal allure-playwright result for one attempt of one test. */
function result(overrides: {
  readonly name?: string;
  readonly suite?: string;
  readonly subSuite?: string;
  readonly project?: string;
  readonly tags?: readonly string[];
  readonly labels?: AllureResultFile["labels"];
  readonly links?: AllureResultFile["links"];
  readonly steps?: AllureResultFile["steps"];
  readonly description?: string;
}): AllureResultFile {
  const labels = [
    { name: "language", value: "javascript" },
    { name: "framework", value: "playwright" },
    ...(overrides.suite === undefined ? [] : [{ name: "suite", value: overrides.suite }]),
    ...(overrides.subSuite === undefined ? [] : [{ name: "subSuite", value: overrides.subSuite }]),
    ...(overrides.tags ?? []).map((tag) => ({ name: "tag", value: tag })),
    ...(overrides.labels ?? []),
  ];
  return {
    uuid: "00000000-0000-4000-8000-000000000001",
    name: overrides.name ?? "P1-CAL-X-001 does something",
    historyId: "hist:abc",
    status: "failed",
    statusDetails: { message: "Error: boom" },
    stage: "finished",
    attachments: [{ name: "error-context", source: "a.md", type: "text/markdown" }],
    parameters: [{ name: "Project", value: overrides.project ?? "cal-chromium" }],
    labels,
    links: overrides.links ?? [],
    steps: overrides.steps ?? [],
    start: 1,
    stop: 2,
    testCaseId: "tc",
    fullName: "file.spec.ts › title",
    ...(overrides.description === undefined ? {} : { description: overrides.description }),
  };
}

function labelsNamed(r: AllureResultFile, name: string): string[] {
  return r.labels.filter((l) => l.name === name).map((l) => l.value);
}

test.describe("product, area and story mapping", () => {
  test("the first folder under tests/ maps to a product name", { tag: ["@unit"] }, () => {
    expect(productEpic("cal/auth/2fa.spec.ts", "cal-chromium")).toBe("Cal.com");
    expect(productEpic("documenso/fw/signing.spec.ts", undefined)).toBe("Documenso");
    expect(productEpic("twenty/live/x.spec.ts", undefined)).toBe("Twenty");
    expect(productEpic("medusa/api/races.spec.ts", undefined)).toBe("Medusa");
    expect(productEpic("unit/totp.spec.ts", "unit")).toBe("Framework unit tests");
    expect(productEpic("setup/cal.setup.ts", "cal-setup")).toBe("Setup");
  });

  test("an unknown product folder is title-cased, not dropped", { tag: ["@unit"] }, () => {
    expect(productEpic("new-product/auth/x.spec.ts", undefined)).toBe("New Product");
  });

  test(
    "without a file path the epic falls back to the project name, then to a placeholder",
    { tag: ["@unit"] },
    () => {
      expect(productEpic(undefined, "medusa-chromium")).toBe("Medusa");
      expect(productEpic("", "rate-thing")).toBe("Rate");
      expect(productEpic(undefined, undefined)).toBe("Unknown product");
    },
  );

  test(
    "the feature is the area folder, with a readable name for known areas",
    { tag: ["@unit"] },
    () => {
      expect(areaFeature("cal/auth/2fa.spec.ts")).toBe("Authentication");
      expect(areaFeature("documenso/rate-limit/login.spec.ts")).toBe("Rate limiting");
      expect(areaFeature("cal/tz-i18n/dst.spec.ts")).toBe("Time zones and i18n");
      expect(areaFeature("cal/a11y/smoke.a11y.spec.ts")).toBe("Accessibility");
    },
  );

  test(
    "an unknown area folder is title-cased; a file directly under a product uses its name",
    { tag: ["@unit"] },
    () => {
      expect(areaFeature("cal/new-thing/x.spec.ts")).toBe("New Thing");
      expect(areaFeature("unit/totp.spec.ts")).toBe("Totp");
      expect(areaFeature("setup/cal.setup.ts")).toBe("Cal");
      expect(areaFeature(undefined)).toBe("Unknown feature");
    },
  );

  test("the story is the innermost describe block", { tag: ["@unit"] }, () => {
    expect(innermostDescribe("outer > inner")).toBe("inner");
    expect(innermostDescribe("only")).toBe("only");
    expect(innermostDescribe(undefined)).toBeUndefined();
    expect(innermostDescribe("")).toBeUndefined();
  });

  test("titleCaseSlug never throws on odd input", { tag: ["@unit"] }, () => {
    expect(titleCaseSlug("rate-limit")).toBe("Rate Limit");
    expect(titleCaseSlug("--")).toBe("");
    expect(titleCaseSlug("UPPER_case")).toBe("Upper Case");
  });
});

test.describe("severity, tags and browser", () => {
  test("priority P0 to P3 maps to blocker, critical, normal, minor", { tag: ["@unit"] }, () => {
    const mapped = ["P0", "P1", "P2", "P3"].map((priority) =>
      resolveSeverity({ priority, tags: [], existing: undefined }),
    );
    expect(mapped).toEqual(["blocker", "critical", "normal", "minor"]);
  });

  test("a @smoke test without priority is critical", { tag: ["@unit"] }, () => {
    expect(resolveSeverity({ priority: undefined, tags: ["smoke"], existing: undefined })).toBe(
      "critical",
    );
  });

  test("an existing severity is kept, and the priority overrides it", { tag: ["@unit"] }, () => {
    expect(resolveSeverity({ priority: undefined, tags: [], existing: "minor" })).toBe("minor");
    expect(resolveSeverity({ priority: "P0", tags: [], existing: "minor" })).toBe("blocker");
  });

  test(
    "with nothing to go on the severity is normal, and an unknown priority is ignored",
    { tag: ["@unit"] },
    () => {
      expect(resolveSeverity({ priority: undefined, tags: [], existing: undefined })).toBe(
        "normal",
      );
      expect(resolveSeverity({ priority: "P9", tags: [], existing: undefined })).toBe("normal");
    },
  );

  test("tags lose their leading @ and duplicates", { tag: ["@unit"] }, () => {
    expect(normalizeTags(["@smoke", "cal", "@smoke", " ", "@cal"])).toEqual(["smoke", "cal"]);
  });

  test(
    "the browser comes from the project name and is absent for non-browser projects",
    { tag: ["@unit"] },
    () => {
      expect(browserFromProject("cal-chromium")).toBe("chromium");
      expect(browserFromProject("cal-firefox")).toBe("firefox");
      expect(browserFromProject("documenso-rate-limit-chromium")).toBe("chromium");
      expect(browserFromProject("unit")).toBeUndefined();
      expect(browserFromProject(undefined)).toBeUndefined();
    },
  );
});

test.describe("known issues and links", () => {
  test(
    "observation ids are found in the text, with bug ids as a fallback",
    { tag: ["@unit"] },
    () => {
      expect(idCandidates("P7-OBS-DOC-2FA-002: Documenso accepts TOTP replay")).toEqual([
        "P7-OBS-DOC-2FA-002",
      ]);
      expect(idCandidates("PRODUCT BUG MED-F-02: two concurrent cancels")).toEqual(["MED-F-02"]);
      expect(idCandidates("EXPIRED_TOKEN_DB_SEAM")).toEqual([]);
    },
  );

  test("a doc matches an id only as a whole token", { tag: ["@unit"] }, () => {
    expect(docFileForId("P7-OBS-CAL-2FA-002", DOCS)).toBe("cal-2fa-known-issues.md");
    expect(docFileForId("P7-OBS-CAL-2FA-00", DOCS)).toBeUndefined();
    expect(docFileForId("MED-F-02", DOCS)).toBe("medusa-known-issues.md");
  });

  test("an observation id links to its doc file in the repo", { tag: ["@unit"] }, () => {
    const record = knownIssueRecord(
      { type: "issue", description: "P7-OBS-DOC-2FA-002: replay" },
      DOCS,
    );
    expect(record).toBeDefined();
    if (record === undefined) {
      return;
    }
    expect(linkForRecord(record)).toEqual({
      type: "issue",
      name: "P7-OBS-DOC-2FA-002",
      url: `${OBSERVATIONS_URL_PREFIX}documenso-2fa-known-issues.md`,
    });
  });

  test(
    "an observation annotation becomes a link type, an issue stays issue",
    { tag: ["@unit"] },
    () => {
      const obs = knownIssueRecord(
        { type: "observation", description: "PRODUCT BUG MED-F-02: concurrent" },
        DOCS,
      );
      expect(obs && linkForRecord(obs)?.type).toBe("link");
      const issue = knownIssueRecord(
        { type: "known-issue", description: "PRODUCT BUG MED-F-02: x" },
        DOCS,
      );
      expect(issue && linkForRecord(issue)?.type).toBe("issue");
    },
  );

  test("a URL description is used as the link itself", { tag: ["@unit"] }, () => {
    const record = knownIssueRecord(
      { type: "issue", description: "https://example.com/issues/9" },
      DOCS,
    );
    expect(record && linkForRecord(record)).toEqual({
      type: "issue",
      name: "https://example.com/issues/9",
      url: "https://example.com/issues/9",
    });
  });

  test(
    "text with no URL and no doc has no link, and is not a known issue record",
    { tag: ["@unit"] },
    () => {
      const record = knownIssueRecord({ type: "issue", description: "TW-UNKNOWN-9: no doc" }, DOCS);
      expect(record?.id).toBe("TW-UNKNOWN-9");
      expect(record && linkForRecord(record)).toBeUndefined();
      expect(knownIssueRecord({ type: "priority", description: "P1" }, DOCS)).toBeUndefined();
    },
  );
});

test.describe("enrichResult", () => {
  test(
    "labels, severity and links are set from a static annotation set",
    { tag: ["@unit"] },
    () => {
      const raw = result({
        suite: "cal/auth/2fa.spec.ts",
        subSuite: "2FA > login",
        project: "cal-chromium",
        tags: ["@cal", "@smoke", "@cal"],
        links: [
          { type: "issue", url: "P7-OBS-CAL-2FA-002: Cal accepts TOTP replay" },
          { type: "issue", url: "https://example.com/issues/9" },
        ],
        steps: [
          { name: "testId: P1-CAL-2FA-001" },
          { name: "priority: P0" },
          { name: 'Expect "toBe"' },
        ],
      });
      const out = enrichResult(raw, EMPTY_CTX);

      expect(labelsNamed(out, "ALLURE_ID")).toEqual(["P1-CAL-2FA-001"]);
      expect(labelsNamed(out, "testId")).toEqual(["P1-CAL-2FA-001"]);
      expect(labelsNamed(out, "priority")).toEqual(["P0"]);
      expect(labelsNamed(out, "severity")).toEqual(["blocker"]);
      expect(labelsNamed(out, "epic")).toEqual(["Cal.com"]);
      expect(labelsNamed(out, "feature")).toEqual(["Authentication"]);
      expect(labelsNamed(out, "story")).toEqual(["login"]);
      expect(labelsNamed(out, "tag")).toEqual(["cal", "smoke"]);
      expect(labelsNamed(out, "browser")).toEqual(["chromium"]);
      expect(labelsNamed(out, "knownIssue")).toEqual([
        "P7-OBS-CAL-2FA-002",
        "https://example.com/issues/9",
      ]);
      expect(out.links).toEqual([
        {
          type: "issue",
          name: "P7-OBS-CAL-2FA-002",
          url: `${OBSERVATIONS_URL_PREFIX}cal-2fa-known-issues.md`,
        },
        {
          type: "issue",
          name: "https://example.com/issues/9",
          url: "https://example.com/issues/9",
        },
      ]);
    },
  );

  test(
    "the Playwright project and parameters are untouched, so the same test on two browsers stays apart",
    { tag: ["@unit"] },
    () => {
      const chromium = enrichResult(
        result({ project: "cal-chromium", suite: "cal/auth/x.spec.ts" }),
        EMPTY_CTX,
      );
      const firefox = enrichResult(
        result({ project: "cal-firefox", suite: "cal/auth/x.spec.ts" }),
        EMPTY_CTX,
      );
      expect(chromium.parameters).toEqual([{ name: "Project", value: "cal-chromium" }]);
      expect(firefox.parameters).toEqual([{ name: "Project", value: "cal-firefox" }]);
      expect(chromium.historyId).toBe(firefox.historyId);
      expect(labelsNamed(chromium, "browser")).toEqual(["chromium"]);
      expect(labelsNamed(firefox, "browser")).toEqual(["firefox"]);
    },
  );

  test(
    "a URL issue link from allure-playwright is kept once, not duplicated",
    { tag: ["@unit"] },
    () => {
      const raw = result({
        links: [
          { type: "issue", url: "https://example.com/issues/9" },
          { type: "issue", url: "https://example.com/issues/9" },
        ],
        steps: [],
      });
      const out = enrichResult(raw, EMPTY_CTX);
      expect(out.links).toEqual([
        {
          type: "issue",
          name: "https://example.com/issues/9",
          url: "https://example.com/issues/9",
        },
      ]);
    },
  );

  test(
    "a runtime annotation from the Playwright JSON report is joined and applied",
    { tag: ["@unit"] },
    () => {
      const raw = result({
        suite: "twenty/auth/login.spec.ts",
        project: "twenty-chromium",
        subSuite: "login",
      });
      const key = joinKeyFromResult(raw);
      const ctx: EnrichContext = {
        annotationsByKey: new Map([
          [key, [{ type: "known-issue", description: "PRODUCT BUG TW-LOGIN-F-01: loader stuck" }]],
        ]),
        docs: DOCS,
      };
      const out = enrichResult(raw, ctx);
      expect(labelsNamed(out, "knownIssue")).toEqual(["TW-LOGIN-F-01"]);
      expect(out.description).toBe("Known issue: PRODUCT BUG TW-LOGIN-F-01: loader stuck");
    },
  );

  test("an unlinked observation is written into the description, once", { tag: ["@unit"] }, () => {
    const raw = result({
      steps: [{ name: "observation: EXPIRED_TOKEN_DB_SEAM" }],
      description: "Existing text",
    });
    const once = enrichResult(raw, EMPTY_CTX);
    expect(once.description).toBe("Existing text\nObservation: EXPIRED_TOKEN_DB_SEAM");
    expect(enrichResult(once, EMPTY_CTX).description).toBe(
      "Existing text\nObservation: EXPIRED_TOKEN_DB_SEAM",
    );
  });

  test(
    "the test without an annotation gets no testId, priority or known issue labels",
    { tag: ["@unit"] },
    () => {
      const out = enrichResult(result({ suite: "unit/totp.spec.ts", project: "unit" }), EMPTY_CTX);
      expect(labelsNamed(out, "ALLURE_ID")).toEqual([]);
      expect(labelsNamed(out, "priority")).toEqual([]);
      expect(labelsNamed(out, "knownIssue")).toEqual([]);
      expect(labelsNamed(out, "browser")).toEqual([]);
      expect(labelsNamed(out, "severity")).toEqual(["normal"]);
    },
  );

  test("a smoke test with no priority gets critical severity", { tag: ["@unit"] }, () => {
    const out = enrichResult(result({ suite: "cal/smoke/x.spec.ts", tags: ["@smoke"] }), EMPTY_CTX);
    expect(labelsNamed(out, "severity")).toEqual(["critical"]);
  });

  test("enrichment is idempotent: a second run gives the same result", { tag: ["@unit"] }, () => {
    const raw = result({
      suite: "documenso/auth/2fa.spec.ts",
      subSuite: "2FA",
      project: "documenso-chromium",
      tags: ["@documenso", "@smoke"],
      links: [{ type: "issue", url: "P7-OBS-DOC-2FA-002: replay" }],
      steps: [
        { name: "testId: P1-DOC-2FA-002" },
        { name: "priority: P1" },
        { name: "observation: X" },
      ],
    });
    const once = enrichResult(raw, EMPTY_CTX);
    const twice = enrichResult(once, EMPTY_CTX);
    expect(twice).toEqual(once);
    expect(labelsNamed(twice, "severity")).toHaveLength(1);
  });

  test("a result with an existing severity label keeps only one", { tag: ["@unit"] }, () => {
    const raw = result({
      suite: "cal/auth/x.spec.ts",
      labels: [{ name: "severity", value: "trivial" }],
      steps: [{ name: "priority: P2" }],
    });
    const out = enrichResult(raw, EMPTY_CTX);
    expect(labelsNamed(out, "severity")).toEqual(["normal"]);
  });

  test("the story does not duplicate the subSuite label", { tag: ["@unit"] }, () => {
    const out = enrichResult(result({ suite: "cal/auth/x.spec.ts", subSuite: "a > b" }), EMPTY_CTX);
    expect(labelsNamed(out, "subSuite")).toEqual(["a > b"]);
    expect(labelsNamed(out, "story")).toEqual(["b"]);
  });

  test("fields the enrichment does not own are kept as they were", { tag: ["@unit"] }, () => {
    const raw = result({ suite: "cal/auth/x.spec.ts" });
    const out = enrichResult(raw, EMPTY_CTX);
    expect(out.attachments).toEqual(raw.attachments);
    expect(out.historyId).toBe(raw.historyId);
    expect(out.statusDetails).toEqual(raw.statusDetails);
  });
});

test.describe("known-issue rules", () => {
  test("one rule per issue id, listing every test that names it", { tag: ["@unit"] }, () => {
    const a = enrichResult(
      result({
        name: "A",
        suite: "documenso/auth/2fa.spec.ts",
        steps: [{ name: "testId: P1-DOC-2FA-001" }, { name: "priority: P1" }],
        links: [{ type: "issue", url: "P7-OBS-DOC-2FA-002: replay" }],
      }),
      EMPTY_CTX,
    );
    const b = enrichResult(
      result({
        name: "B",
        suite: "documenso/auth/2fa.spec.ts",
        steps: [{ name: "testId: P1-DOC-2FA-002" }],
        links: [{ type: "issue", url: "P7-OBS-DOC-2FA-002: replay" }],
      }),
      EMPTY_CTX,
    );
    const rules = knownIssueRules([a, b], EMPTY_CTX);
    expect(rules).toHaveLength(1);
    expect(rules[0]).toEqual({
      resolution: "issue",
      issue: { id: "P7-OBS-DOC-2FA-002", type: "issue" },
      comment: "P7-OBS-DOC-2FA-002",
      testCaseId: ["P1-DOC-2FA-001", "P1-DOC-2FA-002"],
    });
  });

  test("a test without a testId or without an id produces no rule", { tag: ["@unit"] }, () => {
    const noId = enrichResult(
      result({
        steps: [{ name: "testId: P1-X-1" }],
        links: [{ type: "issue", url: "EXPIRED seam text" }],
      }),
      EMPTY_CTX,
    );
    const noTestId = enrichResult(
      result({ links: [{ type: "issue", url: "P7-OBS-DOC-2FA-002: replay" }] }),
      EMPTY_CTX,
    );
    expect(knownIssueRules([noId, noTestId], EMPTY_CTX)).toEqual([]);
  });
});

test.describe("Playwright JSON join", () => {
  test(
    "annotations, static and runtime, are keyed by project, file, describe chain and title",
    { tag: ["@unit"] },
    () => {
      const report = {
        suites: [
          {
            title: "cal/auth/2fa.spec.ts",
            specs: [],
            suites: [
              {
                title: "2FA",
                specs: [
                  {
                    title: "P1-CAL-2FA-001 login",
                    tests: [
                      {
                        projectName: "cal-chromium",
                        annotations: [
                          { type: "testId", description: "P1-CAL-2FA-001" },
                          { type: "priority", description: "P1" },
                          { type: "priority", description: "P1" },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      };
      const map = annotationsByKeyFromPlaywrightReport(report);
      const key = joinKey({
        project: "cal-chromium",
        file: "cal/auth/2fa.spec.ts",
        describe: "2FA",
        title: "P1-CAL-2FA-001 login",
      });
      expect(map.get(key)).toEqual([
        { type: "testId", description: "P1-CAL-2FA-001" },
        { type: "priority", description: "P1" },
      ]);
      expect(
        map.get(
          joinKey({
            project: "cal-firefox",
            file: "cal/auth/2fa.spec.ts",
            describe: "2FA",
            title: "P1-CAL-2FA-001 login",
          }),
        ),
      ).toBeUndefined();
    },
  );

  test(
    "an allure result and a Playwright test with the same names produce the same key",
    { tag: ["@unit"] },
    () => {
      const raw = result({
        name: "T",
        suite: "cal/auth/x.spec.ts",
        subSuite: "outer > inner",
        project: "cal-chromium",
      });
      expect(joinKeyFromResult(raw)).toBe(
        joinKey({
          project: "cal-chromium",
          file: "cal/auth/x.spec.ts",
          describe: "outer > inner",
          title: "T",
        }),
      );
    },
  );

  test("an unreadable report gives an empty map instead of throwing", { tag: ["@unit"] }, () => {
    expect(annotationsByKeyFromPlaywrightReport(undefined).size).toBe(0);
    expect(annotationsByKeyFromPlaywrightReport({ suites: "nope" }).size).toBe(0);
  });
});

test.describe("environment and executor", () => {
  test("environment.properties has the safe keys and escapes values", { tag: ["@unit"] }, () => {
    const text = environmentProperties({
      nodeVersion: "v22.1.0",
      platform: "linux",
      osVersion: "6.1 x64",
      playwrightVersion: "1.64.1",
      projects: ["cal-chromium", "unit", "documenso-firefox"],
      commitSha: "abc123",
      branch: "main",
      ci: {
        serverUrl: "https://github.com",
        repository: "owner/repo",
        runId: "42",
        runNumber: "7",
      },
    });
    expect(text).toContain("Playwright.version=1.64.1\n");
    expect(text).toContain("Node.version=v22.1.0\n");
    expect(text).toContain("OS.platform=linux\n");
    expect(text).toContain("Browsers=chromium, firefox\n");
    expect(text).toContain("Projects=cal-chromium, unit, documenso-firefox\n");
    expect(text).toContain("Git.commit=abc123\n");
    expect(text).toContain("CI.run.url=https://github.com/owner/repo/actions/runs/42\n");
    expect(text).not.toContain("Pipeline=");
    expect(escapeProperty("a=b:c#d\\e\nf")).toBe("a=b:c#d\\\\e\\nf");
  });

  test("missing values are left out of environment.properties", { tag: ["@unit"] }, () => {
    const text = environmentProperties({ nodeVersion: "v22", platform: "linux", projects: [] });
    expect(text).toBe("Node.version=v22\nOS.platform=linux\n");
  });

  test("executor.json is local without CI and GitHub Actions with it", { tag: ["@unit"] }, () => {
    expect(executorInfo({ nodeVersion: "v22", platform: "linux", projects: [] })).toEqual({
      name: "Local run",
      type: "local",
    });
    const gh = executorInfo({
      nodeVersion: "v22",
      platform: "linux",
      projects: [],
      ci: {
        serverUrl: "https://github.com",
        repository: "owner/repo",
        runId: "42",
        runNumber: "7",
      },
    });
    expect(gh).toEqual({
      name: "GitHub Actions",
      type: "github",
      url: "https://github.com/owner/repo",
      buildOrder: 7,
      buildName: "owner/repo run 7",
      buildUrl: "https://github.com/owner/repo/actions/runs/42",
    });
  });

  test("environment.properties names the pipeline for main and nightly", { tag: ["@unit"] }, () => {
    const base = { nodeVersion: "v22", platform: "linux", projects: [] };
    expect(environmentProperties({ ...base, pipeline: "main push" })).toContain(
      "Pipeline=main push\n",
    );
    expect(environmentProperties({ ...base, pipeline: "nightly" })).toContain("Pipeline=nightly\n");
  });

  test(
    "runtimeInfoFromEnv takes the pipeline only from a known variant",
    { tag: ["@unit"] },
    () => {
      expect(runtimeInfoFromEnv({ P1_REPORT_VARIANT: "main" })).toEqual({ pipeline: "main push" });
      expect(runtimeInfoFromEnv({ P1_REPORT_VARIANT: "nightly" })).toEqual({ pipeline: "nightly" });
      expect(runtimeInfoFromEnv({ P1_REPORT_VARIANT: "Nightly; rm -rf" })).toEqual({});
      expect(runtimeInfoFromEnv({})).toEqual({});
    },
  );

  test("runtimeInfoFromEnv reads only the GitHub variables it needs", { tag: ["@unit"] }, () => {
    const info = runtimeInfoFromEnv({
      GITHUB_SHA: "sha1",
      GITHUB_REF_NAME: "main",
      GITHUB_SERVER_URL: "https://github.com",
      GITHUB_REPOSITORY: "owner/repo",
      GITHUB_RUN_ID: "9",
      GITHUB_RUN_NUMBER: "3",
      GITHUB_TOKEN: "must-never-be-read",
      P1_SECRET: "nope",
    });
    expect(info).toEqual({
      commitSha: "sha1",
      branch: "main",
      ci: { serverUrl: "https://github.com", repository: "owner/repo", runId: "9", runNumber: "3" },
    });
    expect(JSON.stringify(info)).not.toContain("must-never-be-read");
  });

  test(
    "runtimeInfoFromEnv has no CI block when the run variables are incomplete",
    { tag: ["@unit"] },
    () => {
      expect(runtimeInfoFromEnv({ GITHUB_SERVER_URL: "https://github.com" })).toEqual({});
    },
  );
});

test.describe("parsing and configuration", () => {
  test("an allure result keeps every field it does not read", { tag: ["@unit"] }, () => {
    const parsed = parseAllureResult({ name: "x", status: "passed", uuid: "u", extra: { a: 1 } });
    expect(parsed?.uuid).toBe("u");
    expect(parsed?.extra).toEqual({ a: 1 });
    expect(parsed?.labels).toEqual([]);
  });

  test("a value that is not an Allure result is rejected", { tag: ["@unit"] }, () => {
    expect(parseAllureResult(null)).toBeUndefined();
    expect(parseAllureResult([])).toBeUndefined();
    expect(parseAllureResult({ name: 1, status: "passed" })).toBeUndefined();
    expect(parseAllureResult({ name: "x" })).toBeUndefined();
  });

  test(
    "the results directory defaults to allure-results and honours P1_ALLURE_RESULTS_DIR",
    { tag: ["@unit"] },
    () => {
      expect(resolveAllureResultsDir({})).toBe("allure-results");
      expect(resolveAllureResultsDir({ P1_ALLURE_RESULTS_DIR: "   " })).toBe("allure-results");
      expect(resolveAllureResultsDir({ P1_ALLURE_RESULTS_DIR: "out/results" })).toBe("out/results");
    },
  );
});

test.describe("idempotency", () => {
  test("a second enrichment pass gives the same result as the first", { tag: ["@unit"] }, () => {
    const raw = result({
      suite: "documenso/auth/2fa.spec.ts",
      project: "documenso-firefox",
      subSuite: "2FA > replay",
      tags: ["@smoke"],
      links: [
        { type: "issue", url: "P7-OBS-DOC-2FA-002: replay" },
        { type: "issue", url: "https://example.com/issues/9" },
      ],
      steps: [{ name: "testId: P1-DOC-2FA-009" }, { name: "observation: EXPIRED_TOKEN_DB_SEAM" }],
      description: "Existing text",
    });
    const ctx: EnrichContext = {
      annotationsByKey: new Map([
        [
          joinKeyFromResult(raw),
          [{ type: "known-issue", description: "PRODUCT BUG TW-LOGIN-F-01: loader stuck" }],
        ],
      ]),
      docs: DOCS,
    };
    const once = enrichResult(raw, ctx);
    expect(enrichResult(once, ctx)).toEqual(once);
    // Sorted by type, then description: issues first, observations last.
    expect(labelsNamed(once, "knownIssue")).toEqual([
      "P7-OBS-DOC-2FA-002",
      "TW-LOGIN-F-01",
      "https://example.com/issues/9",
      "EXPIRED_TOKEN_DB_SEAM",
    ]);
  });
});

test.describe("public output: traces and videos", () => {
  const TRACE = {
    name: "trace",
    source: "t-attachment.zip",
    type: "application/vnd.allure.playwright-trace",
  };
  const VIDEO = { name: "video", source: "v-attachment.webm", type: "video/webm" };
  const SHOT = { name: "screenshot", source: "s-attachment.png", type: "image/png" };
  const NOTE = { name: "error-context", source: "e-attachment.md", type: "text/markdown" };

  test(
    "classifies traces, videos and zip or video files, and keeps screenshots and text",
    { tag: ["@unit"] },
    () => {
      expect(isStrippedAttachment(TRACE)).toBe(true);
      expect(isStrippedAttachment(VIDEO)).toBe(true);
      expect(
        isStrippedAttachment({ name: "bundle", source: "x.zip", type: "application/zip" }),
      ).toBe(true);
      expect(isStrippedAttachment({ name: "clip", source: "x.mp4", type: "video/mp4" })).toBe(true);
      expect(isStrippedAttachment({ name: "stdout", source: "o.txt", type: "text/plain" })).toBe(
        false,
      );
      expect(isStrippedAttachment(SHOT)).toBe(false);
      expect(isStrippedAttachment(NOTE)).toBe(false);
    },
  );

  test(
    "removes top-level, nested step and container attachments and reports their files",
    { tag: ["@unit"] },
    () => {
      const doc = {
        name: "a test",
        status: "failed",
        attachments: [SHOT, TRACE],
        steps: [
          {
            name: "outer",
            attachments: [VIDEO, NOTE],
            steps: [{ name: "inner", attachments: [TRACE, SHOT], steps: [] }],
          },
        ],
        befores: [{ name: "Before", attachments: [VIDEO] }],
        afters: [{ name: "After", steps: [{ name: "deep", attachments: [TRACE] }] }],
      };
      const { value, removedSources } = stripTracesAndVideos(doc);
      expect(containsStrippedAttachment(value)).toBe(false);
      expect(value.attachments).toEqual([SHOT]);
      expect(value.steps[0]?.attachments).toEqual([NOTE]);
      expect(value.steps[0]?.steps[0]?.attachments).toEqual([SHOT]);
      expect(value.befores[0]?.attachments).toEqual([]);
      expect(value.afters[0]?.steps[0]?.attachments).toEqual([]);
      expect([...removedSources].sort()).toEqual([
        "t-attachment.zip",
        "t-attachment.zip",
        "t-attachment.zip",
        "v-attachment.webm",
        "v-attachment.webm",
      ]);
      expect(value.name).toBe("a test");
      expect(value.status).toBe("failed");
    },
  );

  test("is idempotent and leaves a document without traces unchanged", { tag: ["@unit"] }, () => {
    const doc = { name: "clean", status: "passed", attachments: [SHOT, NOTE], steps: [] };
    const once = stripTracesAndVideos(doc);
    expect(once.value).toEqual(doc);
    expect(once.removedSources).toEqual([]);
    const twice = stripTracesAndVideos(once.value);
    expect(twice.value).toEqual(once.value);
    expect(twice.removedSources).toEqual([]);
  });

  test("references left after the scrub point only at kept files", { tag: ["@unit"] }, () => {
    const doc = { attachments: [SHOT], steps: [{ name: "s", attachments: [TRACE, NOTE] }] };
    const { value } = stripTracesAndVideos(doc);
    expect([...referencedAttachmentSources(value)].sort()).toEqual([
      "e-attachment.md",
      "s-attachment.png",
    ]);
    expect(containsStrippedAttachment(doc)).toBe(true);
  });
});
