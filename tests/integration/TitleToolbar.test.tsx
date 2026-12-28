// tests/integration/TitleToolbar.test.tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { TitleToolbar } from "../../src/ui/TitleToolbar";
import { uiDividerBottom, uiThreePartRow } from "../../src/ui/styles/editableStyles";
import { uiTitleBarBottomPadding } from "../../src/ui/styles/paddingStyles";
import { uiTextSizeToolbarTitle } from "../../src/ui/styles/textSizeStyles";

describe("TitleToolbar", () => {
  it("draws the title between its left and right buttons", () => {
    render(
      <TitleToolbar title="Skills" left={<button>Menu</button>} right={<button>More</button>} />
    );

    const heading = screen.getByRole("heading", { level: 2, name: "Skills" });
    const [left, centre, right] = Array.from(heading.parentElement?.children ?? []);
    expect(left).toContainElement(screen.getByRole("button", { name: "Menu" }));
    expect(centre).toBe(heading);
    expect(heading).toHaveClass(...uiTextSizeToolbarTitle.split(" "));
    expect(right).toContainElement(screen.getByRole("button", { name: "More" }));
  });

  it("has a line under it and no box round it", () => {
    render(<TitleToolbar title="Skills" />);

    const bar = screen.getByRole("heading", { name: "Skills" }).parentElement as HTMLElement;
    expect(bar).toHaveClass(...uiThreePartRow.split(" "));
    expect(bar).toHaveClass(...uiDividedBottomClasses());
    expect(bar).toHaveClass(uiTitleBarBottomPadding);
    expect(bar.className).not.toContain("rounded");
    expect(bar.className).not.toContain("p-2");
    expect(bar.className.split(" ")).not.toContain("border");
  });

  it("carries the mark that tells the page to start closer to the top bar", () => {
    render(<TitleToolbar title="Skills" />);

    expect(screen.getByRole("heading", { name: "Skills" }).parentElement).toHaveAttribute(
      "data-title-toolbar"
    );
  });

  it("adds the caller's own classes", () => {
    render(<TitleToolbar title="Skills" className="mb-4" />);

    expect(screen.getByRole("heading", { name: "Skills" }).parentElement).toHaveClass("mb-4");
  });
});

function uiDividedBottomClasses() {
  return uiDividerBottom.split(" ");
}
