import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { SwipeTabPanel } from "../../src/ui/SwipeTabPanel";
import { uiSwipeableTabPanel } from "../../src/ui/styles/segmentedTabStyles";

function renderPanels(showOnLarge?: boolean) {
  return render(
    <>
      <SwipeTabPanel
        groupId="demo"
        value="first"
        active
        transitionClass="opacity-100"
        showOnLarge={showOnLarge}
        className="gap-3"
      >
        First list
      </SwipeTabPanel>
      <SwipeTabPanel
        groupId="demo"
        value="second"
        active={false}
        transitionClass="opacity-100"
        showOnLarge={showOnLarge}
      >
        Second list
      </SwipeTabPanel>
    </>
  );
}

describe("SwipeTabPanel", () => {
  it("keeps every panel built and links each one to its tab", () => {
    renderPanels();

    expect(screen.getByText("First list")).toHaveAttribute("id", "demo-first-panel");
    expect(screen.getByText("First list")).toHaveAttribute("aria-labelledby", "demo-first-tab");
    expect(screen.getByText("Second list")).toHaveAttribute("id", "demo-second-panel");
    expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(2);
  });

  it("gives the active panel the shared swipe class and the caller's layout class", () => {
    renderPanels();

    const active = screen.getByText("First list");
    for (const name of uiSwipeableTabPanel.split(" ")) expect(active).toHaveClass(name);
    expect(active).toHaveClass("gap-3", "opacity-100");
    expect(active).not.toHaveClass("hidden");
  });

  it("hides an inactive panel on every screen size by default", () => {
    renderPanels();

    expect(screen.getByText("Second list")).toHaveClass("hidden");
    expect(screen.getByText("Second list")).not.toHaveClass("lg:block");
  });

  it("keeps an inactive panel visible on large screens when asked", () => {
    renderPanels(true);

    expect(screen.getByText("Second list")).toHaveClass("hidden", "lg:block");
  });

  it("can draw a section element", () => {
    render(
      <SwipeTabPanel as="section" groupId="demo" value="only" active transitionClass="">
        Only list
      </SwipeTabPanel>
    );

    expect(screen.getByText("Only list").tagName).toBe("SECTION");
  });
});
