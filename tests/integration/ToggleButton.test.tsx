// tests/integration/ToggleButton.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { describe, expect, it, vi } from "vitest";
import { ToggleButton, toggleButtonClass } from "../../src/ui/buttons/ToggleButton";
import { uiButtonSizes } from "../../src/ui/styles/buttonStyles";

const selectedColour = "border-sky-400 bg-sky-500/10 text-sky-300";

describe("ToggleButton", () => {
  it("tells assistive technology whether it is pressed", () => {
    const { rerender } = render(
      <ToggleButton selected={false} selectedClassName={selectedColour}>
        Good
      </ToggleButton>
    );
    expect(screen.getByRole("button", { name: "Good" })).toHaveAttribute("aria-pressed", "false");

    rerender(
      <ToggleButton selected selectedClassName={selectedColour}>
        Good
      </ToggleButton>
    );
    expect(screen.getByRole("button", { name: "Good" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the shared grey look while unselected", () => {
    render(
      <ToggleButton selected={false} selectedClassName={selectedColour}>
        Good
      </ToggleButton>
    );

    expect(screen.getByRole("button", { name: "Good" })).toHaveClass(
      "border-slate-600",
      "bg-slate-800",
      "text-slate-400",
      "hover:border-slate-500"
    );
  });

  it("shows the colour the caller passes while selected, and not the grey look", () => {
    render(
      <ToggleButton selected selectedClassName={selectedColour}>
        Good
      </ToggleButton>
    );

    const button = screen.getByRole("button", { name: "Good" });
    expect(button).toHaveClass("border-sky-400", "bg-sky-500/10", "text-sky-300");
    expect(button).not.toHaveClass("bg-slate-800");
  });

  it("keeps the layout classes the caller passes and calls onClick", async () => {
    const onClick = vi.fn();
    render(
      <ToggleButton
        selected={false}
        selectedClassName={selectedColour}
        className="flex-1 font-medium"
        onClick={onClick}
      >
        Good
      </ToggleButton>
    );

    const button = screen.getByRole("button", { name: "Good" });
    expect(button).toHaveClass("flex-1", "font-medium");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("takes the same padding and text size as the Button of that size", () => {
    for (const size of ["xs", "sm", "md", "lg"] as const) {
      const { unmount } = render(
        <ToggleButton selected={false} selectedClassName={selectedColour} size={size}>
          Good
        </ToggleButton>
      );
      expect(screen.getByRole("button", { name: "Good" })).toHaveClass(
        ...uiButtonSizes[size].split(" ")
      );
      unmount();
    }
  });

  it("sets the medium weight itself, so no caller types it", () => {
    render(
      <ToggleButton selected={false} selectedClassName={selectedColour}>
        Good
      </ToggleButton>
    );

    expect(screen.getByRole("button", { name: "Good" })).toHaveClass("font-medium");
    expect(toggleButtonClass(false, selectedColour, "relative")).toContain("font-medium");
  });

  it("has no size classes when no size is given", () => {
    render(
      <ToggleButton selected={false} selectedClassName={selectedColour}>
        Good
      </ToggleButton>
    );

    const button = screen.getByRole("button", { name: "Good" });
    expect(button.className).not.toMatch(/(^|\s)(px|py)-\d/);
    expect(button.className).not.toMatch(/(^|\s)text-(xs|sm|base|lg)(\s|$)/);
  });

  it("uses the shared press, focus and disabled treatments", () => {
    render(
      <ToggleButton selected={false} selectedClassName={selectedColour} disabled>
        Good
      </ToggleButton>
    );

    expect(screen.getByRole("button", { name: "Good" })).toHaveClass(
      "focus-visible:ring-red-500",
      "disabled:opacity-50"
    );
    expect(screen.getByRole("button", { name: "Good" })).not.toHaveClass("active:scale-press");
  });
});

describe("toggleButtonClass", () => {
  it("gives a radio label the same look as a button", () => {
    expect(toggleButtonClass(false, selectedColour, "relative")).toContain("border-slate-600");
    expect(toggleButtonClass(true, selectedColour, "relative")).toContain("border-sky-400");
    expect(toggleButtonClass(true, selectedColour, "relative")).toContain("relative");
  });

  it("gives a radio label the same size as a button of that size", () => {
    expect(toggleButtonClass(false, selectedColour, "relative", true, "sm")).toContain(
      uiButtonSizes.sm
    );
  });
});
