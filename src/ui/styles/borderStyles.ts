// src/ui/styles/borderStyles.ts
// The lines drawn round or along the edge of a box. A line with its colour and a gap beside it is a
// divider (`uiDividerTop`, `uiDividerBottom` and `uiDividerLeft` in editableStyles.ts), and the
// corners are in shapeStyles.ts.

import { colourAccentBar } from "./colourTokens";

/** The one thin line round a box. Its colour is added beside it. */
export const uiBorderLine = "border";

/** A thicker line round a small round control, such as the plus on a portrait. Its colour is added beside it. */
export const uiBorderThick = "border-2";

/** Removes the default outline of a panel. */
export const uiBorderNone = "border-0";

/** The thin line along the right edge of a panel, such as the side menu. */
export const uiBorderRight = "border-r";

/** The red bar along the left edge of a heading or a quotation. */
export const uiAccentBarWidth = "border-l-2";
export const uiAccentBar = `${uiAccentBarWidth} ${colourAccentBar}`;
