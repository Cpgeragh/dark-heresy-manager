import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { EmptyListMessage } from "../../src/ui/EmptyListMessage";
import { uiAfterHeadingGap, uiTextPlaceholder } from "../../src/ui/styles/editableStyles";
import { uiTextSizeBody, uiTextSizeSmall } from "../../src/ui/styles/textSizeStyles";

describe("EmptyListMessage", () => {
  it("shows the line in the placeholder colour, with the gap that sits under a heading", () => {
    render(<EmptyListMessage>Nothing here yet.</EmptyListMessage>);

    expect(screen.getByText("Nothing here yet.")).toHaveClass(
      ...uiAfterHeadingGap.split(" "),
      uiTextPlaceholder
    );
  });

  it("uses the body text size unless asked for the small one", () => {
    const { rerender } = render(<EmptyListMessage>Nothing here yet.</EmptyListMessage>);
    expect(screen.getByText("Nothing here yet.")).toHaveClass(...uiTextSizeBody.split(" "));

    rerender(<EmptyListMessage size="small">Nothing here yet.</EmptyListMessage>);
    expect(screen.getByText("Nothing here yet.")).toHaveClass(...uiTextSizeSmall.split(" "));
    expect(screen.getByText("Nothing here yet.")).not.toHaveClass("lg:text-base");
  });

  it("leaves out the gap above when flush", () => {
    render(<EmptyListMessage flush>Nothing here yet.</EmptyListMessage>);

    const line = screen.getByText("Nothing here yet.");
    for (const name of uiAfterHeadingGap.split(" ")) expect(line).not.toHaveClass(name);
    expect(line).toHaveClass(uiTextPlaceholder, ...uiTextSizeBody.split(" "));
  });
});
