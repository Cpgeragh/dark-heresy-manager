import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { RuledHeading } from "../../src/ui/RuledHeading";
import { colourHeadingRule } from "../../src/ui/styles/colourTokens";
import { uiHeadingRule, uiRuledHeadingRow } from "../../src/ui/styles/editableStyles";

describe("RuledHeading", () => {
  it("draws the heading with a dark red line running on from it", () => {
    render(<RuledHeading>Players</RuledHeading>);

    const heading = screen.getByRole("heading", { name: "Players" });
    const row = heading.parentElement as HTMLElement;
    expect(row).toHaveClass(...uiRuledHeadingRow.split(" "));
    const rule = row.querySelector(`.${colourHeadingRule}`) as HTMLElement;
    expect(rule).toHaveClass(...uiHeadingRule.split(" "));
    expect(rule).toBeEmptyDOMElement();
  });

  it("draws the line between the heading and the button after it", async () => {
    const onClick = vi.fn();
    render(<RuledHeading action={<button onClick={onClick}>Add</button>}>Players</RuledHeading>);

    const row = screen.getByRole("heading", { name: "Players" }).parentElement as HTMLElement;
    expect(Array.from(row.children).map((child) => child.tagName)).toEqual([
      screen.getByRole("heading").tagName,
      "DIV",
      "BUTTON",
    ]);

    await userEvent.setup().click(screen.getByRole("button", { name: "Add" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("draws no button when it is not given one", () => {
    render(<RuledHeading>Players</RuledHeading>);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
