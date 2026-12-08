import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { uiAfterHeadingGap, uiUnderLabel } from "../../src/ui/styles/editableStyles";
import * as margin from "../../src/ui/styles/marginStyles";
import { uiInsetY } from "../../src/ui/styles/paddingStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** A margin class written out by hand, including centring and negative margins. */
const typedMargin = /(?<![\w-])-?m[xytrblse]?-(?:\d|px(?![\w-])|auto(?![\w-])|\[)/;

/**
 * The files that may still type a margin, and why. None of these is a size: each centres a box,
 * cancels a browser default or nudges a tap area or a checkbox into line.
 */
const allowedToTypeMargin: Record<string, string> = {
  "App.tsx": "centres the page content",
  "components/AppHeaderShell.tsx": "centres the top bar content",
  "components/ErrorBoundary.tsx": "centres the error card in the screen",
  "components/Toast/ToastContainer.tsx": "cancels the browser's own margin on its popover",
  "pages/CharacterSheet/BackgroundTab/index.tsx": "optical nudge of an icon beside a field",
  "pages/CharacterSheet/WeaponTrainingTab.tsx": "centres the chip row",
  "ui/PendingOverlay.tsx": "cancels the margin the stack would add to a cover",
  "ui/buttons/ExpandButton.tsx": "enlarges the tap area without moving the layout",
  "ui/forms/CheckboxRow.tsx": "lines the checkbox up with the first line of its text",
  "ui/modals/ModalShell.tsx": "centres the dialog and cancels the browser's own margin",
  "ui/modals/QrModal.tsx": "centres the QR code",
};

function filesTypingMargin() {
  const root = join(__dirname, "../../src");
  const styles = join(root, "ui", "styles");
  const found = new Map<string, number[]>();

  for (const file of sourceFiles(root)) {
    if (file.startsWith(styles)) continue;
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, index) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        if (!typedMargin.test(line)) return;
        const key = relative(root, file).replace(/\\/g, "/");
        found.set(key, [...(found.get(key) ?? []), index + 1]);
      });
  }

  return found;
}

describe("named margins", () => {
  it("holds each shared margin", () => {
    expect(margin.uiSpaceAbove).toBe("mt-2");
    expect(margin.uiSpaceBelow).toBe("mb-2");
    expect(margin.uiSpaceBelowTight).toBe("mb-0.5");
    expect(margin.uiSpaceBeside).toBe("ml-2");
    expect(margin.uiFieldLabelGap).toBe("mb-2.5");
    expect(uiInsetY).toBe("py-2");
  });

  it("keeps the gap under a label as the tight size, the same as the tight gap below one", () => {
    expect(uiUnderLabel).toBe("mt-0.5");
    expect(margin.uiSpaceBelowTight).toBe(uiUnderLabel.replace("mt-", "mb-"));
  });

  it("keeps the heading gap as the named page size", () => {
    expect(uiAfterHeadingGap).toBe("!mt-section-gap");
  });

  it("never gives a section heading or a heading row its own margin", () => {
    const root = join(__dirname, "../../src");
    const offenders: string[] = [];

    for (const file of sourceFiles(root)) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/<SectionHeader[^>]*className="[^"]*(?<![\w-])m[btl]-/g)) {
        offenders.push(`${relative(root, file)}: ${match[0].slice(0, 60)}`);
      }
      if (/\$\{uiSplitRow\} m[bt]-/.test(text))
        offenders.push(`${relative(root, file)}: heading row`);
    }

    expect(offenders).toEqual([]);
  });

  it("leaves no margin typed outside the style files, except the listed pieces", () => {
    const found = filesTypingMargin();
    const unexpected = [...found.entries()]
      .filter(([file]) => !(file in allowedToTypeMargin))
      .map(([file, lines]) => `${file}:${lines.join(",")}`);

    expect(unexpected).toEqual([]);
  });

  it("lists only files that still type a margin", () => {
    const found = filesTypingMargin();
    const stale = Object.keys(allowedToTypeMargin).filter((file) => !found.has(file));

    expect(stale).toEqual([]);
  });

  it("flags a typed margin of each kind", () => {
    for (const typed of [
      "mt-2",
      "mb-0.5",
      "ml-3",
      "mr-1",
      "mx-auto",
      "m-auto",
      "m-0",
      "-m-1",
      "-mt-px",
      "lg:mt-1",
    ]) {
      expect(typedMargin.test(`className="${typed}"`), typed).toBe(true);
    }
    expect(typedMargin.test('className="max-w-sm min-h-0 mt-section-gap !mt-section-gap"')).toBe(
      false
    );
  });
});
