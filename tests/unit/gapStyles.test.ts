import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { chipClassName } from "../../src/ui/styles/chipStyles";
import {
  uiButtonRow,
  uiChipRow,
  uiStackField,
  uiStackList,
  uiTwoColumnFieldGrid,
  uiUnderLabel,
} from "../../src/ui/styles/editableStyles";
import * as gap from "../../src/ui/styles/gapStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** A gap or stack spacing written out by hand, with any screen width or state before it. */
const typedGap =
  /(?<![\w-])((?:[a-z]+:)*(?:gap|gap-x|gap-y|space-x|space-y)-(?:\d[\d.]*|px(?![\w-])|\[[^\]\s]+\]))(?![\w-])/g;

/**
 * The gaps that may still be typed, by file, with the reason for each. Each is drawn to measure
 * or starts at a screen width that no shared grid does.
 */
const allowedToTypeGap: Record<string, { classes: string[]; reason: string }> = {
  "components/SplashScreen.tsx": {
    classes: ["gap-5", "gap-3", "gap-1"],
    reason: "the loading screen is drawn to measure around its artwork",
  },
  "ui/layout/IndependentCardGrid.tsx": {
    classes: ["lg:gap-2", "sm:gap-2"],
    reason: "the two columns start at a screen width, which no shared grid does",
  },
};

function filesTypingGap() {
  const root = join(__dirname, "../../src");
  const styles = join(root, "ui", "styles");
  const found = new Map<string, Set<string>>();

  for (const file of sourceFiles(root)) {
    if (file.startsWith(styles)) continue;
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        for (const match of line.matchAll(typedGap)) {
          const key = relative(root, file).replace(/\\/g, "/");
          found.set(key, (found.get(key) ?? new Set()).add(match[1]));
        }
      });
  }

  return found;
}

describe("named gaps", () => {
  it("holds each shared gap", () => {
    expect(gap.uiGapPair).toBe("gap-1.5");
    expect(gap.uiGapBeside).toBe("gap-3");
  });

  it("keeps the pair gap the same as the gap between chips", () => {
    expect(uiChipRow).toContain(gap.uiGapPair);
  });

  it("keeps the label gap as the smallest stack and the stacks in steps", () => {
    expect(uiUnderLabel).toBe("mt-0.5");
    expect(uiStackField).toBe("space-y-1");
    expect(uiStackList).toBe("space-y-2");
    expect(uiButtonRow).toBe("flex flex-wrap gap-2");
  });

  it("gives the icon beside the word in every chip the pair gap", () => {
    expect(chipClassName({ size: "control" })).toContain(gap.uiGapPair);
  });

  it("uses a 12px row gap in the form grid to balance the space around labels", () => {
    expect(uiTwoColumnFieldGrid.split(" ")).toContain("gap-y-3");
  });

  it("leaves no gap typed outside the style files, except the listed classes", () => {
    const unexpected: string[] = [];

    for (const [file, typed] of filesTypingGap()) {
      const allowed = new Set(allowedToTypeGap[file]?.classes ?? []);
      const extra = [...typed].filter((value) => !allowed.has(value));
      if (extra.length > 0) unexpected.push(`${file}: ${extra.join(", ")}`);
    }

    expect(unexpected).toEqual([]);
  });

  it("lists only classes that are still typed", () => {
    const found = filesTypingGap();
    const stale: string[] = [];

    for (const [file, { classes }] of Object.entries(allowedToTypeGap)) {
      for (const value of classes) {
        if (!found.get(file)?.has(value)) stale.push(`${file}: ${value}`);
      }
    }

    expect(stale).toEqual([]);
  });

  it("flags a typed gap of each kind", () => {
    const flagged = (text: string) => [...text.matchAll(typedGap)].map((match) => match[1]);

    expect(
      flagged('className="gap-1 gap-1.5 lg:gap-2 gap-x-3 gap-y-1 space-y-2 space-x-1 gap-[3px]"')
    ).toEqual([
      "gap-1",
      "gap-1.5",
      "lg:gap-2",
      "gap-x-3",
      "gap-y-1",
      "space-y-2",
      "space-x-1",
      "gap-[3px]",
    ]);
    expect(flagged('className="gap-section-gap space-y-section-gap uiGapPair"')).toEqual([]);
  });
});
