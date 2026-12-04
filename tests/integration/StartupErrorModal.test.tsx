import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { StartupErrorModal } from "../../src/components/StartupErrorModal";
import { uiWidthMedium } from "../../src/ui/styles/widthStyles";

describe("StartupErrorModal", () => {
  it("is a medium pop-up that offers to try again", () => {
    render(<StartupErrorModal />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass(uiWidthMedium);
    expect(dialog).not.toHaveClass("max-w-md");
    expect(screen.getByRole("button", { name: "Try Again" })).toBeInTheDocument();
  });
});
