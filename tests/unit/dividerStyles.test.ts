import { describe, expect, it } from "vitest";

import { colourDivider } from "../../src/ui/styles/colourTokens";
import {
  uiDesktopColumnDivider,
  uiDesktopColumnsPageHeight,
  uiDividerBottom,
  uiDividerLeft,
  uiDividerSection,
  uiDividerTop,
  uiPanelEdgePadding,
} from "../../src/ui/styles/editableStyles";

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
