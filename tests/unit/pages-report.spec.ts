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

  test(
    "removes a loader and an init whose closing tags carry whitespace or case changes",
    { tag: ["@unit"] },
    () => {
      const loader = `<script async src="https://www.googletagmanager.com/gtag/js?id=G-1" ></script >`;
      const upper = `<SCRIPT src="https://www.googletagmanager.com/gtag/js?id=G-2"></SCRIPT>`;
      const init =
        "<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}</script >";
      const initUpper = "<SCRIPT>window.dataLayer=[];function gtag(){}</SCRIPT\t>";
      const html = `<head>${loader}${upper}${init}${initUpper}<script>window.keep=1;</script></head>`;
      const result = stripGtagScripts(html);
      expect(result.loadersRemoved).toBe(2);
      expect(result.initsRemoved).toBe(2);
      expect(result.html).toBe("<head><script>window.keep=1;</script></head>");
      expect(analyticsHits(result.html)).toEqual([]);
    },
  );

  test(
    "removes a loader and init whose closing tag has an attribute-like suffix",
    { tag: ["@unit"] },
    () => {
      const html =
        '<script src="https://www.googletagmanager.com/gtag/js?id=G-3"></script foo="bar">' +
        "<script>window.dataLayer=[];function gtag(){}</script data-x>" +
        "<script>window.keep=2;</script>";
      const result = stripGtagScripts(html);
      expect(result.loadersRemoved).toBe(1);
      expect(result.initsRemoved).toBe(1);
      expect(result.html).toBe("<script>window.keep=2;</script>");
    },
  );

  test(
    "removes a loader that a removal rebuilds from a split tag (fixpoint)",
    { tag: ["@unit"] },
    () => {
      const html =
        '<scr<script src="https://www.googletagmanager.com/gtag/js?id=X"></script>ipt src="https://www.googletagmanager.com/gtag/js?id=Y"></script>' +
        "<script>window.keep=3;</script>";
      const result = stripGtagScripts(html);
      expect(result.loadersRemoved).toBe(2);
      expect(result.html).toBe("<script>window.keep=3;</script>");
      expect(analyticsHits(result.html)).toEqual([]);
    },
  );

  test(
    "removes an init that a removal rebuilds from a split tag (fixpoint)",
    { tag: ["@unit"] },
    () => {
      const html =
        "<scr<script>window.dataLayer=[];function gtag(){}</script>ipt>window.dataLayer=[];function gtag(){}</script>" +
        "<script>window.keep=4;</script>";
      const result = stripGtagScripts(html);
      expect(result.initsRemoved).toBe(2);
      expect(result.html).toBe("<script>window.keep=4;</script>");
    },
  );

  test(
    "leaves non-gtag scripts byte for byte, including ones with script-like text",
    { tag: ["@unit"] },
    () => {
      const kept =
        '<script type="application/json">{"a":"<\\/script >"}</script >\n' +
        '<script src="app.js?x=1" defer></SCRIPT >\n' +
        '<script src="https://example.com/analytics.js"></script>';
      const result = stripGtagScripts(`<head>${kept}</head>`);
      expect(result.loadersRemoved).toBe(0);
      expect(result.initsRemoved).toBe(0);
      expect(result.html).toBe(`<head>${kept}</head>`);
    },
  );

  test(
    "removes an unterminated gtag loader to the end and keeps an unterminated app script",
    { tag: ["@unit"] },
    () => {
      const loader =
        '<body><p>x</p><script src="https://www.googletagmanager.com/gtag/js?id=U">var a = 1;';
      const removed = stripGtagScripts(loader);
      expect(removed.loadersRemoved).toBe(1);
      expect(removed.html).toBe("<body><p>x</p>");

      const kept = "<body><script>window.keep = 5;";
      const unchanged = stripGtagScripts(kept);
      expect(unchanged.loadersRemoved + unchanged.initsRemoved).toBe(0);
      expect(unchanged.html).toBe(kept);
    },
  );

  test("does not treat <scriptx> or <scripts> as a script element", { tag: ["@unit"] }, () => {
    const html =
      '<scriptx src="https://www.googletagmanager.com/gtag/js?id=Q"></scriptx>' +
      "<scripts>window.dataLayer=[];function gtag(){}</scripts>";
    const result = stripGtagScripts(html);
    expect(result.loadersRemoved).toBe(0);
    expect(result.initsRemoved).toBe(0);
    expect(result.html).toBe(html);
  });

  test(
    "finds an uppercase SRC attribute, single-quoted and unquoted src values",
    { tag: ["@unit"] },
    () => {
      const html =
        '<SCRIPT SRC="https://www.googletagmanager.com/gtag/js?id=U1"></SCRIPT>' +
        "<script src='https://www.googletagmanager.com/gtag/js?id=S'></script>" +
        "<script src=https://www.googletagmanager.com/gtag/js?id=T></script>" +
        "<script>window.keep=6;</script>";
      const result = stripGtagScripts(html);
      expect(result.loadersRemoved).toBe(3);
      expect(result.html).toBe("<script>window.keep=6;</script>");
    },
  );

  test("a > inside a quoted attribute does not end the open tag", { tag: ["@unit"] }, () => {
    const html =
      '<script data-x="a>b" src="https://www.googletagmanager.com/gtag/js?id=Z"></script>' +
      "<script>window.keep=7;</script>";
    const result = stripGtagScripts(html);
    expect(result.loadersRemoved).toBe(1);
    expect(result.html).toBe("<script>window.keep=7;</script>");
  });

  test("keeps offsets right when lowercasing would change the length", { tag: ["@unit"] }, () => {
    // "İ" lowercases to two code units; the scanner must still slice the original correctly.
    const html =
      '<p>İİ</p><script src="https://www.googletagmanager.com/gtag/js?id=U"></script><p>İ</p>';
    const result = stripGtagScripts(html);
    expect(result.loadersRemoved).toBe(1);
    expect(result.html).toBe("<p>İİ</p><p>İ</p>");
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
