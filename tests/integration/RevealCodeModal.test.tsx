import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { RevealCodeModal } from "../../src/ui/modals/RevealCodeModal";

function renderModal(onCopy = vi.fn()) {
  render(
    <RevealCodeModal
      code="DH-AAAA-BBBB"
      rotating={false}
      onClose={() => {}}
      onCopy={onCopy}
      onRotate={async () => true}
    />
  );
  return { onCopy };
}

describe("RevealCodeModal", () => {
  it("shows the code under a red Recovery Code title, with no box round it", () => {
    renderModal();

    const dialog = screen.getByRole("dialog", { name: "Reveal Code" });
    const code = within(dialog).getByText("DH-AAAA-BBBB");
    expect(code.tagName).toBe("CODE");
    expect(
      within(dialog).getByRole("heading", { level: 3, name: "Recovery Code" })
    ).toBeInTheDocument();
    expect(code.parentElement?.className).not.toContain("border");
  });

  it("copies the code from its footer", async () => {
    const { onCopy } = renderModal();

    await userEvent.setup().click(screen.getByRole("button", { name: "Copy code" }));

    expect(onCopy).toHaveBeenCalledOnce();
  });
});
