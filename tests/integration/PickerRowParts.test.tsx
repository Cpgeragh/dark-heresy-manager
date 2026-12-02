// tests/integration/PickerRowParts.test.tsx
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { describe, expect, it } from "vitest";
import { PickerRowText } from "../../src/ui/pickers/PickerRowParts";

describe("PickerRowText", () => {
  it("uses the small body text style with no extra gap above", () => {
    render(<PickerRowText>Blast (4)</PickerRowText>);

    const text = screen.getByText("Blast (4)");
    expect(text).toHaveClass("text-xs", "lg:text-sm", "text-slate-300");
    expect(text.className).not.toMatch(/(^|\s)(lg:)?m[tby]?-/);
  });
});
