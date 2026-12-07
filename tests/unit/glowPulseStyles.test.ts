import { describe, expect, it } from "vitest";

import {
  colourGlowActive,
  colourGlowPulseCore,
  colourGlowPulseRgb,
} from "../../src/ui/styles/colourTokens";
import {
  glowPulseVars,
  uiGlowPulse,
  type GlowPulseColour,
} from "../../src/ui/styles/glowPulseStyles";

describe("glow pulse styles", () => {
  it("names the animation class that tailwind.config.cjs defines", () => {
    expect(uiGlowPulse.split(" ")).toContain("animate-psy-pulse");
  });

  it("stops the animation and holds the bright glow when the device asks for less motion", () => {
    const classes = uiGlowPulse.split(" ");

    expect(classes).toContain("motion-reduce:animate-none");
    expect(classes).toContain("motion-reduce:[box-shadow:var(--glow-hi)]");
  });

  it("has a pulse colour for every glow pill colour, and red for buttons", () => {
    expect(Object.keys(colourGlowPulseRgb).sort()).toEqual(
      [...Object.keys(colourGlowActive), "red"].sort()
    );
  });

  it.each(Object.keys(colourGlowPulseRgb) as GlowPulseColour[])(
    "builds the low and high glow of %s from its own colour",
    (colour) => {
      const rgb = colourGlowPulseRgb[colour];
      const vars = glowPulseVars(colour) as Record<string, string>;

      expect(vars["--glow-lo"]).toBe(
        `0 0 1px rgba(${colourGlowPulseCore},1), 0 0 4px rgba(${rgb},1), 0 0 14px rgba(${rgb},0.8)`
      );
      expect(vars["--glow-hi"]).toBe(
        `0 0 2px rgba(${colourGlowPulseCore},1), 0 0 6px rgba(${rgb},1), 0 0 22px rgba(${rgb},0.9)`
      );
    }
  );

  it("uses the 400 shade of red for the red pulse", () => {
    expect(colourGlowPulseRgb.red).toBe("248,113,113");
  });
});
