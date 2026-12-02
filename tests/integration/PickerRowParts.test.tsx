// tests/integration/PickerRowParts.test.tsx
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { describe, expect, it } from "vitest";
import { PickerRowLine, PickerRowText } from "../../src/ui/pickers/PickerRowParts";

describe("PickerRowLine", () => {
  it("shows a labelled line like an owned entry, with a 4px gap above", () => {
    render(<PickerRowLine label="Duration" value="1d10 rounds" />);

    const label = screen.getByText("Duration");
    expect(label.parentElement?.parentElement).toHaveClass("mt-1");
    const order = Array.from(label.parentElement!.children).map((child) => child.textContent);
    expect(order).toEqual(["Duration", "1d10 rounds"]);
  });
});

describe("PickerRowText", () => {
  it("uses the small body text style with a 4px gap above", () => {
    render(<PickerRowText>Blast (4)</PickerRowText>);

    expect(screen.getByText("Blast (4)")).toHaveClass(
      "mt-1",
      "text-xs",
      "lg:text-sm",
      "text-slate-300"
    );
  });
});
