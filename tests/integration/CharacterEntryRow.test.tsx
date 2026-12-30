import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { CharacterEntryRow, CharacterEntryRowContent } from "../../src/ui/CharacterEntryRow";
import { colourNoticeAmber } from "../../src/ui/styles/colourTokens";
import { uiCardHeaderPadding, uiRoundedDividedSurface } from "../../src/ui/styles/editableStyles";

it("defaults to a borderless slate tile and preserves the explicit Archeotech tone", () => {
  const { container, rerender } = render(<CharacterEntryRow name="Bionic Arm" />);

  expect(container.firstElementChild).toHaveClass(
    ...uiRoundedDividedSurface.split(" "),
    ...uiCardHeaderPadding.split(" ")
  );
  expect(container.firstElementChild).not.toHaveClass("border");

  rerender(<CharacterEntryRow name="Bionic Arm" tone="archeotech" />);
  expect(container.firstElementChild).toHaveClass(...colourNoticeAmber.split(" "));
});

describe("CharacterEntryRow actions", () => {
  it("puts the remove action first and the expand control last", () => {
    render(
      <CharacterEntryRow
        name="Bionic Arm"
        removeAction={<button type="button">Remove</button>}
        actions={<button type="button">Edit</button>}
        expandControl={<button type="button">Expand</button>}
      />
    );

    const labels = screen.getAllByRole("button").map((button) => button.textContent);
    expect(labels).toEqual(["Remove", "Edit", "Expand"]);
  });

  it("leaves extra room before the expand control", () => {
    render(
      <CharacterEntryRow
        name="Bionic Arm"
        removeAction={<button type="button">Remove</button>}
        expandControl={<button type="button">Expand</button>}
      />
    );

    expect(screen.getByRole("button", { name: "Expand" }).parentElement).toHaveClass("ml-2");
  });

  it("renders no action area when there are no actions", () => {
    const { container } = render(<CharacterEntryRow name="Bionic Arm" />);

    expect(container.querySelector(".justify-end")).toBeNull();
  });

  it("lifts the remove action above the card overlay when the row is interactive", () => {
    render(
      <CharacterEntryRowContent
        interactive
        name="Lasgun"
        removeAction={<button type="button">Remove</button>}
      />
    );

    expect(screen.getByRole("button", { name: "Remove" }).parentElement).toHaveClass(
      "pointer-events-auto"
    );
  });

  it("centres actions by default in a flat row", () => {
    render(
      <CharacterEntryRow name="Bionic Arm" removeAction={<button type="button">Remove</button>} />
    );

    const removeWrapper = screen.getByRole("button", { name: "Remove" }).parentElement;
    expect(removeWrapper).not.toHaveClass("pointer-events-auto");
    expect(removeWrapper?.parentElement).toHaveClass("self-center");
  });
});
