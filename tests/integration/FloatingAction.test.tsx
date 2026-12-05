// tests/integration/FloatingAction.test.tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { useState } from "react";

import { FloatingAction } from "../../src/ui/FloatingAction";
import { uiFloatingActionPosition, uiFloatingActionTrim } from "../../src/ui/styles/floatingStyles";

function Harness({ onClick = () => {} }: { onClick?: () => void }) {
  const [spot, setSpot] = useState<HTMLDivElement | null>(null);
  return (
    <>
      <div data-testid="list">
        <FloatingAction spot={spot} onClick={onClick}>
          Create
        </FloatingAction>
      </div>
      <div data-testid="spot" ref={setSpot} />
    </>
  );
}

describe("FloatingAction", () => {
  it("draws nothing until it has somewhere to go", () => {
    render(
      <FloatingAction spot={null} onClick={() => {}}>
        Create
      </FloatingAction>
    );

    expect(screen.queryByRole("button", { name: "Create" })).not.toBeInTheDocument();
  });

  it("draws its button in the spot, floating, and not where it was written", () => {
    render(<Harness />);

    const button = screen.getByRole("button", { name: "Create" });
    expect(screen.getByTestId("spot")).toContainElement(button);
    expect(screen.getByTestId("list")).not.toContainElement(button);
    expect(button.parentElement).toHaveClass(...uiFloatingActionPosition.split(" "));
    expect(button).toHaveClass(uiFloatingActionTrim);
  });

  it("runs its action when pressed", async () => {
    const onClick = vi.fn();
    render(<Harness onClick={onClick} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Create" }));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
