import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddButton } from "../../src/ui/buttons/AddButton";
import { EditButton } from "../../src/ui/buttons/EditButton";
import { ViewButton } from "../../src/ui/buttons/ViewButton";
import { colourGlowRed } from "../../src/ui/styles/colourTokens";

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

  it("glows in the colour it is given, and not otherwise", () => {
    const { rerender } = render(<AddButton label="Add item" glow="red" />);
    expect(screen.getByRole("button", { name: "Add item" })).toHaveClass(colourGlowRed);

    rerender(<AddButton label="Add item" />);
    expect(screen.getByRole("button", { name: "Add item" })).not.toHaveClass(colourGlowRed);
  });

  it("drops the glow while disabled or busy", () => {
    const { rerender } = render(<ViewButton label="View items" glow="red" disabled />);
    expect(screen.getByRole("button", { name: "View items" })).not.toHaveClass(colourGlowRed);

    rerender(<ViewButton label="View items" glow="red" loading />);
    expect(screen.getByRole("button", { name: "View items" })).not.toHaveClass(colourGlowRed);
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
