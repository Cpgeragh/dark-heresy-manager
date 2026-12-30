// tests/integration/PickerModal.test.tsx
import { describe, it, expect, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { PickerModal } from "../../src/ui/pickers/PickerModal";
import { PickerCard } from "../../src/ui/pickers/PickerCard";
import { colourBorderControl } from "../../src/ui/styles/colourTokens";
import { uiFocusRing } from "../../src/ui/styles/buttonStyles";
import { uiDividerTop, uiPanelEdgePadding } from "../../src/ui/styles/editableStyles";
import { uiPageGutter, uiPopupHeaderLineGap } from "../../src/ui/styles/paddingStyles";

function setup(overrides: Partial<React.ComponentProps<typeof PickerModal>> = {}) {
  const onClose = vi.fn();
  const onQueryChange = vi.fn();
  render(
    <PickerModal
      title="Add Item"
      query=""
      onQueryChange={onQueryChange}
      onClose={onClose}
      isEmpty={false}
      {...overrides}
    >
      <div data-testid="row">A Row</div>
    </PickerModal>
  );
  return { onClose, onQueryChange };
}

describe("PickerModal", () => {
  it("renders the title and children", () => {
    setup();
    expect(screen.getByText("Add Item")).toBeInTheDocument();
    expect(screen.getByTestId("row")).toBeInTheDocument();
  });

  it("balances the search spacing, insets its divider and reports query changes", async () => {
    const user = userEvent.setup();
    const { onQueryChange } = setup();
    const search = screen.getByRole("searchbox");
    expect(search).toHaveClass(colourBorderControl, ...uiFocusRing.split(" "));
    const searchRow = search.parentElement;
    expect(searchRow).toHaveClass(...uiPageGutter.split(" "), uiPopupHeaderLineGap);
    expect(searchRow?.previousElementSibling).toHaveClass(uiPopupHeaderLineGap);
    const divider = searchRow?.nextElementSibling;
    expect(divider).toHaveClass(...uiPageGutter.split(" "));
    expect(divider?.firstElementChild).toHaveClass(...uiDividerTop.split(" "));

    await user.type(search, "las");
    expect(onQueryChange).toHaveBeenCalled();
  });

  it("shows the empty message when isEmpty is true", () => {
    setup({ isEmpty: true, emptyMessage: "Nothing here." });
    expect(screen.getByText("Nothing here.")).toBeInTheDocument();
  });

  it("fires onClose from the close button", async () => {
    const user = userEvent.setup();
    const { onClose } = setup();
    await user.click(screen.getByLabelText("Close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows only a Back button when it returns to an earlier step", async () => {
    const user = userEvent.setup();
    const { onClose } = setup({ backNavigation: true });

    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows a Close button and no Back button by default", () => {
    setup();

    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });

  it("draws the footer line inset by the page gutter, above the edge padded footer", () => {
    setup({ footer: <button>Add custom</button> });

    const footer = screen.getByText("Add custom").parentElement as HTMLElement;
    expect(footer).toHaveClass(...uiPanelEdgePadding.split(" "));
    const lineBox = footer.previousElementSibling as HTMLElement;
    expect(lineBox).toHaveClass(uiPageGutter);
    expect(lineBox.firstElementChild).toHaveClass(...uiDividerTop.split(" "));
  });

  it("adds the caller's own footer padding to the edge padding", () => {
    setup({ footer: <button>Add custom</button>, footerClassName: "py-6" });

    expect(screen.getByText("Add custom").parentElement).toHaveClass(
      ...uiPanelEdgePadding.split(" "),
      "py-6"
    );
  });

  it("closes on backdrop click but not when clicking inside the panel", async () => {
    const user = userEvent.setup();
    const { onClose } = setup();
    await user.click(screen.getByTestId("row")); // inside → stopPropagation
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("dialog", { name: "Add Item" })); // backdrop
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hides search when hideSearch is set and renders filterRow/footer", () => {
    setup({
      hideSearch: true,
      filterRow: <span>Filter Chips</span>,
      footer: <button>Add custom</button>,
    });
    expect(screen.queryByPlaceholderText("Search…")).not.toBeInTheDocument();
    const filter = screen.getByText("Filter Chips");
    expect(filter.parentElement?.nextElementSibling).toHaveClass(...uiPageGutter.split(" "));
    expect(screen.getByText("Add custom")).toBeInTheDocument();
  });

  it("gives interactive picker cards visible pressed feedback", () => {
    const { rerender } = render(<PickerCard name="Interactive card" onSelect={() => undefined} />);
    expect(screen.getByRole("button", { name: "Interactive card" })).toHaveClass(
      "active:scale-press",
      "focus-visible:ring-red-500"
    );
    expect(screen.getByRole("button", { name: "Interactive card" })).not.toHaveClass(
      "active:!border-red-400",
      "active:!bg-slate-700",
      "active:ring-1"
    );

    rerender(<PickerCard name="Read-only card" />);
    expect(screen.queryByRole("button", { name: "Read-only card" })).not.toBeInTheDocument();
  });

  it("does not treat every enabled button in a picker as a selectable card", () => {
    setup({
      filterRow: <button type="button">Bespoke filter</button>,
      footer: (
        <button type="button" disabled>
          Disabled action
        </button>
      ),
    });

    expect(screen.getByRole("dialog", { name: "Add Item" }).className).not.toContain(
      "button:enabled"
    );
    expect(screen.getByRole("button", { name: "Bespoke filter" })).not.toHaveClass(
      "active:scale-press"
    );
  });

  it("records and restores a supplied scroll position", () => {
    const scrollPositionRef = { current: 75 };
    setup({ scrollPositionRef });

    let scrollContainer = screen.getByTestId("row").parentElement as HTMLElement;
    expect(scrollContainer).toHaveClass("overflow-y-auto");
    expect(scrollContainer.scrollTop).toBe(75);

    scrollContainer.scrollTop = 190;
    fireEvent.scroll(scrollContainer);
    expect(scrollPositionRef.current).toBe(190);

    cleanup();
    setup({ scrollPositionRef });
    scrollContainer = screen.getByTestId("row").parentElement as HTMLElement;
    expect(scrollContainer.scrollTop).toBe(190);
  });
});
