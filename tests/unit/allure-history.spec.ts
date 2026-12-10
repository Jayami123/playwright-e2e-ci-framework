import { expect, test } from "@playwright/test";
import {
  DEFAULT_PAGES_URL,
  publishedHistoryUrl,
  validateHistoryJsonl,
} from "../../src/core/allure-history.js";

test.describe("allure history download", () => {
  test(
    "builds the published history URL from a Pages base, with or without a slash",
    { tag: ["@unit"] },
    () => {
      expect(publishedHistoryUrl(DEFAULT_PAGES_URL)).toBe(
        "https://jayami123.github.io/playwright-e2e-ci-framework/allure/history/history.jsonl",
      );
      expect(publishedHistoryUrl("https://example.test/site")).toBe(
        "https://example.test/site/allure/history/history.jsonl",
      );
    },
  );

  test("accepts JSON Lines objects and ignores blank lines", { tag: ["@unit"] }, () => {
    expect(validateHistoryJsonl('{"a":1}\n\n{"b":2}\r\n')).toEqual({ ok: true, lines: 2 });
    expect(validateHistoryJsonl("")).toEqual({ ok: true, lines: 0 });
  });

  test("rejects the whole file when one line does not parse", { tag: ["@unit"] }, () => {
    const result = validateHistoryJsonl('{"a":1}\n{"b":\n{"c":3}\n');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.badLines).toEqual([2]);
  });

  test("rejects lines that are valid JSON but not objects", { tag: ["@unit"] }, () => {
    for (const bad of ["[1,2]", "42", "null", '"text"']) {
      const result = validateHistoryJsonl(`{"ok":true}\n${bad}\n`);
      expect(result.ok, bad).toBe(false);
      if (!result.ok) expect(result.badLines).toEqual([2]);
    }
  });

  test("an HTML error page is not history", { tag: ["@unit"] }, () => {
    expect(validateHistoryJsonl("<!DOCTYPE html>\n<html>").ok).toBe(false);
  });
});
