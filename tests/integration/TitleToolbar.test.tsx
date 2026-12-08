// tests/integration/TitleToolbar.test.tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { TitleToolbar } from "../../src/ui/TitleToolbar";
import {
  uiDividerBottom,
  uiDividerSectionEnd,
  uiThreePartRow,
} from "../../src/ui/styles/editableStyles";

describe("TitleToolbar", () => {
  it("draws the title between its left and right buttons", () => {
    render(
      <TitleToolbar title="Skills" left={<button>Menu</button>} right={<button>More</button>} />
    );

    const heading = screen.getByRole("heading", { level: 2, name: "Skills" });
    const [left, centre, right] = Array.from(heading.parentElement?.children ?? []);
    expect(left).toContainElement(screen.getByRole("button", { name: "Menu" }));
    expect(centre).toBe(heading);
    expect(right).toContainElement(screen.getByRole("button", { name: "More" }));
  });

  it("has a line under it and no box round it", () => {
    render(<TitleToolbar title="Skills" />);

    const bar = screen.getByRole("heading", { name: "Skills" }).parentElement as HTMLElement;
    expect(bar).toHaveClass(...uiThreePartRow.split(" "));
    expect(bar).toHaveClass(...uiDividedBottomClasses());
    expect(bar).toHaveClass(...uiDividerSectionEnd.split(" "));
    expect(bar.className).not.toContain("rounded");
    expect(bar.className).not.toContain("p-2");
    expect(bar.className.split(" ")).not.toContain("border");
  });

  it("adds the caller's own classes", () => {
    render(<TitleToolbar title="Skills" className="mb-4" />);

    expect(screen.getByRole("heading", { name: "Skills" }).parentElement).toHaveClass("mb-4");
  });
});

function uiDividedBottomClasses() {
  return uiDividerBottom.split(" ");
}
