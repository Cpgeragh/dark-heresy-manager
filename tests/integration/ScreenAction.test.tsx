// tests/integration/ScreenAction.test.tsx
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { FloatingSpot } from "../../src/ui/FloatingSpot";
import { ScreenAction, ScreenAddButton } from "../../src/ui/ScreenAction";
import { uiPrimaryActionButton } from "../../src/ui/styles/buttonStyles";
import { uiFloatingActionPosition } from "../../src/ui/styles/floatingStyles";

const originalMatchMedia = window.matchMedia;

function setWide(wide: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: wide,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    }) as MediaQueryList;
}

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe("ScreenAction", () => {
  it("is a plus in the main action look on the heading on a wide screen, named by its label", async () => {
    setWide(true);
    const onClick = vi.fn();
    render(<ScreenAction label="Create Character" onClick={onClick} />);

    const button = screen.getByRole("button", { name: "Create Character" });
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button).not.toHaveTextContent("Create Character");
    expect(button).toHaveClass(...uiPrimaryActionButton.split(" "));
    expect(button.closest(".fixed")).toBeNull();

    await userEvent.setup().click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("floats the same plus on a phone, in the shared spot", async () => {
    setWide(false);
    const onClick = vi.fn();
    render(
      <FloatingSpot>
        <ScreenAction label="Create Character" onClick={onClick} />
      </FloatingSpot>
    );

    const button = screen.getByRole("button", { name: "Create Character" });
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button).not.toHaveTextContent("Create Character");
    expect(button).toHaveClass(...uiPrimaryActionButton.split(" "));
    expect(button.parentElement).toHaveClass(...uiFloatingActionPosition.split(" "));

    await userEvent.setup().click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("draws the eye, in the same look, where nothing can be changed, at both widths", () => {
    for (const wide of [true, false]) {
      setWide(wide);
      const { unmount } = render(
        <FloatingSpot>
          <ScreenAction label="View" view onClick={() => {}} />
          <ScreenAction label="Equip" onClick={() => {}} />
        </FloatingSpot>
      );

      const eye = screen.getByRole("button", { name: "View" });
      const plus = screen.getByRole("button", { name: "Equip" });
      expect(eye.innerHTML).not.toBe(plus.innerHTML);
      expect(eye).toHaveClass(...uiPrimaryActionButton.split(" "));
      unmount();
    }
  });
});

describe("ScreenAddButton", () => {
  it("names the plus Add when editable and the eye View when not, at both widths", () => {
    for (const wide of [true, false]) {
      setWide(wide);
      const { rerender, unmount } = render(
        <FloatingSpot>
          <ScreenAddButton editable add="Add Skill" view="View Skills" onClick={() => {}} />
        </FloatingSpot>
      );
      const plus = screen.getByRole("button", { name: "Add Skill" });
      expect(plus).toHaveClass(...uiPrimaryActionButton.split(" "));
      expect(screen.queryByRole("button", { name: "View Skills" })).not.toBeInTheDocument();

      rerender(
        <FloatingSpot>
          <ScreenAddButton editable={false} add="Add Skill" view="View Skills" onClick={() => {}} />
        </FloatingSpot>
      );
      const eye = screen.getByRole("button", { name: "View Skills" });
      expect(eye).toHaveClass(...uiPrimaryActionButton.split(" "));
      expect(eye.innerHTML).not.toBe(plus.innerHTML);
      expect(screen.queryByRole("button", { name: "Add Skill" })).not.toBeInTheDocument();
      unmount();
    }
  });
});
