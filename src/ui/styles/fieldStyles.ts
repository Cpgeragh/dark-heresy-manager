import {
  colourBorderRed,
  colourBorderSurface,
  colourFillPanel,
  colourTextPrimary,
} from "./colourTokens";
import { uiDisabledLook, uiFocusRing } from "./buttonStyles";
import { uiCorner } from "./shapeStyles";

/** Padding and text size of a text box: compact, large beside a button, or a big total. */
export type FieldSize = "default" | "large" | "total";

/**
 * Width of a text box: the full width of its place, the narrow box for a short value, the space
 * left beside a button, or none, which leaves the width to the row around it.
 */
export type FieldWidth = "full" | "narrow" | "fill" | "auto";

interface FieldControlOptions {
  editable: boolean;
  invalid?: boolean;
  resize?: "none";
  size?: FieldSize;
  width?: FieldWidth;
}

type FieldColourOptions = Pick<FieldControlOptions, "editable" | "invalid">;

/** Takes the space left beside a button in a row, and may shrink below its own content. */
export const uiFillWidth = "min-w-0 flex-1";

const fieldSizeClass: Record<FieldSize, string> = {
  default: "border px-2 py-1 text-sm lg:text-base",
  large: "border px-3 lg:px-4 py-2 lg:py-2.5 text-sm lg:text-base",
  total:
    "border px-2 lg:px-3 py-1.5 lg:py-2 text-center text-xl lg:text-2xl font-semibold font-code",
};

/** The width each size takes when the caller names none. */
const fieldDefaultWidth: Record<FieldSize, FieldWidth> = {
  default: "full",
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

const fieldControlEditable = `${colourFillPanel} ${colourBorderSurface} ${colourTextPrimary} ${uiFocusRing}`;

const fieldControlInvalid = `${colourFillPanel} ${colourBorderRed} ${colourTextPrimary} ${uiFocusRing}`;

const fieldControlReadOnly = `${colourFillPanel} ${colourBorderSurface} ${colourTextPrimary} ${uiDisabledLook}`;

/** Corners, fill, border and selected border for a text box, with no size classes. */
export function fieldColourClass({ editable, invalid = false }: FieldColourOptions) {
  const stateClass = !editable
    ? fieldControlReadOnly
    : invalid
      ? fieldControlInvalid
      : fieldControlEditable;

  return `${fieldColourBase} ${stateClass}`;
}

/**
 * The whole look of a text box. A width is chosen here and never typed after the result, because
 * Tailwind writes the full width after the narrower ones, so a width added later does nothing.
 */
export function fieldControlClass({
  editable,
  invalid = false,
  resize,
  size = "default",
  width = fieldDefaultWidth[size],
}: FieldControlOptions) {
  return [
    fieldWidthClass[width],
    fieldSizeClass[size],
    fieldColourClass({ editable, invalid }),
    resize === "none" ? "resize-none" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export type CounterFieldSize = "xs" | "sm" | "md";

/** The typing box of a counter, sized to the plus and minus buttons beside it. */
const counterFieldSize: Record<CounterFieldSize, string> = {
  xs: "h-5 w-8 text-xs",
  sm: "h-7 sm:h-auto lg:h-8 w-12 lg:w-14 text-sm lg:text-base",
  md: "h-9 sm:h-auto lg:h-9 w-14 lg:w-16 text-base lg:text-lg",
};

export function counterFieldClass(size: CounterFieldSize) {
  return `${counterFieldSize[size]} border text-center font-code ${fieldColourClass({ editable: true })}`;
}

/** The typing box inside a Stepper pill, which draws the border and fill around it. */
export const uiStepperField = `h-full px-1 text-center bg-transparent text-base lg:text-lg font-code ${colourTextPrimary} ${uiFocusRing} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`;
