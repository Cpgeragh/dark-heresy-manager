import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { colourMetadataLabelText } from "../../src/ui/styles/colourTokens";
import { uiTextSizeBody } from "../../src/ui/styles/textSizeStyles";
import * as typography from "../../src/ui/styles/typographyStyles";
import { uiTextLabel, uiThresholdValue } from "../../src/ui/styles/editableStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** A font weight, font face, line height or letter spacing class written out by hand. */
const typedTypography =
  /(?<![\w-])(?:font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|sans|serif|mono|code|cinzel)|leading-(?:none|tight|snug|normal|relaxed|loose)|tracking-(?:tighter|tight|normal|wide|wider|widest))(?![\w-])|(?<![\w-])(?:leading|tracking)-\[/;

function offendersOutsideStyles() {
  const root = join(__dirname, "../../src");
  const styles = join(root, "ui", "styles");
  const offenders: string[] = [];

  for (const file of sourceFiles(root)) {
    if (file.startsWith(styles)) continue;
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, index) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        if (typedTypography.test(line)) offenders.push(`${relative(root, file)}:${index + 1}`);
      });
  }

  return offenders;
}

describe("named typography", () => {
  it("holds each weight, face, line gap and letter spacing", () => {
    expect(typography.uiWeightMedium).toBe("font-medium");
    expect(typography.uiWeightStrong).toBe("font-semibold");
    expect(typography.uiWeightBold).toBe("font-bold");
    expect(typography.uiWeightNormal).toBe("font-normal");
    expect(typography.uiFontHeading).toBe("font-cinzel");
    expect(typography.uiFontMono).toBe("font-mono");
    expect(typography.uiLineFit).toBe("leading-none");
    expect(typography.uiLineName).toBe("leading-tight");
    expect(typography.uiLineParagraph).toBe("leading-relaxed");
    expect(typography.uiCapsLabel).toBe("uppercase tracking-wide");
    expect(typography.uiTrackingTitle).toBe("tracking-wide");
  });

  it("builds the Settings term from the strong weight and the metadata colour", () => {
    expect(typography.uiDefinitionTerm).toBe(`font-semibold ${colourMetadataLabelText}`);
  });

  it("builds the shared label and threshold looks from the names", () => {
    expect(uiTextLabel).toContain(typography.uiCapsLabel);
    expect(uiThresholdValue).toContain(typography.uiWeightBold);
    expect(uiThresholdValue).toContain(uiTextSizeBody);
  });

  it("leaves no typed weight, face, line height or letter spacing outside the style files", () => {
    expect(offendersOutsideStyles()).toEqual([]);
  });

  it("flags a typed value in a file outside the style files", () => {
    const pattern = typedTypography;
    for (const typed of [
      "font-semibold",
      "font-code",
      "font-cinzel",
      "leading-tight",
      "tracking-wide",
      "tracking-[0.1em]",
      "x lg:leading-relaxed",
    ]) {
      expect(pattern.test(`className="${typed}"`), typed).toBe(true);
    }
    expect(pattern.test("className=\"[font-feature-settings:'zero']\"")).toBe(false);
    expect(pattern.test('className="normal-case"')).toBe(false);
  });

  it("no longer carries the code font name, which was the same font as the app", () => {
    const config = readFileSync(join(__dirname, "../../tailwind.config.cjs"), "utf8");
    expect(config).not.toMatch(/\bcode:\s*\[/);
  });
});
