// tests/integration/useSwipeableTabs.test.tsx
//
// Where a swipe has to start for the shared swipe hook to change tab. jsdom lays nothing out, so
// the swipe area is given a position from 100 to 300 pixels down the screen.
import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { useState } from "react";

import { useSwipeableTabs } from "../../src/hooks/useSwipeableTabs";
import { swipeLeft } from "../utils/swipe";

const GROUPS = ["first", "second"] as const;

function Harness({ toScreenBottom }: { toScreenBottom?: boolean }) {
  const [active, setActive] = useState<(typeof GROUPS)[number]>("first");
  const { containerRef } = useSwipeableTabs(GROUPS, active, setActive, { toScreenBottom });
  return (
    <div data-testid="page">
      <div
        ref={(element) => {
          if (element) {
            element.getBoundingClientRect = () => ({ top: 100, bottom: 300 }) as DOMRect;
          }
          containerRef(element);
        }}
      >
        <span>Inside the list</span>
      </div>
      <output>{active}</output>
    </div>
  );
}

const shown = () => screen.getByRole("status").textContent;

/** Something laid over the page, as a pop-up or menu is: not part of the list or the page under it. */
function layOver() {
  const cover = document.createElement("div");
  cover.dataset.testid = "cover";
  document.body.appendChild(cover);
  return cover;
}

afterEach(() => {
  document.querySelectorAll('[data-testid="cover"]').forEach((node) => node.remove());
});

describe("useSwipeableTabs: where a swipe counts", () => {
  it("changes tab for a swipe on the list", () => {
    render(<Harness />);
    swipeLeft(screen.getByText("Inside the list"), 200);
    expect(shown()).toBe("second");
  });

  it("changes tab for a swipe on the bare page around the list", () => {
    render(<Harness />);
    swipeLeft(screen.getByTestId("page"), 200);
    expect(shown()).toBe("second");
  });

  it("ignores a swipe on anything laid over the page", () => {
    render(<Harness />);
    swipeLeft(layOver(), 200);
    expect(shown()).toBe("first");
  });

  it("ignores a swipe below the list unless it reaches the bottom of the screen", () => {
    render(<Harness />);
    swipeLeft(document.body, 600);
    expect(shown()).toBe("first");
  });

  it("takes a swipe below the list when it reaches the bottom of the screen", () => {
    render(<Harness toScreenBottom />);
    swipeLeft(document.body, 600);
    expect(shown()).toBe("second");
  });

  it("still ignores a swipe above the list when it reaches the bottom of the screen", () => {
    render(<Harness toScreenBottom />);
    swipeLeft(document.body, 50);
    expect(shown()).toBe("first");
  });

  it("still ignores a swipe on something laid over the lower part of the screen", () => {
    render(<Harness toScreenBottom />);
    swipeLeft(layOver(), 600);
    expect(shown()).toBe("first");
  });

  it("ignores a short sideways movement", () => {
    render(<Harness />);
    const target = screen.getByText("Inside the list");
    fireEvent.touchStart(target, { touches: [{ clientX: 200, clientY: 200 }] });
    fireEvent.touchMove(target, { touches: [{ clientX: 170, clientY: 200 }] });
    fireEvent.touchEnd(target, { changedTouches: [{ clientX: 170, clientY: 200 }] });
    expect(shown()).toBe("first");
  });
});
