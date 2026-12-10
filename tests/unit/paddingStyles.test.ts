import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { uiButtonSizes } from "../../src/ui/styles/buttonStyles";
import { chipClassName } from "../../src/ui/styles/chipStyles";
import {
  editableInputLargeClass,
  uiBulletList,
  uiCardBodyPadding,
  uiCardHeaderPadding,
  uiDividerBottom,
  uiDividerSection,
  uiDividerSectionEnd,
  uiDividerTop,
  uiMainPadding,
  uiManageList,
  uiPanelEdgePadding,
  uiStackField,
} from "../../src/ui/styles/editableStyles";
import { uiFieldLabelGap } from "../../src/ui/styles/marginStyles";
import * as padding from "../../src/ui/styles/paddingStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** A padding class written out by hand, with any screen width or state before it. */
const typedPadding =
  /(?<![\w-])((?:[a-z]+:)*p[xytrblse]?-(?:\d[\d.]*|px(?![\w-])|\[[^\]\s]+\]))(?![\w-])/g;

/**
 * The paddings that may still be typed, by file, with the reason for each. None of these is a size
 * shared with another box: each is geometry tied to its own piece, a nudge, or a browser reset.
 */
const allowedToTypePadding: Record<string, { classes: string[]; reason: string }> = {
  "components/CharacteristicField.tsx": {
    classes: ["pt-1"],
    reason: "lines a label up with the box beside it",
  },
  "components/ErrorBoundary.tsx": {
    classes: ["p-4", "pt-14"],
    reason: "the full-screen cover clears the top bar",
  },
  "components/Stepper.tsx": {
    classes: ["pt-0.5", "px-1.5"],
    reason: "centres the symbol and gives a long number room inside the pill",
  },
  "components/Toast/ToastContainer.tsx": {
    classes: ["p-0"],
    reason: "cancels the browser's own padding on a popover",
  },
  "pages/CharacterSheet/ExperienceTab.tsx": {
    classes: ["last:pb-0"],
    reason: "takes the room under the line away from the last ledger entry, which has no line",
  },
  "ui/buttons/ExpandButton.tsx": {
    classes: ["p-1"],
    reason: "enlarges the tap area without moving the layout",
  },
  "ui/chips/StatChip.tsx": {
    classes: ["px-[clamp(2px,1vw,6px)]", "py-0.5", "lg:px-1.5"],
    reason: "the side room of the fit layout shrinks with the screen so six stats fit",
  },
  "ui/modals/ModalShell.tsx": {
    classes: ["p-0"],
    reason: "cancels the browser's own padding on a dialog",
  },
};

function filesTypingPadding() {
  const root = join(__dirname, "../../src");
  const styles = join(root, "ui", "styles");
  const found = new Map<string, Set<string>>();

  for (const file of sourceFiles(root)) {
    if (file.startsWith(styles)) continue;
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        for (const match of line.matchAll(typedPadding)) {
          const key = relative(root, file).replace(/\\/g, "/");
          found.set(key, (found.get(key) ?? new Set()).add(match[1]));
        }
      });
  }

  return found;
}

describe("named paddings", () => {
  it("holds each shared padding", () => {
    expect(padding.uiPanelBodyPadding).toBe("p-4 lg:p-5");
    expect(padding.uiMessageBlock).toBe("py-10");
    expect(padding.uiLineIndent).toBe("pl-3");
    expect(padding.uiCompactCellPadding).toBe("py-1 lg:py-1.5 px-0.5 lg:px-1");
    expect(padding.uiSummaryCellPadding).toBe("p-2 sm:p-3 lg:p-4");
    expect(padding.uiRowBelowFields).toBe("pt-1");
    expect(padding.uiChatColumnPadding).toBe("px-4");
    expect(padding.uiFieldPaddingLarge).toBe("px-3 lg:px-4 py-2 lg:py-2.5");
    expect(padding.uiPageGutter).toBe("px-4 lg:px-6");
    expect(padding.uiChipControlPadding).toBe("px-2.5 py-1 lg:px-3 lg:py-1.5");
    expect(padding.uiInsetY).toBe("py-2");
    expect(padding.uiTitleBarTopPadding).toBe("pt-3.5");
    expect(padding.uiTitleBarBottomPadding).toBe("pb-3.5");
    expect(padding.uiPopupHeaderLineGap).toBe("pb-[18px]");
    expect(padding.uiPanelBodyPaddingTop).toBe("pt-4 lg:pt-5");
    expect(padding.uiCompactPopupTopPadding).toBe("pt-1.5 lg:pt-2.5");
    expect(padding.uiCompactPopupFooterPadding).toBe("py-6 lg:py-7");
    expect(padding.uiTabButtonInsetY).toBe("py-2 sm:py-3");
    expect(padding.uiTabButtonPadding).toBe(`px-3 lg:px-4 ${padding.uiTabButtonInsetY}`);
    expect(padding.uiTabButtonPaddingCompact).toBe(`px-1 ${padding.uiTabButtonInsetY}`);
    expect(padding.uiTinyBoxPadding).toBe("px-2 py-0.5");
    expect(padding.uiCompactPopupBottomInset).toBe("pb-2.5");
    expect(padding.uiChatScrollbarGutter).toBe("[scrollbar-gutter:stable_both-edges]");
  });

  it("keeps the room under a pop-up form at the same size as the gap under a form label", () => {
    expect(padding.uiCompactPopupBottomInset.replace("pb-", "")).toBe(
      uiFieldLabelGap.replace("mb-", "")
    );
  });

  it("shares the tiny box padding with the extra small button", () => {
    expect(uiButtonSizes.xs).toContain(padding.uiTinyBoxPadding);
  });

  it("gives the line under a section the same gap above it as the line above a section has below", () => {
    expect(uiDividerSectionEnd).toBe(`${uiDividerBottom} pb-2`);
    expect(uiDividerSection).toBe(`${uiDividerTop} pt-2`);
  });

  it("keeps the card body padding as the sides and bottom of the card header padding", () => {
    expect(uiCardHeaderPadding).toBe("p-3 lg:p-4");
    expect(uiCardBodyPadding).toBe("px-3 pb-3 lg:px-4 lg:pb-4");
  });

  it("builds the page and the window edge from the shared gutter and bar paddings", () => {
    expect(uiMainPadding).toContain(`${padding.uiPageGutter} pb-6 pt-page-gap`);
    expect(uiManageList).toContain(padding.uiPageGutter);
    expect(uiPanelEdgePadding).toBe("px-4 py-3 lg:px-5 lg:py-4");
  });

  it("builds the bulleted list from the field stack and an indent", () => {
    expect(uiBulletList).toBe(`list-disc ${uiStackField} pl-5`);
  });

  it("shares the large text box padding and the chip control padding with their look-alikes", () => {
    expect(editableInputLargeClass(true)).toContain(padding.uiFieldPaddingLarge);
    expect(chipClassName({ size: "control" })).toContain(padding.uiChipControlPadding);
    expect(uiButtonSizes.md).toContain("px-4 py-2");
  });

  it("leaves no padding typed outside the style files, except the listed classes", () => {
    const unexpected: string[] = [];

    for (const [file, typed] of filesTypingPadding()) {
      const allowed = new Set(allowedToTypePadding[file]?.classes ?? []);
      const extra = [...typed].filter((value) => !allowed.has(value));
      if (extra.length > 0) unexpected.push(`${file}: ${extra.join(", ")}`);
    }

    expect(unexpected).toEqual([]);
  });

  it("lists only classes that are still typed", () => {
    const found = filesTypingPadding();
    const stale: string[] = [];

    for (const [file, { classes }] of Object.entries(allowedToTypePadding)) {
      for (const value of classes) {
        if (!found.get(file)?.has(value)) stale.push(`${file}: ${value}`);
      }
    }

    expect(stale).toEqual([]);
  });

  it("flags a typed padding of each kind", () => {
    const flagged = (text: string) => [...text.matchAll(typedPadding)].map((match) => match[1]);

    expect(flagged('className="p-4 px-2 py-1.5 pt-1 pl-3 pb-0 lg:p-5 p-[3px] last:pb-0"')).toEqual([
      "p-4",
      "px-2",
      "py-1.5",
      "pt-1",
      "pl-3",
      "pb-0",
      "lg:p-5",
      "p-[3px]",
      "last:pb-0",
    ]);
    expect(
      flagged('className="pointer-events-none place-items-center max-w-[40rem] -mt-1"')
    ).toEqual([]);
  });
});
