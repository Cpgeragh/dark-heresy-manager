import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";

import { Divider } from "../../src/ui/Divider";
import { uiDividerTop } from "../../src/ui/styles/editableStyles";

describe("Divider", () => {
  it("draws the shared top line with nothing else", () => {
    const { container } = render(<Divider />);

    const line = container.firstElementChild;
    expect(line).toHaveClass(...uiDividerTop.split(" "));
    expect(line?.className).toBe(uiDividerTop);
    expect(line).toBeEmptyDOMElement();
  });

  it("keeps the extra classes it is given for width and margin", () => {
    const { container } = render(<Divider className="mx-auto my-2 w-12" />);

    expect(container.firstElementChild).toHaveClass(
      ...uiDividerTop.split(" "),
      "mx-auto",
      "my-2",
      "w-12"
    );
  });
});
