// tests/integration/useSwipeableTabsSurface.test.tsx
//
// Where a swipe counts for the shared swipe hook: from the top of the swipe area down to the bottom
// of the screen, only level with it for the rank cards, never from a pop-up or menu, and never from
// a layout hidden on this screen size. jsdom lays nothing out, so the area is given a position.
import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { useState } from "react";

import { isTouchOnSwipeSurface, useSwipeableTabs } from "../../src/hooks/useSwipeableTabs";
import { swipeLeft } from "../utils/swipe";

const GROUPS = ["first", "second"] as const;

function Harness({
  keepWithinArea,
  rect = { top: 100, bottom: 300 },
}: {
  keepWithinArea?: boolean;
  rect?: { top: number; bottom: number };
}) {
  const [active, setActive] = useState<(typeof GROUPS)[number]>("first");
  const { containerRef } = useSwipeableTabs(GROUPS, active, setActive, { keepWithinArea });
  return (
    <div data-testid="page">
      <div
        ref={(element) => {
          if (element) element.getBoundingClientRect = () => rect as DOMRect;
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

function layOver() {
  const cover = document.createElement("div");
  cover.dataset.testid = "cover";
  document.body.appendChild(cover);
  return cover;
}

afterEach(() => {
  document.querySelectorAll('[data-testid="cover"]').forEach((node) => node.remove());
});

describe("isTouchOnSwipeSurface", () => {
  it("counts a touch on the swipe area or anything inside it", () => {
    const area = document.createElement("div");
    const inner = document.createElement("button");
    area.appendChild(inner);

    expect(isTouchOnSwipeSurface(area, area)).toBe(true);
    expect(isTouchOnSwipeSurface(area, inner)).toBe(true);
  });

  it("counts a touch on the bare page around the area", () => {
    const page = document.createElement("div");
    const area = document.createElement("div");
    page.appendChild(area);

    expect(isTouchOnSwipeSurface(area, page)).toBe(true);
  });

  it("does not count a touch on something laid over the page", () => {
    const area = document.createElement("div");
    const pop = document.createElement("div");

    expect(isTouchOnSwipeSurface(area, pop)).toBe(false);
  });
});

describe("useSwipeableTabs: the whole screen below the area", () => {
  it("changes tab for a swipe below the area, right down the screen", () => {
    render(<Harness />);
    swipeLeft(document.body, 600);
    expect(shown()).toBe("second");
  });

  it("still ignores a swipe above the area", () => {
    render(<Harness />);
    swipeLeft(document.body, 50);
    expect(shown()).toBe("first");
  });

  it("ignores a swipe on a pop-up laid over the lower part of the screen", () => {
    render(<Harness />);
    swipeLeft(layOver(), 600);
    expect(shown()).toBe("first");
  });
});

describe("useSwipeableTabs: keepWithinArea, for tabs inside a card", () => {
  it("changes tab for a swipe inside the area", () => {
    render(<Harness keepWithinArea />);
    swipeLeft(screen.getByText("Inside the list"), 200);
    expect(shown()).toBe("second");
  });

  it("ignores a swipe below the area", () => {
    render(<Harness keepWithinArea />);
    swipeLeft(document.body, 600);
    expect(shown()).toBe("first");
  });

  it("still ignores a swipe above the area", () => {
    render(<Harness keepWithinArea />);
    swipeLeft(document.body, 50);
    expect(shown()).toBe("first");
  });
});

describe("useSwipeableTabs: a layout hidden on this screen size", () => {
  it("takes no swipes when the area has no height", () => {
    render(<Harness rect={{ top: 0, bottom: 0 }} />);
    swipeLeft(screen.getByTestId("page"), 200);
    expect(shown()).toBe("first");
  });

  it("takes no swipes when the area has no height, even below it", () => {
    render(<Harness rect={{ top: 200, bottom: 200 }} />);
    swipeLeft(document.body, 600);
    expect(shown()).toBe("first");
  });
});
