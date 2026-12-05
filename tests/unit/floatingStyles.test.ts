import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { colourPageBackground } from "../../src/ui/styles/colourTokens";
import {
  uiFloatingActionPosition,
  uiFloatingActionRoom,
  uiFloatingActionTrim,
  uiFloatingEdge,
} from "../../src/ui/styles/floatingStyles";
import { uiLayerLocal } from "../../src/ui/styles/layerStyles";

const root = join(__dirname, "../../src");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("floating buttons", () => {
  it("floats the phone action a sixth of the way up, in from the shared edge", () => {
    expect(uiFloatingEdge).toBe("right-2");
    expect(uiFloatingActionPosition).toBe(
      `fixed bottom-[calc(100svh/6)] ${uiFloatingEdge} ${uiLayerLocal} ${colourPageBackground}`
    );
    expect(uiFloatingActionTrim).toBe("!py-1.5");
    expect(uiFloatingActionRoom).toBe("pb-[calc(100svh/6_+_1rem)]");
  });

  it("types the floating height only in the shared floating styles", () => {
    const offenders = sourceFiles(root).filter(
      (file) =>
        !file.endsWith(join("ui", "styles", "floatingStyles.ts")) &&
        readFileSync(file, "utf8").includes("100svh/6")
    );
    expect(offenders).toEqual([]);
  });

  it("places Scroll to top in from the same edge", () => {
    const sheet = readFileSync(join(root, "pages", "CharacterSheet.tsx"), "utf8");
    expect(sheet).toContain("fixed bottom-6 ${uiFloatingEdge}");
  });
});
