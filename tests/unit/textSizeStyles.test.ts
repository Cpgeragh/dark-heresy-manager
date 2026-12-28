import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import {
  uiTextErrorLine,
  uiTextErrorLineBody,
  uiTextError,
  uiTextNotice,
  uiTextNoticeBody,
  uiTextNoticeLarge,
} from "../../src/ui/styles/editableStyles";
import { colourAmberPlain } from "../../src/ui/styles/colourTokens";
import { uiButtonSizes } from "../../src/ui/styles/buttonStyles";
import * as textSizes from "../../src/ui/styles/textSizeStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** A text size class, with or without a screen width prefix, written out by hand. */
const typedTextSize =
  /(?<![\w-])text-(?:(?:xs|sm|base|lg|xl|[2-9]xl)(?![\w-])|\[(?:\d|\.)+(?:px|rem|em)\]|\[(?:clamp|calc)\()/;

describe("named text sizes", () => {
  it("holds each step as the phone size and the wide-screen size", () => {
    expect(textSizes.uiTextSizeTiny).toBe("text-[10px] lg:text-xs");
    expect(textSizes.uiTextSizeSmall).toBe("text-xs lg:text-sm");
    expect(textSizes.uiTextSizeBody).toBe("text-sm lg:text-base");
    expect(textSizes.uiTextSizeLarge).toBe("text-base lg:text-lg");
    expect(textSizes.uiTextSizeHeading).toBe("text-lg lg:text-xl");
    expect(textSizes.uiTextSizeNumber).toBe("text-xl lg:text-2xl");
    expect(textSizes.uiTextSizeNumberBig).toBe("text-xl sm:text-2xl lg:text-3xl");
    expect(textSizes.uiTextSizeDisplay).toBe("text-4xl");
  });

  it("holds the named one-offs that are not on the ladder", () => {
    expect(textSizes.uiTextSizeVitalsLabel).toBe("text-xs lg:text-base");
    expect(textSizes.uiTextSizeStepperSymbol).toBe("text-lg lg:text-2xl");
    expect(textSizes.uiTextSizeCounterButtonSmall).toBe("text-sm sm:text-xs lg:text-sm");
    expect(textSizes.uiTextSizeCounterButtonMedium).toBe("text-lg sm:text-sm lg:text-base");
    expect(textSizes.uiTextSizeToolbarTitle).toBe("text-sm sm:text-base lg:text-lg");
    expect(textSizes.uiTextSizeModalTitle).toBe("text-lg lg:text-[22px]");
    expect(textSizes.uiTextSizeXpSummaryLabel).toBe("text-[10px] sm:text-sm lg:text-base");
    expect(textSizes.uiTextSizeSplashTagline).toBe("text-[0.6rem]");
  });

  it("gives every step a phone size", () => {
    for (const [name, value] of Object.entries(textSizes)) {
      if (/Fit$/.test(name)) continue;
      expect(
        value.split(" ").some((c) => /^text-/.test(c)),
        name
      ).toBe(true);
    }
  });

  it("builds every button size from the Small, Body and Large steps", () => {
    expect(uiButtonSizes.xs).toBe(`px-2 py-0.5 ${textSizes.uiTextSizeSmall}`);
    expect(uiButtonSizes.sm).toBe(`px-3 py-1 lg:px-4 lg:py-1.5 ${textSizes.uiTextSizeSmall}`);
    expect(uiButtonSizes.md).toBe(`px-4 py-2 ${textSizes.uiTextSizeLarge}`);
    expect(uiButtonSizes.lg).toBe(`px-4 py-3 ${textSizes.uiTextSizeLarge}`);
  });

  it("builds the error and note lines from a size and a colour", () => {
    expect(uiTextErrorLine).toBe(`${textSizes.uiTextSizeSmall} ${uiTextError}`);
    expect(uiTextErrorLineBody).toBe(`${textSizes.uiTextSizeBody} ${uiTextError}`);
    expect(uiTextNotice).toBe(`${textSizes.uiTextSizeSmall} ${colourAmberPlain}`);
    expect(uiTextNoticeBody).toBe(`${textSizes.uiTextSizeBody} ${colourAmberPlain}`);
    expect(uiTextNoticeLarge).toBe(`${textSizes.uiTextSizeLarge} ${colourAmberPlain}`);
  });

  it("leaves no text size typed outside the style files", () => {
    const root = join(__dirname, "../../src");
    const styles = join(root, "ui", "styles");
    const offenders: string[] = [];

    for (const file of sourceFiles(root)) {
      if (file.startsWith(styles)) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
          if (typedTextSize.test(line)) offenders.push(`${relative(root, file)}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("writes each size class only in the text size file, apart from one width-specific button size", () => {
    const styles = join(__dirname, "../../src/ui/styles");
    const holders: string[] = [];

    for (const file of sourceFiles(styles)) {
      if (file.endsWith("textSizeStyles.ts")) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
          if (typedTextSize.test(line)) holders.push(`${relative(styles, file)}:${index + 1}`);
        });
    }

    // The entry action size steps its text up from 768 pixels and is not a ladder step.
    expect(holders).toEqual([expect.stringMatching(/^buttonStyles\.ts:\d+$/)]);
  });
});
