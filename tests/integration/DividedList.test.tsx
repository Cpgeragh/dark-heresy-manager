import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@testing-library/jest-dom";

import { DividedList, DividedListRow } from "../../src/ui/DividedList";
import { uiRowLinkFeedback, uiRowOverlayLinkFeedback } from "../../src/ui/styles/buttonStyles";
import { colourFillRow } from "../../src/ui/styles/colourTokens";
import {
  uiAfterHeadingGap,
  uiDividedRowList,
  uiRoundedDividedEntry,
} from "../../src/ui/styles/editableStyles";
import { uiCorner } from "../../src/ui/styles/shapeStyles";

describe("DividedList", () => {
  it("keeps its rows apart with the shared gap and the larger gap after a heading", () => {
    render(
      <DividedList>
        <DividedListRow>One</DividedListRow>
      </DividedList>
    );

    expect(screen.getByText("One").parentElement).toHaveClass(
      ...uiDividedRowList.split(" "),
      ...uiAfterHeadingGap.split(" ")
    );
  });

  it("leaves out the heading gap when it does not follow a heading", () => {
    render(
      <DividedList followsHeading={false} className="extra">
        <DividedListRow>One</DividedListRow>
      </DividedList>
    );

    const list = screen.getByText("One").parentElement;
    expect(list).toHaveClass(...uiDividedRowList.split(" "), "extra");
    expect(list).not.toHaveClass(uiAfterHeadingGap);
  });

  it("can be a list of list items", () => {
    render(
      <DividedList as="ul">
        <DividedListRow as="li">One</DividedListRow>
      </DividedList>
    );

    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveTextContent("One");
  });
});

describe("DividedListRow", () => {
  it("is a filled row with the shared corner and the shared row fill, and no border", () => {
    render(<DividedListRow>One</DividedListRow>);

    const row = screen.getByText("One");
    expect(row).toHaveClass(...uiRoundedDividedEntry.split(" "));
    expect(row).toHaveClass(uiCorner, colourFillRow);
    expect(row.className).not.toMatch(/\bborder\b|border-b|rounded-\[/);
  });

  it("is a link with the link feedback when it is given a destination", () => {
    render(
      <MemoryRouter>
        <DividedListRow to="/somewhere">One</DividedListRow>
      </MemoryRouter>
    );

    const row = screen.getByRole("link", { name: "One" });
    expect(row).toHaveAttribute("href", "/somewhere");
    expect(row).toHaveClass(...uiRoundedDividedEntry.split(" "), ...uiRowLinkFeedback.split(" "));
    // Pressing a button inside the row must not shrink the whole row.
    expect(uiRowLinkFeedback.split(" ")).toContain(
      "active:[&:not(:has(button:active))]:scale-press"
    );
    expect(uiRowLinkFeedback.split(" ")).not.toContain("active:scale-press");
  });

  it("reacts to its own overlay link only when told it holds one", () => {
    render(
      <>
        <DividedListRow overlayLink>Linked</DividedListRow>
        <DividedListRow>Plain</DividedListRow>
      </>
    );

    expect(screen.getByText("Linked")).toHaveClass(...uiRowOverlayLinkFeedback.split(" "));
    expect(screen.getByText("Plain")).not.toHaveClass("transition");
  });

  it("takes extra classes after its own", () => {
    render(<DividedListRow className="min-h-12">One</DividedListRow>);

    expect(screen.getByText("One")).toHaveClass(...uiRoundedDividedEntry.split(" "), "min-h-12");
  });
});
