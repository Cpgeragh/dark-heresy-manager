import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { uiTouchTarget } from "../../src/ui/styles/editableStyles";
import { counterFieldClass } from "../../src/ui/styles/fieldStyles";
import { uiIconSize } from "../../src/ui/styles/iconStyles";
import * as size from "../../src/ui/styles/sizeStyles";
import { uiWidthDrawer, uiWidthPopupEdge } from "../../src/ui/styles/widthStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** A width or height class written out by hand, with any screen size or state before it. */
const typedSize = /(?<![\w-])((?:min-|max-)?(?:w|h|size)-(?:\[[^\]\s]+\]|[a-z0-9./%]+))(?![\w-])/g;

/**
 * Sizes that describe how a box sits in its row rather than how big it is: let a box shrink below
 * its content, fill its place, wrap its content or follow the row. They never need a name.
 */
const structural = new Set([
  "min-w-0",
  "min-h-0",
  "w-full",
  "h-full",
  "max-w-full",
  "w-fit",
  "w-auto",
]);

/**
 * The files that may still type a size, with each class and why. None of these is a size shared
 * with another box: each is drawing, artwork or a hairline.
 */
const allowedToTypeSize: Record<string, { sizes: string[]; reason: string }> = {
  "components/PortraitUpload.tsx": {
    sizes: ["h-64"],
    reason: "the height of the crop box, which only this picture editor draws",
  },
  "components/SplashScreen.tsx": {
    sizes: ["h-20", "w-[51px]", "h-[58px]", "w-64", "h-4", "w-[43px]"],
    reason: "the artwork and loading bars of the loading screen are drawn to measure",
  },
  "components/Stepper.tsx": {
    sizes: ["w-px"],
    reason: "the one pixel line between the plus, the number and the minus",
  },
  "components/Toast/ToastItem.tsx": {
    sizes: ["h-8"],
    reason:
      "the height of the icon row, level with the 32px buttons beside it, in a stretching cell",
  },
  "pages/CharacterSheet/ArmourTab/index.tsx": {
    sizes: ["w-32"],
    reason: "the first column of the armour table, which no other table shares",
  },
  "pages/CharacterSheet/NotesTab.tsx": {
    sizes: ["min-h-[4.3rem]"],
    reason: "room for the first lines of a note, which no other box shares",
  },
  "ui/SegmentedTimeline.tsx": {
    sizes: ["h-2", "h-3.5", "w-0.5", "h-4"],
    reason: "the bar, the marker and the label row of the timeline are drawn to measure",
  },
};

function filesTypingSize() {
  const root = join(__dirname, "../../src");
  const styles = join(root, "ui", "styles");
  const found = new Map<string, Set<string>>();

  for (const file of sourceFiles(root)) {
    if (file.startsWith(styles)) continue;
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        for (const match of line.matchAll(typedSize)) {
          const typed = match[1];
          if (structural.has(typed)) continue;
          const key = relative(root, file).replace(/\\/g, "/");
          found.set(key, (found.get(key) ?? new Set()).add(typed));
        }
      });
  }

  return found;
}

describe("named sizes", () => {
  it("holds each shared fixed size", () => {
    expect(size.uiSquareButtonSize).toBe("h-8 w-8");
    expect(size.uiAvatarSize).toBe("h-12 w-12 lg:h-14 lg:w-14");
    expect(size.uiPopupMaxHeight).toBe("max-h-[85vh]");
    expect(size.uiPopupFixedHeight).toBe("h-[85vh]");
    expect(size.uiValueBoxMinWidth).toBe("min-w-[36px] lg:min-w-[44px]");
    expect(size.uiScreenHeight).toBe("min-h-svh");
    expect(size.uiPlaceholderMinHeight).toBe("min-h-48");
    expect(size.uiTouchHeight).toBe("min-h-11");
  });

  it("builds the tap target from the tap height", () => {
    expect(uiTouchTarget).toBe(`${size.uiTouchHeight} min-w-11`);
  });

  it("gives every pop-up one height, fixed or growing", () => {
    expect(size.uiPopupFixedHeight.replace("h-", "")).toBe(
      size.uiPopupMaxHeight.replace("max-h-", "")
    );
  });

  it("names the width of a pop-up or toast stack on a narrow screen", () => {
    expect(uiWidthPopupEdge).toBe("w-[calc(100%-2rem)]");
    expect(uiWidthDrawer).toContain("w-72");
  });

  it("has one counter scale that stays the same at every screen width", () => {
    expect(size.uiCounterSize.xs).toEqual({
      button: "h-5 w-5",
      display: "min-w-5",
      field: "h-5 w-8",
    });
    expect(size.uiCounterSize.sm).toEqual({
      button: "h-7 w-7",
      display: "min-w-8",
      field: "h-7 w-12",
    });
    expect(size.uiCounterSize.md).toEqual({
      button: "h-9 w-9",
      display: "min-w-8",
      field: "h-9 w-14",
    });
    expect(size.uiCounterSize.stepper).toEqual({ pill: "h-9", button: "w-9", value: "min-w-9" });

    for (const part of Object.values(size.uiCounterSize).flatMap((entry) => Object.values(entry))) {
      expect(part, part).not.toMatch(/(?:sm|md|lg|xl):/);
    }
  });

  it("sizes each counter typing box from the counter scale", () => {
    expect(counterFieldClass("xs")).toContain(size.uiCounterSize.xs.field);
    expect(counterFieldClass("sm")).toContain(size.uiCounterSize.sm.field);
    expect(counterFieldClass("md")).toContain(size.uiCounterSize.md.field);
  });

  it("keeps the sixteen, eighteen, twenty four and ten pixel icon sizes in the icon names", () => {
    expect(uiIconSize.px10).toBe("h-2.5 w-2.5");
    expect(uiIconSize.px16).toBe("h-4 w-4");
    expect(uiIconSize.px18).toBe("h-[18px] w-[18px]");
    expect(uiIconSize.px24).toBe("h-6 w-6");
  });

  it("leaves no width or height typed outside the style files, except the listed pieces", () => {
    const found = filesTypingSize();
    const unexpected: string[] = [];

    for (const [file, typed] of found) {
      const allowed = new Set(allowedToTypeSize[file]?.sizes ?? []);
      const extra = [...typed].filter((value) => !allowed.has(value));
      if (extra.length > 0) unexpected.push(`${file}: ${extra.join(", ")}`);
    }

    expect(unexpected).toEqual([]);
  });

  it("lists only sizes that are still typed", () => {
    const found = filesTypingSize();
    const stale: string[] = [];

    for (const [file, { sizes }] of Object.entries(allowedToTypeSize)) {
      for (const value of sizes) {
        if (!found.get(file)?.has(value)) stale.push(`${file}: ${value}`);
      }
    }

    expect(stale).toEqual([]);
  });

  it("flags a typed size of each kind", () => {
    const flagged = (text: string) => [...text.matchAll(typedSize)].map((match) => match[1]);

    expect(flagged('className="h-8 w-8"')).toEqual(["h-8", "w-8"]);
    expect(flagged('className="lg:h-[85vh] max-h-[40rem] min-w-[36px] min-h-svh"')).toEqual([
      "h-[85vh]",
      "max-h-[40rem]",
      "min-w-[36px]",
      "min-h-svh",
    ]);
    expect(flagged('className="w-[calc(100%-2rem)] max-w-sm size-4"')).toEqual([
      "w-[calc(100%-2rem)]",
      "max-w-sm",
      "size-4",
    ]);
    expect(flagged('className="shrink-0 hover:underline min-w-0 w-full"')).toEqual([
      "min-w-0",
      "w-full",
    ]);
  });
});
