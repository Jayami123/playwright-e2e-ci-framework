import { expect, test } from "@playwright/test";
import {
  analyticsHits,
  forbiddenSitePathReason,
  stripGtagScripts,
} from "../../src/core/pages-report.js";

const LOADER =
  '    <script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST123"></script>\n';
const INIT = `    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-TEST123', {
          "report": "awesome"
        });
    </script>
`;
const APP = '    <script   src="app-6b18034d27687d2999a4.js"></script>\n';
const ALLURE_STATE = `    <script>
      window.allure = window.allure || {};
    </script>
`;

test.describe("gtag stripping", () => {
  test(
    "removes the loader and the inline init, keeps every other script",
    { tag: ["@unit"] },
    () => {
      const html = `<html><head>\n${ALLURE_STATE}${APP}${LOADER}${INIT}</head><body></body></html>`;
      const result = stripGtagScripts(html);
      expect(result.loadersRemoved).toBe(1);
      expect(result.initsRemoved).toBe(1);
      // Whitespace around the removed elements is not significant; the scripts that remain are.
      expect(result.html.replace(/\s+/gu, " ")).toBe(
        `<html><head> ${ALLURE_STATE}${APP}</head><body></body></html>`.replace(/\s+/gu, " "),
      );
      expect(analyticsHits(result.html)).toEqual([]);
    },
  );

  test(
    "removes a minified inline init and a loader with extra attributes",
    { tag: ["@unit"] },
    () => {
      const html =
        '<head><script async crossorigin="anonymous" src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>' +
        "<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}gtag('config','G-1')</script>" +
        "<script>window.keep=1;</script></head>";
      const result = stripGtagScripts(html);
      expect(result.loadersRemoved).toBe(1);
      expect(result.initsRemoved).toBe(1);
      expect(result.html).toBe("<head><script>window.keep=1;</script></head>");
    },
  );

  test("does not remove a script that only mentions dataLayer or gtag", { tag: ["@unit"] }, () => {
    const html =
      "<script>console.log('dataLayer is not used here')</script>" +
      "<script>var x = 'function gtag()';</script>";
    const result = stripGtagScripts(html);
    expect(result.loadersRemoved).toBe(0);
    expect(result.initsRemoved).toBe(0);
    expect(result.html).toBe(html);
  });

  test("never spans two script elements when matching the init", { tag: ["@unit"] }, () => {
    const html =
      "<script>var a = 1;</script><script>window.dataLayer = []; function gtag(){}</script><script>var b = 2;</script>";
    const result = stripGtagScripts(html);
    expect(result.initsRemoved).toBe(1);
    expect(result.html).toBe("<script>var a = 1;</script><script>var b = 2;</script>");
  });

  test("is idempotent", { tag: ["@unit"] }, () => {
    const html = `<head>${LOADER}${INIT}${APP}</head>`;
    const once = stripGtagScripts(html);
    const twice = stripGtagScripts(once.html);
    expect(twice.html).toBe(once.html);
    expect(twice.loadersRemoved + twice.initsRemoved).toBe(0);
  });
});

test.describe("site verification", () => {
  test(
    "finds analytics text case-insensitively and names only the needles",
    { tag: ["@unit"] },
    () => {
      expect(analyticsHits("<a href='https://GoogleTagManager.com/x'>")).toEqual([
        "googletagmanager",
      ]);
      expect(analyticsHits("gtag('config')")).toEqual(["gtag("]);
      expect(analyticsHits("nothing to see")).toEqual([]);
    },
  );

  test("flags traces, videos and zip files anywhere in the site", { tag: ["@unit"] }, () => {
    expect(forbiddenSitePathReason("data/abc.zip")).toBe("zip or video file");
    expect(forbiddenSitePathReason("allure/attachments/x.webm")).toBe("zip or video file");
    expect(forbiddenSitePathReason("allure/a/b.MP4")).toBe("zip or video file");
    expect(forbiddenSitePathReason("trace/index.html")).toBe("trace directory");
    expect(forbiddenSitePathReason("allure/trace/x")).toBe("trace directory");
    expect(forbiddenSitePathReason("allure/x/run.trace")).toBe("trace file");
    expect(forbiddenSitePathReason("index.html")).toBeUndefined();
    expect(forbiddenSitePathReason("allure/history/history.jsonl")).toBeUndefined();
    expect(forbiddenSitePathReason("allure/attachment-png.png")).toBeUndefined();
  });
});
