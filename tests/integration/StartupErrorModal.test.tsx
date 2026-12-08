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

  it("has a title and no Close or Back button, so Try Again is the only way out", () => {
    render(<StartupErrorModal />);

    expect(screen.getByRole("heading", { level: 2, name: "Unable to Load" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });
});
