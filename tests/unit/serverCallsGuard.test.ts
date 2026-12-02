import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("server calls", () => {
  it("are made only through serverCall, so every real call counts as a wake-up", () => {
    // serverAccountDiagnostics.ts loads Firebase on demand at startup, so it keeps its own call.
    const allowed = ["serverCalls.ts", "serverAccountDiagnostics.ts"];
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (allowed.some((name) => file.endsWith(join("services", name)))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (line.includes("httpsCallable")) offenders.push(`${file}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("keeps the wake-up window in serverCalls.ts", () => {
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("services", "serverCalls.ts"))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (/WAKE_WINDOW_MS\s*=/.test(line)) offenders.push(`${file}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });
});
