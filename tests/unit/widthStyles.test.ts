import { describe, expect, it } from "vitest";

import {
  uiWidthAdvanceSquare,
  uiWidthChatBubble,
  uiWidthContent,
  uiWidthDrawer,
  uiWidthLarge,
  uiWidthMedium,
  uiWidthPage,
  uiWidthSmall,
  uiWidthSplashTitle,
} from "../../src/ui/styles/widthStyles";

describe("shared widths", () => {
  it("has three pop-up sizes", () => {
    expect(uiWidthSmall).toBe("max-w-sm");
    expect(uiWidthMedium).toBe("max-w-lg");
    expect(uiWidthLarge).toBe("max-w-lg lg:max-w-2xl");
  });

  it("names every width outside the pop-ups", () => {
    expect(uiWidthContent).toBe("max-w-md");
    expect(uiWidthPage).toBe("max-w-7xl");
    expect(uiWidthDrawer).toBe("w-72 max-w-[85vw]");
    expect(uiWidthChatBubble).toBe("max-w-[75%]");
    expect(uiWidthSplashTitle).toBe("max-w-[calc(100vw-2rem)]");
    expect(uiWidthAdvanceSquare).toBe("w-full max-w-7 sm:max-w-6 lg:max-w-8");
  });
});
