// tests/unit/fieldStyles.test.ts
import { describe, expect, it } from "vitest";
import {
  editableInputClass,
  editableInputLargeClass,
  editableTextareaClass,
  editableTotalClass,
} from "../../src/ui/styles/editableStyles";
import {
  counterFieldClass,
  fieldColourClass,
  uiFillWidth,
  uiStepperField,
} from "../../src/ui/styles/fieldStyles";

const sizeClasses = ["px-2", "py-1", "text-sm", "lg:text-base"];
const colour = (editable: boolean, invalid = false) =>
  fieldColourClass({ editable, invalid }).split(" ");

describe("field colours", () => {
  it("gives the dark fill, grey border and red focus ring with no size classes", () => {
    expect(colour(true)).toEqual(
      expect.arrayContaining([
        "bg-slate-900",
        "border-slate-500",
        "text-slate-200",
        "focus-visible:ring-red-500",
      ])
    );
    for (const sizeClass of ["w-full", ...sizeClasses]) {
      expect(colour(true)).not.toContain(sizeClass);
    }
  });

  it("shows a red border when the value is invalid", () => {
    expect(editableInputClass(true, "narrow", true).split(" ")).toContain("border-red-500");
  });

  it("shows the not-allowed cursor when read-only", () => {
    expect(editableInputClass(false).split(" ")).toEqual(
      expect.arrayContaining(["cursor-not-allowed", "opacity-50"])
    );
  });
});

describe("text box sizes and widths", () => {
  it("is compact and full width unless another width is named", () => {
    const classes = editableInputClass(true).split(" ");

    expect(classes).toEqual(expect.arrayContaining(["w-full", ...sizeClasses, ...colour(true)]));
  });

  it("gives textareas full width and 12px horizontal and 8px vertical padding", () => {
    const classes = editableTextareaClass(true).split(" ");

    expect(classes).toEqual(
      expect.arrayContaining(["w-full", "px-3", "py-2", "resize-none", ...colour(true)])
    );
    expect(classes).not.toContain("px-2");
    expect(classes).not.toContain("py-1");
  });

  it("swaps the full width for the narrow width, never adding one after it", () => {
    const classes = editableInputClass(true, "narrow").split(" ");

    expect(classes).toContain("w-24");
    expect(classes).not.toContain("w-full");
  });

  it("takes the space beside a button when told to fill", () => {
    const classes = editableInputClass(true, "fill").split(" ");

    expect(classes).toEqual(expect.arrayContaining(uiFillWidth.split(" ")));
    expect(classes).not.toContain("w-full");
  });

  it("gives the large box no width of its own", () => {
    const classes = editableInputLargeClass(true).split(" ");

    expect(classes).toEqual(
      expect.arrayContaining(["border", "px-3", "lg:px-4", "py-2", "lg:py-2.5", "text-sm"])
    );
    expect(classes).not.toContain("w-full");
    expect(editableInputLargeClass(true, "fill").split(" ")).toContain("flex-1");
  });

  it("draws a total as a big centred number across its place", () => {
    expect(editableTotalClass().split(" ")).toEqual(
      expect.arrayContaining(["w-full", "text-center", "text-xl", "lg:text-2xl"])
    );
  });

  it.each([
    ["xs", "w-8"],
    ["sm", "w-12"],
    ["md", "w-14"],
  ] as const)("sizes the %s counter typing box to its buttons", (size, width) => {
    const classes = counterFieldClass(size).split(" ");

    expect(classes).toEqual(expect.arrayContaining([width, "text-center"]));
    expect(classes).toEqual(expect.arrayContaining(colour(true)));
  });

  it("leaves the border and fill of a stepper typing box to its pill", () => {
    expect(uiStepperField.split(" ")).toEqual(
      expect.arrayContaining(["h-full", "bg-transparent", "text-center"])
    );
    expect(uiStepperField.split(" ")).not.toContain("border");
  });
});
