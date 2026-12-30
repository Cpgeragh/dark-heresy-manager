import {
  colourAmberPlain,
  colourBorderControl,
  colourBorderRed,
  colourBorderSurface,
  colourFillPanel,
  colourTextPrimary,
} from "./colourTokens";
import { uiDisabledLook, uiFocusRing } from "./buttonStyles";
import { uiCorner } from "./shapeStyles";
import { uiCounterSize } from "./sizeStyles";
import {
  uiTextSizeBody,
  uiTextSizeLarge,
  uiTextSizeNumber,
  uiTextSizeSmall,
} from "./textSizeStyles";
import { uiWeightStrong } from "./typographyStyles";
import { uiFieldPaddingLarge, uiMultilineFieldPadding } from "./paddingStyles";

/** Padding and text size of a compact, multiline, large or total text box. */
export type FieldSize = "default" | "multiline" | "large" | "total";

/**
 * Width of a text box: the full width of its place, the narrow box for a short value, the space
 * left beside a button, or none, which leaves the width to the row around it.
 */
export type FieldWidth = "full" | "narrow" | "fill" | "auto";

interface FieldControlOptions {
  editable: boolean;
  invalid?: boolean;
  size?: FieldSize;
  width?: FieldWidth;
  /** Use a lower-contrast outline for an editable field in its normal state. */
  softOutline?: boolean;
}

type FieldColourOptions = Pick<FieldControlOptions, "editable" | "invalid" | "softOutline">;

/** Takes the space left beside a button in a row, and may shrink below its own content. */
export const uiFillWidth = "min-w-0 flex-1";

/** Reserve the end of a numeric input for a short measurement unit. */
export const uiFieldUnitEndPadding = "pr-10";
export const uiFieldUnit = `pointer-events-none absolute inset-y-0 right-2 flex items-center ${uiTextSizeSmall} ${colourAmberPlain}`;

const fieldSizeClass: Record<FieldSize, string> = {
  default: `border px-2 py-1 ${uiTextSizeBody}`,
  multiline: `border ${uiMultilineFieldPadding} ${uiTextSizeBody} resize-none`,
  large: `border ${uiFieldPaddingLarge} ${uiTextSizeBody}`,
  total: `border px-2 lg:px-3 py-1.5 lg:py-2 text-center ${uiTextSizeNumber} ${uiWeightStrong}`,
};

/** The width each size takes when the caller names none. */
const fieldDefaultWidth: Record<FieldSize, FieldWidth> = {
  default: "full",
  multiline: "full",
  large: "auto",
  total: "full",
};

const fieldWidthClass: Record<FieldWidth, string> = {
  full: "w-full",
  narrow: "w-24",
  fill: uiFillWidth,
  auto: "",
};

const fieldColourBase = `${uiCorner} transition placeholder:text-slate-500`;

const fieldControlInvalid = `${colourFillPanel} ${colourBorderRed} ${colourTextPrimary} ${uiFocusRing}`;

const fieldControlReadOnly = `${colourFillPanel} ${colourBorderSurface} ${colourTextPrimary} ${uiDisabledLook}`;

/** Corners, fill, border and selected border for a text box, with no size classes. */
export function fieldColourClass({
  editable,
  invalid = false,
  softOutline = false,
}: FieldColourOptions) {
  const stateClass = !editable
    ? fieldControlReadOnly
    : invalid
      ? fieldControlInvalid
      : `${colourFillPanel} ${softOutline ? colourBorderControl : colourBorderSurface} ${colourTextPrimary} ${uiFocusRing}`;

  return `${fieldColourBase} ${stateClass}`;
}

/**
 * The whole look of a text box. A width is chosen here and never typed after the result, because
 * Tailwind writes the full width after the narrower ones, so a width added later does nothing.
 */
export function fieldControlClass({
  editable,
  invalid = false,
  size = "default",
  width = fieldDefaultWidth[size],
  softOutline = false,
}: FieldControlOptions) {
  return `${fieldWidthClass[width]} ${fieldSizeClass[size]} ${fieldColourClass({ editable, invalid, softOutline })}`;
}

export type CounterFieldSize = "xs" | "sm" | "md";

/** The typing box of a counter, sized to the plus and minus buttons beside it. */
const counterFieldSize: Record<CounterFieldSize, string> = {
  xs: `${uiCounterSize.xs.field} ${uiTextSizeSmall}`,
  sm: `${uiCounterSize.sm.field} ${uiTextSizeBody}`,
  md: `${uiCounterSize.md.field} ${uiTextSizeLarge}`,
};

export function counterFieldClass(size: CounterFieldSize) {
  return `${counterFieldSize[size]} border text-center ${fieldColourClass({ editable: true })}`;
}

/** Hides the browser's clickable arrows on a numeric field. */
export const uiNumberFieldWithoutArrows =
  "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

/** The typing box inside the shared Stepper tile. */
export const uiStepperField = `h-full px-1 text-center bg-transparent ${uiTextSizeLarge} ${colourTextPrimary} ${uiFocusRing} ${uiNumberFieldWithoutArrows}`;
