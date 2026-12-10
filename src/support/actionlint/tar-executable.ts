import path from "node:path";

/**
 * Picks the tar executable used to unpack the actionlint archive.
 *
 * On win32 a bare `tar` can be GNU tar from Git Bash, which reads `D:` as a remote host and fails.
 * The built-in bsdtar at `%SystemRoot%\System32\tar.exe` handles Windows paths, so it is used there.
 * Other platforms keep the bare `tar`.
 */
export function tarExecutable(platform: NodeJS.Platform, systemRoot: string | undefined): string {
  if (platform !== "win32") {
    return "tar";
  }
  if (systemRoot === undefined || systemRoot === "") {
    throw new Error("SystemRoot is not set, so the Windows tar.exe cannot be located");
  }
  return path.win32.join(systemRoot, "System32", "tar.exe");
}
