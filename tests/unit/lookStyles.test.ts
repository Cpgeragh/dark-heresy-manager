import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import * as ts from "typescript";
import { describe, expect, it } from "vitest";

import { uiAccentBar, uiBorderLine, uiBorderRight } from "../../src/ui/styles/borderStyles";
import { colourAccentBar } from "../../src/ui/styles/colourTokens";
import {
  uiCodeText,
  uiDividerTop,
  uiDividerTopSkipFirst,
  uiLinedRow,
  uiSectionHeader,
} from "../../src/ui/styles/editableStyles";
import { uiBackdropBlur } from "../../src/ui/styles/layerStyles";
import { uiCorner, uiCornerRound, uiCornerSmall } from "../../src/ui/styles/shapeStyles";
import { uiSlashedZero } from "../../src/ui/styles/typographyStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const colourWord = `(?:${palette})-\\d{2,3}|white|black|transparent|current|inherit`;

/** A typed corner, line, shadow, blur or colour, once any screen width or state before it is taken off. */
const typedLook = new RegExp(
  [
    "^!?rounded(?:-.+)?$",
    `^!?border(?:-[trblxyse])?(?:-(?:\\d+|solid|dashed|dotted|double|none|${colourWord})(?:/\\d+)?)?$`,
    "^!?border-\\[.*\\]$",
    `^!?divide(?:-[xy])?(?:-\\d+|-(?:${colourWord})(?:/\\d+)?)?$`,
    `^!?ring(?:-\\d+|-inset|-offset-\\d+|-(?:${colourWord})(?:/\\d+)?)?$`,
    "^!?outline(?:-\\w+)?(?:-\\d+)?$",
    "^!?(?:shadow|drop-shadow)(?:-.+)?$",
    "^!?(?:backdrop-)?blur(?:-.+)?$",
    `^!?(?:text|bg|fill|stroke|accent|caret|placeholder|from|via|to|decoration)-(?:${colourWord})(?:/\\d+)?$`,
    "^!?(?:text|bg|fill|stroke)-\\[(?:#|rgb|hsl).*\\]$",
    "^!?\\[[a-z-]+:.+\\]$",
  ].join("|")
);

function withoutVariants(token: string) {
  let depth = 0;
  let last = -1;
  for (let i = 0; i < token.length; i++) {
    const c = token[i];
    if (c === "[") depth++;
    else if (c === "]") depth--;
    else if (c === ":" && depth === 0) last = i;
  }
  return last === -1 ? token : token.slice(last + 1);
}

/**
 * The looks that may still be typed, by file, with the reason for each. Each cancels the browser's
 * own look, is drawn to measure, or is the one outline of a single control.
 */
const allowedToTypeLook: Record<string, { classes: string[]; reason: string }> = {
  "components/SectionDrawer.tsx": {
    classes: ["outline-none"],
    reason: "the drawer panels take focus by code when they open and must not show an outline",
  },
  "components/SplashScreen.tsx": {
    classes: ["border-t-4", "border-double"],
    reason: "the double rules of the loading screen are drawn to measure around its artwork",
  },
  "components/Stepper.tsx": {
    classes: ["border-2"],
    reason: "the outline of the Stepper pill, the only two pixel line in the app",
  },
  "components/Toast/ToastContainer.tsx": {
    classes: ["border-0", "bg-transparent"],
    reason: "cancels the browser's own look of a popover",
  },
  "pages/CharacterSheet/ExperienceTab.tsx": {
    classes: ["last:border-b-0"],
    reason: "the last ledger entry has no line under it, and no other list does this",
  },
};

function filesTypingLook() {
  const root = join(__dirname, "../../src");
  const styles = join(root, "ui", "styles");
  const data = join(root, "data");
  const found = new Map<string, Set<string>>();

  for (const file of sourceFiles(root)) {
    if (file.startsWith(styles) || file.startsWith(data)) continue;
    const text = readFileSync(file, "utf8");
    const source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    );

    const visit = (node: ts.Node) => {
      let literal: string | null = null;
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) literal = node.text;
      else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node))
        literal = node.text;

      const parent = node.parent;
      const isImport = parent && (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent));
      if (literal !== null && !isImport) {
        for (const token of literal.split(/\s+/)) {
          if (token && typedLook.test(withoutVariants(token))) {
            const key = relative(root, file).replace(/\\/g, "/");
            found.set(key, (found.get(key) ?? new Set()).add(token));
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }

  return found;
}

describe("named corners, lines and blur", () => {
  it("holds each shared name", () => {
    expect(uiCorner).toBe("rounded-lg");
    expect(uiCornerSmall).toBe("rounded");
    expect(uiCornerRound).toBe("rounded-full");
    expect(uiBorderLine).toBe("border");
    expect(uiBorderRight).toBe("border-r");
    expect(uiAccentBar).toBe(`border-l-2 ${colourAccentBar}`);
    expect(uiBackdropBlur.page).toBe("backdrop-blur-sm");
    expect(uiSlashedZero).toBe("[font-feature-settings:'zero']");
  });

  it("builds the section heading and the code text from the shared names", () => {
    expect(uiSectionHeader).toContain(uiAccentBar);
    expect(uiCodeText).toContain(uiSlashedZero);
  });

  it("gives every row of a list a line above it, with none above the first row", () => {
    expect(uiDividerTopSkipFirst).toBe(`${uiDividerTop} first:border-t-0`);
    expect(uiLinedRow).toContain(uiDividerTopSkipFirst);
  });

  it("leaves no corner, line, shadow, blur or colour typed outside the style files, except the listed classes", () => {
    const unexpected: string[] = [];

    for (const [file, typed] of filesTypingLook()) {
      const allowed = new Set(allowedToTypeLook[file]?.classes ?? []);
      const extra = [...typed].filter((value) => !allowed.has(value));
      if (extra.length > 0) unexpected.push(`${file}: ${extra.join(", ")}`);
    }

    expect(unexpected).toEqual([]);
  }, 60_000);

  it("lists only classes that are still typed", () => {
    const found = filesTypingLook();
    const stale: string[] = [];

    for (const [file, { classes }] of Object.entries(allowedToTypeLook)) {
      for (const value of classes) {
        if (!found.get(file)?.has(value)) stale.push(`${file}: ${value}`);
      }
    }

    expect(stale).toEqual([]);
  }, 60_000);

  it("flags a typed look of each kind", () => {
    for (const typed of [
      "rounded-full",
      "rounded-lg",
      "border",
      "border-2",
      "border-r",
      "border-t-4",
      "border-double",
      "border-slate-600",
      "lg:border-0",
      "divide-y",
      "ring-2",
      "outline-none",
      "shadow-lg",
      "shadow-[0_0_10px_1px_rgba(1,2,3,0.5)]",
      "drop-shadow-md",
      "backdrop-blur",
      "backdrop-blur-sm",
      "blur-sm",
      "text-red-500",
      "bg-slate-900/60",
      "bg-transparent",
      "fill-white",
      "[font-feature-settings:'zero']",
    ]) {
      expect(typedLook.test(withoutVariants(typed)), typed).toBe(true);
    }
    for (const fine of ["border-section", "text-sm", "text-center", "bg-fixed", "flex", "blurry"]) {
      expect(typedLook.test(withoutVariants(fine)), fine).toBe(false);
    }
  });
});
