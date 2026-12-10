import { expect, test } from "@playwright/test";
import { tarExecutable } from "../../src/support/actionlint/tar-executable.js";

const NO_SYSTEM_ROOT = "SystemRoot is not set, so the Windows tar.exe cannot be located";

test.describe("actionlint tar executable", { tag: ["@unit"] }, () => {
  test("uses bare tar on linux", () => {
    expect(tarExecutable("linux", undefined)).toBe("tar");
  });

  test("uses bare tar on darwin", () => {
    expect(tarExecutable("darwin", undefined)).toBe("tar");
  });

  test("uses the system tar.exe under SystemRoot on win32", () => {
    expect(tarExecutable("win32", "C:\\Windows")).toBe("C:\\Windows\\System32\\tar.exe");
  });

  test("throws on win32 when SystemRoot is unset", () => {
    expect(() => tarExecutable("win32", undefined)).toThrow(NO_SYSTEM_ROOT);
  });

  test("throws on win32 when SystemRoot is empty", () => {
    expect(() => tarExecutable("win32", "")).toThrow(NO_SYSTEM_ROOT);
  });
});
