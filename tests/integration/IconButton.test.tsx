import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddButton } from "../../src/ui/buttons/AddButton";
import { ExportButton } from "../../src/ui/buttons/ExportButton";
import { RemoveButton } from "../../src/ui/buttons/RemoveButton";
import { RestoreButton } from "../../src/ui/buttons/RestoreButton";
import { EditButton } from "../../src/ui/buttons/EditButton";
import { ManageDevicesButton } from "../../src/ui/buttons/ManageDevicesButton";
import { ViewButton } from "../../src/ui/buttons/ViewButton";
import {
  uiIconButtonBorderless,
  uiIconButtonIconSize,
  uiPrimaryActionButton,
  uiPrimaryActionButtonCompact,
} from "../../src/ui/styles/buttonStyles";
import { uiIconSize } from "../../src/ui/styles/iconStyles";

describe("icon buttons", () => {
  it("shows the icon and runs onClick when idle", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<EditButton label="Edit name" onClick={onClick} />);

    const button = screen.getByRole("button", { name: "Edit name" });
    expect(button.querySelector("svg")).not.toBeNull();
    await user.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("draws Export, Restore and Delete Chat as icon buttons at the normal icon size", () => {
    render(
      <>
        <ExportButton label="Export Chat" />
        <RestoreButton label="Restore Chat" />
        <RemoveButton label="Delete Chat" />
      </>
    );

    for (const name of ["Export Chat", "Restore Chat", "Delete Chat"]) {
      const button = screen.getByRole("button", { name });
      expect(button.querySelector("svg")).toHaveClass(...uiIconButtonIconSize.md.split(" "));
      expect(button).toHaveClass(...uiIconButtonBorderless.split(" "));
    }
  });

  it("has no red outline of its own, only the transparent one that keeps its size", () => {
    render(<EditButton label="Edit name" />);

    const button = screen.getByRole("button", { name: "Edit name" });
    expect(button.className).not.toContain("border-red");
    expect(button).toHaveClass("border", "!border-transparent");
  });

  it("keeps the compact size one step smaller than the normal one", () => {
    render(
      <>
        <EditButton label="Normal" />
        <EditButton label="Compact" size="sm" />
      </>
    );

    expect(screen.getByRole("button", { name: "Normal" })).toHaveClass("p-1.5");
    expect(screen.getByRole("button", { name: "Compact" })).toHaveClass("p-1");
  });

  it("takes the main action look only when it is primary, with a larger icon", () => {
    const { rerender } = render(<AddButton label="Add item" primary />);
    const primary = screen.getByRole("button", { name: "Add item" });
    expect(primary).toHaveClass(...uiPrimaryActionButton.split(" "));
    expect(primary).not.toHaveClass("[&>svg]:scale-[1.166667]");
    expect(primary.querySelector("svg")).toHaveClass(...uiIconSize.px24.split(" "));

    rerender(<AddButton label="Add item" />);
    const plain = screen.getByRole("button", { name: "Add item" });
    expect(plain).not.toHaveClass("primary-action-corners");
    expect(plain.querySelector("svg")).toHaveClass(...uiIconButtonIconSize.md.split(" "));
  });

  it("gives the View button the same main action look as the Add button", () => {
    render(
      <>
        <AddButton label="Add item" primary />
        <ViewButton label="View items" primary />
      </>
    );

    expect(screen.getByRole("button", { name: "View items" })).toHaveClass(
      ...uiPrimaryActionButton.split(" ")
    );
    expect(screen.getByRole("button", { name: "View items" }).querySelector("svg")).toHaveClass(
      ...uiIconSize.px24.split(" ")
    );
  });

  it("gives compact primary Add and View buttons shared corners and a 21px icon", () => {
    render(
      <>
        <AddButton label="Add item" primary size="sm" />
        <ViewButton label="View items" primary size="sm" />
      </>
    );

    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveClass(...uiPrimaryActionButtonCompact.split(" "));
      expect(button).toHaveClass("h-9", "w-9", "primary-action-corners");
      expect(button).not.toHaveClass("h-11", "w-11");
      expect(button.querySelector("svg")).toHaveClass(...uiIconSize.px21.split(" "));
    }
  });

  it("keeps the main action look while disabled, dimmed like any disabled button", () => {
    render(<ViewButton label="View items" primary disabled />);

    const button = screen.getByRole("button", { name: "View items" });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("primary-action-corners", "disabled:opacity-50");
  });

  it("uses borderless icons for regular and compact actions by default", () => {
    render(
      <>
        <EditButton label="Edit Display Name" />
        <ViewButton label="Reveal Account Recovery Code" />
        <ManageDevicesButton label="Manage Devices" />
        <RemoveButton label="Delete Account" />
        <AddButton label="Add item" size="sm" />
      </>
    );

    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveClass(...uiIconButtonBorderless.split(" "));
    }
    expect(screen.getByRole("button", { name: "Add item" })).toHaveClass("p-1");
  });

  it("swaps the icon for a spinner, marks itself busy and ignores clicks while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ViewButton label="Reveal code" loading onClick={onClick} />);

    const button = screen.getByRole("button", { name: "Reveal code" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
    expect(button.querySelector("svg")).toBeNull();
    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it("shows a spinner while a promise-returning click is pending, then recovers", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onClick = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    render(<EditButton label="Edit name" onClick={onClick} />);

    await user.click(screen.getByRole("button", { name: "Edit name" }));
    const button = screen.getByRole("button", { name: "Edit name" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
    expect(button.querySelector("svg")).toBeNull();
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    const recovered = screen.getByRole("button", { name: "Edit name" });
    expect(recovered).not.toHaveAttribute("aria-busy");
    expect(recovered.querySelector("svg")).not.toBeNull();
  });

  it("does not go busy when the click handler returns nothing", async () => {
    const user = userEvent.setup();
    render(<EditButton label="Edit name" onClick={() => undefined} />);

    await user.click(screen.getByRole("button", { name: "Edit name" }));

    expect(screen.getByRole("button", { name: "Edit name" })).not.toHaveAttribute("aria-busy");
  });
});
