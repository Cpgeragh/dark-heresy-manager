import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { SegmentedTabs } from "../../src/ui/SegmentedTabs";
import {
  colourFillPanel,
  colourHoverTextOnFill,
  colourSegmentedTab,
  colourTextBody,
  colourTextOnFill,
} from "../../src/ui/styles/colourTokens";
import { uiSegmentedTabBar } from "../../src/ui/styles/segmentedTabStyles";

const TONES = Object.keys(colourSegmentedTab) as (keyof typeof colourSegmentedTab)[];

describe("SegmentedTabs", () => {
  it("names six tab colours, each with a fill for the open tab and a hover fill", () => {
    expect(TONES).toEqual(["sky", "rose", "orange", "emerald", "violet", "fuchsia"]);
    for (const tone of TONES) {
      expect(colourSegmentedTab[tone].active).toBe(`bg-${tone}-600/80`);
      expect(colourSegmentedTab[tone].hover).toBe(`hover:bg-${tone}-600/80`);
    }
  });

  it("fills the open tab with its colour and gives the others a hover fill in the same colour", () => {
    render(
      <SegmentedTabs
        id="demo"
        ariaLabel="Demo"
        value="b"
        onChange={() => {}}
        options={TONES.map((tone, index) => ({
          value: String.fromCharCode(97 + index),
          label: `Tab ${tone}`,
          tone,
        }))}
      />
    );

    TONES.forEach((tone, index) => {
      const tab = screen.getByRole("tab", { name: `Tab ${tone}` });
      if (index === 1) {
        expect(tab).toHaveClass(colourSegmentedTab[tone].active, colourTextOnFill);
        expect(tab).toHaveAttribute("aria-selected", "true");
      } else {
        expect(tab).toHaveClass(
          colourFillPanel,
          colourSegmentedTab[tone].hover,
          colourTextBody,
          colourHoverTextOnFill
        );
        expect(tab).not.toHaveClass(colourSegmentedTab[tone].active);
      }
    });
  });

  it("uses the sky colour for a tab with no colour named", () => {
    render(
      <SegmentedTabs
        id="demo"
        ariaLabel="Demo"
        value="a"
        onChange={() => {}}
        options={[
          { value: "a", label: "First" },
          { value: "b", label: "Second" },
        ]}
      />
    );

    expect(screen.getByRole("tab", { name: "First" })).toHaveClass(colourSegmentedTab.sky.active);
  });

  it("draws the bar with its shared gap and margin, with no box", () => {
    render(
      <SegmentedTabs
        id="demo"
        ariaLabel="Demo"
        value="a"
        onChange={() => {}}
        options={[{ value: "a", label: "First" }]}
      />
    );

    const bar = screen.getByRole("tablist");
    expect(bar).toHaveClass(...uiSegmentedTabBar.split(" "));
    expect(bar.className).not.toMatch(/border|rounded/);
  });

  it("changes tab on a click", async () => {
    const onChange = vi.fn();
    render(
      <SegmentedTabs
        id="demo"
        ariaLabel="Demo"
        value="a"
        onChange={onChange}
        options={[
          { value: "a", label: "First" },
          { value: "b", label: "Second" },
        ]}
      />
    );

    await userEvent.setup().click(screen.getByRole("tab", { name: "Second" }));

    expect(onChange).toHaveBeenCalledWith("b");
  });
});
