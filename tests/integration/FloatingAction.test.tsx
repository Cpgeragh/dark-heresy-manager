// tests/integration/FloatingAction.test.tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { useState } from "react";

import { FloatingAction } from "../../src/ui/FloatingAction";
import { uiPrimaryActionButton } from "../../src/ui/styles/buttonStyles";
import {
  uiFloatingActionBackdrop,
  uiFloatingActionPosition,
} from "../../src/ui/styles/floatingStyles";

function Harness({ onClick = () => {}, view = false }: { onClick?: () => void; view?: boolean }) {
  const [spot, setSpot] = useState<HTMLDivElement | null>(null);
  return (
    <>
      <div data-testid="list">
        <FloatingAction spot={spot} label="Create" view={view} onClick={onClick} />
      </div>
      <div data-testid="spot" ref={setSpot} />
    </>
  );
}

describe("FloatingAction", () => {
  it("draws nothing until it has somewhere to go", () => {
    render(<FloatingAction spot={null} label="Create" onClick={() => {}} />);

    expect(screen.queryByRole("button", { name: "Create" })).not.toBeInTheDocument();
  });

  it("draws its button in the spot, floating, and not where it was written", () => {
    render(<Harness />);

    const button = screen.getByRole("button", { name: "Create" });
    expect(screen.getByTestId("spot")).toContainElement(button);
    expect(screen.getByTestId("list")).not.toContainElement(button);
    expect(button.parentElement).toHaveClass(...uiFloatingActionPosition.split(" "));
    expect(button.parentElement).toHaveClass(...uiFloatingActionBackdrop.split(" "));
  });

  it("shows the plus with the label as its name, in the main action look", () => {
    render(<Harness />);

    const button = screen.getByRole("button", { name: "Create" });
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button).not.toHaveTextContent("Create");
    expect(button).toHaveClass(...uiPrimaryActionButton.split(" "));
  });

  it("shows the eye instead of the plus where nothing can be changed", () => {
    const { unmount } = render(<Harness />);
    const plus = screen.getByRole("button", { name: "Create" }).innerHTML;
    unmount();

    render(<Harness view />);
    const eye = screen.getByRole("button", { name: "Create" });

    expect(eye.querySelector("svg")).not.toBeNull();
    expect(eye.innerHTML).not.toBe(plus);
    expect(eye).toHaveClass(...uiPrimaryActionButton.split(" "));
  });

  it("runs its action when pressed", async () => {
    const onClick = vi.fn();
    render(<Harness onClick={onClick} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Create" }));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
