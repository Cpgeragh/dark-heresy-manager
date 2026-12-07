import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  uiIconButtonBorderless,
  uiIconButtonLink,
  uiPrimaryActionButton,
} from "../../src/ui/styles/buttonStyles";
import {
  colourGlowSilver,
  colourHoverAccentTint,
  colourPrimaryActionHoverTint,
  colourPrimaryActionIconGlow,
} from "../../src/ui/styles/colourTokens";

const sourceRoot = join(__dirname, "../../src");
const css = readFileSync(join(sourceRoot, "index.css"), "utf8");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("the main action button look", () => {
  it("is 44px square with corner brackets, a hover tint and a glowing icon, and no box glow", () => {
    const classes = uiPrimaryActionButton.split(" ");
    expect(classes).toContain("primary-action-corners");
    expect(classes).toContain("h-11");
    expect(classes).toContain("w-11");
    expect(classes).toContain(colourPrimaryActionHoverTint);
    expect(classes).toContain(colourPrimaryActionIconGlow);
    expect(uiPrimaryActionButton).not.toContain("shadow-transparent");
    expect(uiPrimaryActionButton).not.toContain("rounded-");
  });

  it("takes its corner from the Tailwind theme, so it matches the shared corner", () => {
    expect(css).toContain('--primary-action-corner-radius: theme("borderRadius.lg")');
    expect(css).toContain("--primary-action-edge-inset: 4px");
    expect(css).not.toContain("primary-add");
  });

  it("keeps the red box glow gone from the source", () => {
    const offenders = sourceFiles(sourceRoot).filter((file) =>
      /colourGlowRed|uiButtonGlow|ButtonGlow/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
    expect(colourGlowSilver).toContain("rgba(203,213,225");
  });
});

describe("the borderless icon button", () => {
  it("drops the outline and draws the icon a sixth larger", () => {
    expect(uiIconButtonBorderless.split(" ")).toEqual([
      "!border-transparent",
      "[&>svg]:scale-[1.166667]",
    ]);
  });

  it("gives a link the same look, with the hover tint a link needs", () => {
    const classes = uiIconButtonLink.split(" ");
    expect(classes).toContain(colourHoverAccentTint);
    expect(classes).toEqual(expect.arrayContaining(uiIconButtonBorderless.split(" ")));
  });
});
