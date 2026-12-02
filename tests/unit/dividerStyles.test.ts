import { describe, expect, it } from "vitest";

import { colourDivider } from "../../src/ui/styles/colourTokens";
import {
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

  it("pads every window edge bar the same", () => {
    expect(uiPanelEdgePadding).toBe("px-4 py-3 lg:px-5 lg:py-4");
  });
});
