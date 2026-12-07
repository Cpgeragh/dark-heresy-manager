import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { CardSection } from "../../src/ui/CardSection";
import { uiSectionBreak } from "../../src/ui/styles/editableStyles";

function renderSection(onAdd = () => {}) {
  return render(
    <CardSection title="Ammo" action={<button onClick={onAdd}>Add Ammo</button>}>
      <p>Charge Pack</p>
    </CardSection>
  );
}

describe("CardSection", () => {
  it("starts closed, with its title and nothing under it", () => {
    renderSection();

    const toggle = screen.getByRole("button", { name: "Ammo" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Charge Pack")).not.toBeInTheDocument();
  });

  it("opens and closes on its own title", async () => {
    const user = userEvent.setup();
    renderSection();
    const toggle = screen.getByRole("button", { name: "Ammo" });

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Charge Pack")).toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Charge Pack")).not.toBeInTheDocument();
  });

  it("keeps its own button in reach while it is closed, without opening it", async () => {
    const onAdd = vi.fn();
    renderSection(onAdd);

    await userEvent.setup().click(screen.getByRole("button", { name: "Add Ammo" }));

    expect(onAdd).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Ammo" })).toHaveAttribute("aria-expanded", "false");
  });

  it("opens each section separately from the others", async () => {
    const user = userEvent.setup();
    render(
      <>
        <CardSection title="Ammo">
          <p>Ammo list</p>
        </CardSection>
        <CardSection title="Upgrades">
          <p>Upgrade list</p>
        </CardSection>
      </>
    );

    await user.click(screen.getByRole("button", { name: "Upgrades" }));

    expect(screen.getByText("Upgrade list")).toBeInTheDocument();
    expect(screen.queryByText("Ammo list")).not.toBeInTheDocument();
  });

  it("parts itself from what is above it with the brighter line", () => {
    const { container } = renderSection();

    expect(container.firstElementChild).toHaveClass(...uiSectionBreak.split(" "));
  });
});
