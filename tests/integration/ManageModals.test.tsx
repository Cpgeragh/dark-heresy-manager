import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { DeleteConfirmModal } from "../../src/ui/modals/DeleteConfirmModal";
import { ManageActionRow } from "../../src/ui/modals/ManageActionRow";
import { ManageModal } from "../../src/ui/modals/ManageModal";
import {
  uiDividedRowList,
  uiManageList,
  uiRoundedDividedEntry,
  uiSplitRow,
} from "../../src/ui/styles/editableStyles";
import { uiFieldLabelGap } from "../../src/ui/styles/marginStyles";
import { uiPanelBodyPaddingTop, uiPopupHeaderLineGap } from "../../src/ui/styles/paddingStyles";
import { uiPopupMaxHeight } from "../../src/ui/styles/sizeStyles";
import { uiTextSizeLarge } from "../../src/ui/styles/textSizeStyles";
import { uiWidthMedium } from "../../src/ui/styles/widthStyles";

describe("ManageModal and ManageActionRow", () => {
  it("is a medium window", () => {
    render(
      <ManageModal title="Manage Thing" ariaLabel="Manage Thing window" onClose={vi.fn()}>
        <ManageActionRow label="First Action" info="Does the first thing." />
      </ManageModal>
    );

    const dialog = screen.getByRole("dialog", { name: "Manage Thing window" });
    expect(dialog).toHaveClass(uiWidthMedium, uiPopupMaxHeight);
    expect(dialog).not.toHaveClass("max-w-md");
  });

  it("covers only its own rounded window while it is busy, and blocks what is under it", async () => {
    render(
      <ManageModal title="Manage Thing" ariaLabel="Manage Thing window" onClose={vi.fn()} pending>
        <ManageActionRow label="First Action" info="Does the first thing.">
          <button type="button">Run first</button>
        </ManageActionRow>
      </ManageModal>
    );

    const cover = await screen.findByRole("status", { name: "Loading" });
    expect(cover).toHaveClass("absolute", "inset-0", "rounded-lg");
    expect(cover.parentElement).toBe(screen.getByRole("dialog", { name: "Manage Thing window" }));
    expect(screen.getByText("Run first").closest("[inert]")).not.toBeNull();
  });

  it("separates its rows with the shared list spacing", () => {
    render(
      <ManageModal title="Manage Thing" ariaLabel="Manage Thing window" onClose={vi.fn()}>
        <ManageActionRow label="First Action" info="Does the first thing." />
      </ManageModal>
    );

    const list = screen.getByText("First Action").closest("section")!.parentElement as HTMLElement;
    expect(list).toHaveClass(...uiDividedRowList.split(" "));
    expect(list.parentElement).toHaveClass(uiPopupHeaderLineGap);
    expect(list.parentElement?.parentElement).toHaveClass(...uiManageList.split(" "));
  });

  it("leaves as much room under its last row as under its header line", () => {
    render(
      <ManageModal title="Manage Thing" ariaLabel="Manage Thing window" onClose={vi.fn()}>
        <ManageActionRow label="First Action" info="Does the first thing." />
      </ManageModal>
    );

    const scroller = screen.getByText("First Action").closest("section")!.parentElement
      ?.parentElement?.parentElement as HTMLElement;
    expect(scroller).toHaveClass("pb-4", "lg:pb-5", ...uiPanelBodyPaddingTop.split(" "));
    expect(scroller.firstElementChild).toHaveClass(uiPopupHeaderLineGap);
  });

  it("draws a row as the shared split row, with the label side allowed to shrink", () => {
    render(
      <ManageActionRow label="First Action" info="Does the first thing.">
        <button type="button">Run first</button>
      </ManageActionRow>
    );

    const row = screen.getByText("First Action").closest("section")!;
    expect(row).toHaveClass(...uiSplitRow.split(" "), ...uiRoundedDividedEntry.split(" "));
    expect(row.className).not.toMatch(/grid|gap-3/);
    expect(screen.getByText("First Action").closest("div")).toHaveClass("min-w-0", "flex-1");
    expect(screen.getByRole("button", { name: "Run first" }).parentElement).toHaveClass("shrink-0");
  });

  it("shows a titled window with one row per action, each with an info icon and its button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <ManageModal title="Manage Thing" ariaLabel="Manage Thing window" onClose={onClose}>
        <ManageActionRow label="First Action" info="Does the first thing.">
          <button type="button">Run first</button>
        </ManageActionRow>
        <ManageActionRow
          label="Second Action"
          info="Does the second thing."
          detail={<p>Extra detail</p>}
        >
          <button type="button">Run second</button>
        </ManageActionRow>
      </ManageModal>
    );

    const dialog = await screen.findByRole("dialog", { name: "Manage Thing window" });
    expect(within(dialog).getByText("Manage Thing")).toBeInTheDocument();
    expect(within(dialog).getByText("First Action")).toBeInTheDocument();
    expect(within(dialog).getByText("Second Action")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Show information about First Action" })
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Run first" })).toBeInTheDocument();
    expect(within(dialog).getByText("Extra detail")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("DeleteConfirmModal", () => {
  function renderModal(over: Partial<React.ComponentProps<typeof DeleteConfirmModal>> = {}) {
    const props = {
      title: "Delete Thing",
      message: "This permanently deletes this thing: Vex. This cannot be undone.",
      typedLabel: "Type DELETE to permanently delete this thing",
      ready: true,
      deleting: false,
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
      ...over,
    };
    render(<DeleteConfirmModal {...props} />);
    return props;
  }

  it("says what will be deleted and keeps Delete Permanently disabled until DELETE is typed", async () => {
    const user = userEvent.setup();
    const props = renderModal();

    const dialog = await screen.findByRole("dialog", { name: "Delete Thing" });
    const button = within(dialog).getByRole("button", { name: "Delete Permanently" });
    expect(within(dialog).getByText(props.message)).toBeInTheDocument();
    expect(within(dialog).getByText(props.typedLabel)).toBeInTheDocument();
    expect(button).toBeDisabled();
    expect(button).toHaveClass("bg-red-900/40", "text-red-400");

    await user.type(within(dialog).getByPlaceholderText("DELETE"), "delete");
    expect(button).toBeDisabled();

    await user.clear(within(dialog).getByPlaceholderText("DELETE"));
    await user.type(within(dialog).getByPlaceholderText("DELETE"), "DELETE");
    expect(button).toBeEnabled();

    await user.click(button);
    expect(props.onConfirm).toHaveBeenCalledOnce();
  });

  it("writes the message in the larger size and gives the typed word label the field label gap", async () => {
    const props = renderModal();

    const dialog = await screen.findByRole("dialog", { name: "Delete Thing" });
    expect(within(dialog).getByText(props.message)).toHaveClass(uiTextSizeLarge);
    expect(within(dialog).getByText(props.typedLabel)).toHaveClass(uiFieldLabelGap);
  });

  it("stays disabled while the count is not ready, even with DELETE typed", async () => {
    const user = userEvent.setup();
    renderModal({ ready: false, error: "Unable to check this deletion." });

    const dialog = await screen.findByRole("dialog", { name: "Delete Thing" });
    await user.type(within(dialog).getByPlaceholderText("DELETE"), "DELETE");

    expect(within(dialog).getByText("Unable to check this deletion.")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Delete Permanently" })).toBeDisabled();
  });

  it("calls onCancel from Cancel, and blocks Cancel while deleting", async () => {
    const user = userEvent.setup();
    const props = renderModal();

    const dialog = await screen.findByRole("dialog", { name: "Delete Thing" });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("disables Cancel and the box while deleting", async () => {
    renderModal({ deleting: true });

    const dialog = await screen.findByRole("dialog", { name: "Delete Thing" });

    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(within(dialog).getByPlaceholderText("DELETE")).toBeDisabled();
  });
});
