import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  colourDimming,
  colourDimmingDialog,
  colourDimmingDialogNone,
} from "../../src/ui/styles/colourTokens";
import {
  uiDimFadeIn,
  uiDrawerDuration,
  uiLayerBackdrop,
  uiLayerForeground,
  uiLayerLocal,
} from "../../src/ui/styles/layerStyles";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("application layers", () => {
  it("defines the three application layers once", () => {
    expect(uiLayerLocal).toBe("z-10");
    expect(uiLayerBackdrop).toBe("z-40");
    expect(uiLayerForeground).toBe("z-50");
  });

  it("leaves no raw z-index utility outside the layer tokens", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter((file) => {
      if (file.endsWith(join("ui", "styles", "layerStyles.ts"))) return false;
      return /\bz-\d+\b/.test(readFileSync(file, "utf8"));
    });

    expect(offenders).toEqual([]);
  });

  it("uses one dimming for the drawer, the loading covers and the pop-ups", () => {
    expect(colourDimming).toBe("bg-black/70");
    expect(colourDimmingDialog).toBe(`backdrop:${colourDimming}`);
    expect(colourDimmingDialogNone).toBe("backdrop:bg-transparent");
  });

  it("types no screen dimming by hand outside the colour tokens", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter((file) => {
      if (file.endsWith(join("ui", "styles", "colourTokens.ts"))) return false;
      return /bg-black\/[2-9]0|bg-slate-950\/60|backdrop:bg-/.test(readFileSync(file, "utf8"));
    });

    expect(offenders).toEqual([]);
  });

  it("fades a loading cover in over the same time as the drawer", () => {
    const tailwind = createRequire(__filename)("../../tailwind.config.cjs");

    expect(uiDimFadeIn).toBe("animate-dim-in");
    expect(tailwind.theme.extend.animation["dim-in"]).toBe("dimIn 300ms ease-out");
    expect(tailwind.theme.extend.keyframes.dimIn).toEqual({
      from: { opacity: "0" },
      to: { opacity: "1" },
    });
    expect(uiDrawerDuration).toBe("duration-300");
  });
});
