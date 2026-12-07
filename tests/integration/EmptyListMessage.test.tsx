import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { EmptyListMessage } from "../../src/ui/EmptyListMessage";
import { uiAfterHeadingGap, uiTextPlaceholder } from "../../src/ui/styles/editableStyles";

describe("EmptyListMessage", () => {
  it("shows the line in the placeholder colour, with the gap that sits under a heading", () => {
    render(<EmptyListMessage>Nothing here yet.</EmptyListMessage>);

    expect(screen.getByText("Nothing here yet.")).toHaveClass(
      ...uiAfterHeadingGap.split(" "),
      uiTextPlaceholder
    );
  });
});
