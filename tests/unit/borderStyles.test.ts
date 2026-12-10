import { describe, expect, it } from "vitest";

import {
  uiAccentBar,
  uiAccentBarWidth,
  uiBorderLine,
  uiBorderNone,
  uiBorderThick,
  uiBorderRight,
} from "../../src/ui/styles/borderStyles";
import { colourAccentBar } from "../../src/ui/styles/colourTokens";
import { uiSectionHeader, uiSectionHeaderContentInset } from "../../src/ui/styles/editableStyles";

describe("named borders", () => {
  it("holds each shared line", () => {
    expect(uiBorderLine).toBe("border");
    expect(uiBorderNone).toBe("border-0");
    expect(uiBorderThick).toBe("border-2");
    expect(uiBorderRight).toBe("border-r");
  });

  it("builds the accent bar from its width and the accent colour", () => {
    expect(uiAccentBarWidth).toBe("border-l-2");
    expect(uiAccentBar).toBe(`${uiAccentBarWidth} ${colourAccentBar}`);
  });

  it("indents content under a section heading by the heading's bar and its left padding", () => {
    const heading = uiSectionHeader.split(" ");
    const inset = uiSectionHeaderContentInset.split(" ");

    expect(heading).toContain(uiAccentBarWidth);
    expect(heading).toContain("pl-2");
    expect(inset).toContain(uiAccentBarWidth);
    expect(inset).toContain("pl-2");
  });

  it("draws the inset bar invisibly so it takes the room and not the colour", () => {
    expect(uiSectionHeaderContentInset.split(" ")).toContain("border-transparent");
    expect(uiSectionHeaderContentInset).not.toContain(colourAccentBar);
  });
});
