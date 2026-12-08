import { describe, expect, it } from "vitest";

import {
  colourBorderMuted,
  colourBorderSurface,
  colourDivideList,
  colourDivider,
  colourHeadingRule,
  colourMetadataLabelText,
  colourPopoverSurface,
} from "../../src/ui/styles/colourTokens";
import {
  uiCellLabel,
  uiCellValueSm,
  uiDesktopColumnDivider,
  uiDesktopColumnsPageHeight,
  uiDividedList,
  uiDividerBottom,
  uiDividerLeft,
  uiDividerSection,
  uiDividerTop,
  uiDividerTopSkipFirst,
  uiHeadingRule,
  uiLinedCell,
  uiLinedRow,
  uiPanelEdgePadding,
  uiRuledHeadingRow,
  uiSectionBreak,
} from "../../src/ui/styles/editableStyles";

describe("the dividing line colours", () => {
  it("draws every grey dividing line in slate-600", () => {
    expect(colourDivider).toBe("border-slate-600");
    expect(colourDivideList).toBe("divide-slate-600");
  });

  it("keeps the brighter section line in slate-500", () => {
    expect(colourBorderSurface).toBe("border-slate-500");
  });

  it("keeps popover and disabled control borders in slate-700", () => {
    expect(colourBorderMuted).toBe("border-slate-700");
    expect(colourPopoverSurface).toContain(colourBorderMuted);
  });

  it("draws the line that runs on from a heading in dark red", () => {
    expect(colourHeadingRule).toBe("border-red-900");
  });
});

describe("the thin line layouts", () => {
  it("parts the cells of one box with a line on their left, none before the first", () => {
    expect(uiLinedCell).toBe(`${uiDividerLeft} first:border-l-0`);
  });

  it("parts stacked rows with a line above, none above the first", () => {
    expect(uiLinedRow).toBe(`${uiDividerTopSkipFirst} py-2 first:pt-0`);
    expect(uiDividerTopSkipFirst).toBe(`${uiDividerTop} first:border-t-0`);
  });

  it("parts a card section with the brighter line and room under it", () => {
    expect(uiSectionBreak).toBe(`border-t ${colourBorderSurface} pt-3`);
  });

  it("separates the entries of a divided list with the list line colour", () => {
    expect(uiDividedList).toBe(`divide-y ${colourDivideList}`);
  });

  it("runs a dark red line on from a heading, filling the row", () => {
    expect(uiRuledHeadingRow).toBe("flex items-center gap-3");
    expect(uiHeadingRule).toBe(`flex-1 border-t ${colourHeadingRule}`);
  });
});

describe("the Characteristics cell text", () => {
  it("shows the heading in the label blue, larger than the value under it", () => {
    expect(uiCellLabel).toContain(colourMetadataLabelText);
    expect(uiCellLabel).toContain("text-base lg:text-lg");
    expect(uiCellValueSm).toContain("text-sm lg:text-base");
  });
});

describe("shared divider tokens", () => {
  it("draws each edge in the shared divider colour", () => {
    expect(uiDividerTop).toBe(`border-t ${colourDivider}`);
    expect(uiDividerBottom).toBe(`border-b ${colourDivider}`);
    expect(uiDividerLeft).toBe(`border-l ${colourDivider}`);
  });

  it("leaves the standard gap under a section line", () => {
    expect(uiDividerSection).toBe(`${uiDividerTop} pt-2`);
  });

  it("draws the line between side by side columns only on a wide screen", () => {
    expect(uiDesktopColumnDivider).toBe(`lg:self-stretch lg:border-l lg:pl-6 ${colourDivider}`);
  });

  it("keeps those columns tall enough for the line to run down a short page", () => {
    expect(uiDesktopColumnsPageHeight).toBe("min-h-[calc(100vh-12rem)]");
  });

  it("pads every window edge bar the same", () => {
    expect(uiPanelEdgePadding).toBe("px-4 py-3 lg:px-5 lg:py-4");
  });
});
