import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { RecoveryCodeDisplay } from "../../src/ui/RecoveryCodeDisplay";
import { uiCodeText, uiSectionHeaderContentInset } from "../../src/ui/styles/editableStyles";

describe("RecoveryCodeDisplay", () => {
  it("shows the code under a red Recovery Code title", () => {
    render(<RecoveryCodeDisplay code="DH-ABCD-1234" />);

    const title = screen.getByRole("heading", { level: 3, name: "Recovery Code" });
    const code = screen.getByText("DH-ABCD-1234");
    expect(code.tagName).toBe("CODE");
    expect(code).toHaveClass(...uiCodeText.split(" "));
    expect(code).toHaveClass(...uiSectionHeaderContentInset.split(" "));
    expect(title.compareDocumentPosition(code) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("has no box round the code", () => {
    const { container } = render(<RecoveryCodeDisplay code="DH-ABCD-1234" />);

    expect(container.querySelector(".border")).toBeNull();
    expect(container.querySelector(".rounded-lg")).toBeNull();
  });
});
