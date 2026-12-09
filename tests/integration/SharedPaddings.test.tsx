import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { AppHeaderShell } from "../../src/components/AppHeaderShell";
import { UnreadBadge } from "../../src/components/chat/UnreadBadge";
import { EntryCell } from "../../src/ui/EntryCell";
import { StatChip } from "../../src/ui/chips/StatChip";
import { PickerEmptyMessage } from "../../src/ui/pickers/PickerModal";
import { SegmentedTabs } from "../../src/ui/SegmentedTabs";
import { uiButtonSizes } from "../../src/ui/styles/buttonStyles";
import {
  uiInsetY,
  uiMessageBlock,
  uiPageGutter,
  uiTabButtonPadding,
  uiTabButtonPaddingCompact,
  uiTinyBoxPadding,
} from "../../src/ui/styles/paddingStyles";
import { uiTextSizeSmall } from "../../src/ui/styles/textSizeStyles";

const has = (value: string) => value.split(" ");

function bar(labels: string[]) {
  render(
    <SegmentedTabs
      id="demo"
      ariaLabel="Demo"
      value={labels[0]}
      onChange={vi.fn()}
      options={labels.map((label) => ({ value: label, label }))}
    />
  );
}

describe("shared paddings on the screens that use them", () => {
  it("gives the top bar the shared vertical inset and page gutter", () => {
    const { container } = render(<AppHeaderShell />);
    const row = container.querySelector(`.${uiInsetY}`);

    expect(row).toHaveClass(...has(uiPageGutter));
  });

  it("draws the unread badge and the normal stat box with the tiny box padding", () => {
    const { container: badge } = render(<UnreadBadge count={3} />);
    const { container: stat } = render(<StatChip label="Total" value={3} />);

    expect(badge.firstElementChild).toHaveClass(...has(uiTinyBoxPadding));
    expect(stat.firstElementChild).toHaveClass(...has(uiTinyBoxPadding));
    expect(badge.firstElementChild?.className).not.toMatch(/(?:^|\s)lg:px-/);
  });

  it("gives the extra small button the same tiny padding", () => {
    expect(uiButtonSizes.xs).toContain(uiTinyBoxPadding);
  });

  it("draws a bar of three tabs with the compact padding and the small text, like a bar of four", () => {
    bar(["One", "Two", "Three"]);
    const three = screen.getByRole("tab", { name: "One" });
    expect(three).toHaveClass(...has(uiTabButtonPaddingCompact), uiTextSizeSmall);
    expect(three.className).not.toMatch(/(?:^|\s)lg:p[xy]-/);
  });

  it("gives a bar of two tabs the wider tab padding with the small text", () => {
    bar(["One", "Two"]);

    expect(screen.getByRole("tab", { name: "One" })).toHaveClass(
      ...has(uiTabButtonPadding),
      uiTextSizeSmall
    );
  });

  it("gives every bar the same height above and below the label", () => {
    bar(["One", "Two"]);
    bar(["Three", "Four", "Five"]);

    expect(screen.getByRole("tab", { name: "One" })).toHaveClass("py-2", "sm:py-3");
    expect(screen.getByRole("tab", { name: "Three" })).toHaveClass("py-2", "sm:py-3");
  });

  it("leaves no side padding of its own on an entry cell", () => {
    const { container } = render(<EntryCell>Text</EntryCell>);

    expect(container.firstElementChild?.className).not.toMatch(/(?:^|\s)px-/);
  });

  it("gives the picker's empty message the page gutter beside its own block room", () => {
    render(<PickerEmptyMessage />);

    expect(screen.getByText("No matches.")).toHaveClass(
      ...has(uiMessageBlock),
      ...has(uiPageGutter)
    );
  });
});
