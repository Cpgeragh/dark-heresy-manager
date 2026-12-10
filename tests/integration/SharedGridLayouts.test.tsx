// tests/integration/SharedGridLayouts.test.tsx
// The three-part rows, the segmented tab columns and the power stat chips each take their layout
// from one shared piece. jsdom cannot measure widths, so these tests read the classes and styles.
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

const removeToastMock = vi.fn();
vi.mock("../../src/components/Toast/ToastContext", async () => {
  const actual = await vi.importActual<typeof import("../../src/components/Toast/ToastContext")>(
    "../../src/components/Toast/ToastContext"
  );
  return { ...actual, useToast: () => ({ removeToast: removeToastMock }) };
});

import { AppHeaderShell } from "../../src/components/AppHeaderShell";
import { ToastItem } from "../../src/components/Toast/ToastItem";
import { PowerCard } from "../../src/pages/CharacterSheet/PsychicTab/PowerCard";
import { CenteredTitleHeader } from "../../src/ui/CenteredTitleHeader";
import { SegmentedTabs } from "../../src/ui/SegmentedTabs";
import { TitleToolbar } from "../../src/ui/TitleToolbar";
import { uiEqualColumns } from "../../src/ui/styles/segmentedTabStyles";
import { uiChipRow, uiDividerBottom, uiThreePartRow } from "../../src/ui/styles/editableStyles";
import { uiTitleBarBottomPadding } from "../../src/ui/styles/paddingStyles";
import { uiInlineRowEnd } from "../../src/ui/styles/editableStyles";

const oldWidths = /2rem_1fr_2rem|2rem_minmax|2\.75rem|4\.25rem|\[1fr_auto_1fr\]/;

describe("the shared three-part row", () => {
  it("is the layout of the pop-up header", () => {
    render(<CenteredTitleHeader title="Pop-up" />);

    const row = screen.getByText("Pop-up").parentElement!;
    expect(row).toHaveClass(...uiThreePartRow.split(" "));
    expect(row.className).not.toMatch(oldWidths);
  });

  it("is the layout of the page toolbar", () => {
    render(<TitleToolbar title="Toolbar" />);

    const row = screen.getByText("Toolbar").parentElement!;
    expect(row).toHaveClass(
      ...uiThreePartRow.split(" "),
      ...uiDividerBottom.split(" "),
      uiTitleBarBottomPadding
    );
    expect(row).not.toHaveClass("p-2");
    expect(row.className).not.toMatch(oldWidths);
  });

  it("is the layout of the app header", () => {
    render(<AppHeaderShell left={<span>Left</span>} right={<span>Right</span>} />);

    const row = screen.getByText("Dark Heresy Manager").parentElement!.parentElement!;
    expect(row).toHaveClass(...uiThreePartRow.split(" "), "mx-auto", "max-w-7xl");
    expect(row.className).not.toMatch(oldWidths);
  });

  it.each([
    ["without a copy button", undefined],
    ["with a copy button", "copy me"],
  ])("is the layout of a toast %s", (_label, copyText) => {
    render(<ToastItem toast={{ id: "t1", message: "Saved.", type: "success", copyText }} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveClass(...uiThreePartRow.split(" "), "gap-3");
    expect(alert.className).not.toMatch(oldWidths);
  });
});

describe("the segmented tab columns", () => {
  it.each([
    [0, "repeat(1, minmax(0, 1fr))"],
    [1, "repeat(1, minmax(0, 1fr))"],
    [3, "repeat(3, minmax(0, 1fr))"],
    [5, "repeat(5, minmax(0, 1fr))"],
  ])("gives %i tabs the style %s", (count, columns) => {
    expect(uiEqualColumns(count)).toEqual({ gridTemplateColumns: columns });
  });

  it("sets the columns of the tab list from the number of tabs", () => {
    render(
      <SegmentedTabs
        id="demo"
        ariaLabel="Demo tabs"
        value="a"
        onChange={() => undefined}
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
          { value: "c", label: "C" },
        ]}
      />
    );

    expect(screen.getByRole("tablist", { name: "Demo tabs" })).toHaveStyle({
      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    });
  });
});

describe("the power stat chips", () => {
  it("sit in the shared chip row at every width", () => {
    render(
      <PowerCard
        power={{
          id: "p1",
          name: "Smite",
          known: true,
          threshold: "5",
          focusTime: "Half Action",
          range: "10m",
          sustained: "No",
        }}
        editable={false}
        onRemove={() => undefined}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /^Expand Smite details$/ }));

    const row = screen.getByText("PT").closest("div.flex")!.parentElement!;
    expect(row).toHaveClass(...uiChipRow.split(" "));
    expect(row.className).not.toMatch(/grid|clamp|lg:flex/);
    expect(row).toContainElement(screen.getByText("Sustained"));
  });
});

describe("the right-aligned rows", () => {
  it("are the shared right-end row in the app header and page toolbar", () => {
    render(
      <>
        <AppHeaderShell left={<span>Left</span>} right={<span>Header end</span>} />
        <TitleToolbar title="Toolbar" right={<span>Toolbar end</span>} />
      </>
    );

    for (const text of ["Header end", "Toolbar end"]) {
      const row = screen.getByText(text).parentElement;
      expect(row?.className).toBe(uiInlineRowEnd);
      expect(row).not.toHaveClass("flex-wrap");
    }
  });

  it("is the shared right-end row for the toast buttons", () => {
    render(<ToastItem toast={{ id: "t1", message: "Saved.", type: "success" }} />);

    const row = screen.getByRole("button", { name: "Dismiss notification" }).parentElement;
    expect(row?.className).toBe(uiInlineRowEnd);
  });
});
