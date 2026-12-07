// tests/integration/FloatingSpot.test.tsx
import { useContext } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { FloatingSpotContext } from "../../src/context/FloatingSpotContext";
import { FloatingSpot, NoFloating } from "../../src/ui/FloatingSpot";
import { uiFloatingSpotRoom } from "../../src/ui/styles/floatingStyles";

function ShowSpot() {
  const spot = useContext(FloatingSpotContext);
  const text = spot === undefined ? "none offered" : spot === null ? "not allowed" : "offered";
  return <output>{text}</output>;
}

describe("FloatingSpot", () => {
  it("offers the screens inside it an empty place for their floating button", () => {
    const { container } = render(
      <FloatingSpot>
        <ShowSpot />
      </FloatingSpot>
    );

    expect(screen.getByRole("status")).toHaveTextContent("offered");
    const spot = container.lastElementChild as HTMLElement;
    expect(spot).toBeEmptyDOMElement();
    expect(spot).toHaveClass(...uiFloatingSpotRoom.split(" "));
  });

  it("draws the spot after what it holds, outside any list written inside it", () => {
    const { container } = render(
      <FloatingSpot>
        <p>The list</p>
      </FloatingSpot>
    );

    expect(container.firstElementChild).toHaveTextContent("The list");
    expect(container.lastElementChild).toBeEmptyDOMElement();
  });

  it("offers nothing outside it", () => {
    render(<ShowSpot />);

    expect(screen.getByRole("status")).toHaveTextContent("none offered");
  });
});

describe("NoFloating", () => {
  it("stops the screens inside it from floating, even inside a spot", () => {
    render(
      <FloatingSpot>
        <NoFloating>
          <ShowSpot />
        </NoFloating>
      </FloatingSpot>
    );

    expect(screen.getByRole("status")).toHaveTextContent("not allowed");
  });

  it("draws what it holds as it is, with no wrapper of its own", () => {
    const { container } = render(
      <NoFloating>
        <p>Held</p>
      </NoFloating>
    );

    expect(container.children).toHaveLength(1);
    expect(container.firstElementChild?.tagName).toBe("P");
  });
});
