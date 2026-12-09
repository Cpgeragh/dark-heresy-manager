import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  uiAfterHeadingGap,
  uiAfterHeadingPadding,
  uiBelowTabsGap,
  uiDividedRowList,
  uiMainPadding,
  uiManageList,
  uiPlaqueRow,
  uiRoundedDividedEntry,
  uiScrollingList,
  uiStackPageShell,
  uiTouchTarget,
  uiRowMinHeight,
} from "../../src/ui/styles/editableStyles";
import { colourFillHeader, colourFillModalRow, colourFillRow } from "../../src/ui/styles/colourTokens";
import { uiPanelBodyPaddingTop, uiTitleBarTopPadding } from "../../src/ui/styles/paddingStyles";
import { uiCorner } from "../../src/ui/styles/shapeStyles";

const tailwindConfig = createRequire(import.meta.url)("../../tailwind.config.cjs");
const sourceRoot = join(__dirname, "../../src");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("shared spacing sizes", () => {
  it("names the two page spacing sizes once, in the Tailwind theme", () => {
    expect(tailwindConfig.theme.extend.spacing["section-gap"]).toBe("36px");
    expect(tailwindConfig.theme.extend.spacing["page-gap"]).toBe("40px");
  });

  it("builds every spacing piece from those sizes", () => {
    expect(uiAfterHeadingGap).toBe("!mt-section-gap");
    expect(uiAfterHeadingPadding).toBe("!pt-section-gap");
    expect(uiStackPageShell).toBe("space-y-section-gap");
    expect(uiBelowTabsGap).toBe("mt-page-gap");
    expect(uiMainPadding.split(" ")).toContain("pt-page-gap");
    expect(uiMainPadding.split(" ")).toContain(
      `has-[[data-title-toolbar]:not([hidden]_*)]:${uiTitleBarTopPadding}`
    );
    expect(uiManageList.split(" ")).toEqual(
      expect.arrayContaining(uiPanelBodyPaddingTop.split(" "))
    );
  });

  it("sets the room under the plaques on the Party page", () => {
    expect(uiPlaqueRow.split(" ")).toEqual(expect.arrayContaining(["mb-[22px]", "lg:mb-[9px]"]));
  });

  it("names the row height, the touch size and the scrolling list height", () => {
    expect(uiRowMinHeight).toBe("min-h-12");
    expect(uiTouchTarget).toBe("min-h-11 min-w-11");
    expect(uiScrollingList).toBe("max-h-64 overflow-y-auto pr-1");
    expect(uiDividedRowList).toBe("flex flex-col gap-1.5 lg:gap-2");
  });

  it("keeps the two sizes out of every screen and component", () => {
    const offenders = sourceFiles(sourceRoot).filter(
      (file) =>
        !file.includes(join("ui", "styles")) &&
        /(?:section|page)-gap/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });
});

describe("shared row shape", () => {
  it("draws a rounded row with the shared fill for its surface", () => {
    expect(uiRoundedDividedEntry).toBe(
      `relative shrink-0 ${uiCorner} ${colourFillRow} ${colourFillModalRow} px-3 py-2`
    );
    expect(uiCorner).toBe("rounded-lg");
    expect(colourFillRow).toBe(colourFillHeader);
  });

  it("types no corner size by hand anywhere in the source", () => {
    const offenders = sourceFiles(sourceRoot).filter((file) =>
      /rounded(?:-[trbl]{1,2})?-\[/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });
});
