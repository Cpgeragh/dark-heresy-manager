// tests/integration/ModalShell.test.tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { ModalShell } from "../../src/ui/modals/ModalShell";
import { uiBorderNone } from "../../src/ui/styles/borderStyles";
import {
  colourFillHeader,
  colourFillModalRow,
  colourModalSurface,
  colourShadowModal,
  colourTextPrimary,
} from "../../src/ui/styles/colourTokens";
import { uiRoundedDividedEntry } from "../../src/ui/styles/editableStyles";

function renderShell() {
  render(
    <ModalShell ariaLabel="Window" onClose={vi.fn()}>
      <p>Body</p>
    </ModalShell>
  );
  return screen.getByRole("dialog", { name: "Window" });
}

describe("ModalShell", () => {
  it("is a plain fill with no outline and the modal shadow", () => {
    const dialog = renderShell();

    expect(colourModalSurface).toBe(colourFillHeader);
    expect(dialog).toHaveClass(colourModalSurface, uiBorderNone, colourShadowModal);
  });

  it("keeps its padding and its text colour as two separate classes", () => {
    const dialog = renderShell();

    expect(dialog.classList.contains("p-0")).toBe(true);
    expect(dialog).toHaveClass(...colourTextPrimary.split(" "));
  });

  it("marks itself so rows inside it take the lighter fill", () => {
    const dialog = renderShell();

    expect(dialog).toHaveAttribute("data-modal-shell", "true");
    expect(colourFillModalRow).toContain("[data-modal-shell]");
    expect(uiRoundedDividedEntry.split(" ")).toContain(colourFillModalRow);
  });
});
