// src/ui/styles/glowPulseStyles.ts
// The soft glow that brightens and fades around a pill or button, shared by GlowChip and Button.

import type { CSSProperties } from "react";
import { colourGlowPulseCore, colourGlowPulseRgb } from "./colourTokens";

/** The colours a glow pulse can take. */
export type GlowPulseColour = keyof typeof colourGlowPulseRgb;

/**
 * The animation class; its keyframe is `psyPulse` in tailwind.config.cjs. A device that asks for
 * less motion gets the bright end of the glow held steady instead.
 */
export const uiGlowPulse =
  "animate-psy-pulse motion-reduce:animate-none motion-reduce:[box-shadow:var(--glow-hi)]";

/** CSS custom properties driving the `animate-psy-pulse` keyframe (see tailwind.config.cjs). */
export function glowPulseVars(colour: GlowPulseColour): CSSProperties {
  const rgb = colourGlowPulseRgb[colour];
  return {
    "--glow-lo": `0 0 1px rgba(${colourGlowPulseCore},1), 0 0 4px rgba(${rgb},1), 0 0 14px rgba(${rgb},0.8)`,
    "--glow-hi": `0 0 2px rgba(${colourGlowPulseCore},1), 0 0 6px rgba(${rgb},1), 0 0 22px rgba(${rgb},0.9)`,
  } as CSSProperties;
}
