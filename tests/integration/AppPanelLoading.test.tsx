import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom";
import { AppPanelLoading } from "../../src/components/AppPanelLoading";

describe("AppPanelLoading", () => {
  it("covers the whole screen, top bar included, and stops taps and scrolling", async () => {
    const view = render(
      <div>
        <button type="button">Behind the cover</button>
        <AppPanelLoading />
      </div>
    );

    const cover = await screen.findByRole("status", { name: "Loading" });
    expect(cover).toHaveClass("fixed", "inset-0", "touch-none");
    expect(cover).not.toHaveClass("pointer-events-none", "rounded-lg");
    expect(cover.closest(".pointer-events-none")).toBeNull();
    expect(screen.getByText("Behind the cover")).toHaveAttribute("inert");
    expect(document.body.style.overflow).toBe("hidden");

    view.unmount();
    expect(document.body.style.overflow).toBe("");
  });
});
