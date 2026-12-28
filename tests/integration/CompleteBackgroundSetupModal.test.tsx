import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CharacterHeader, TalentsAndTraitsBlock } from "../../src/types/Character";
import { CompleteBackgroundSetupModal } from "../../src/pages/CharacterSheet/BackgroundTab/CompleteBackgroundSetupModal";
import { uiRoundedDividedEntry } from "../../src/ui/styles/editableStyles";
import { uiWidthLarge } from "../../src/ui/styles/widthStyles";

function modalProps(
  overrides: {
    header?: CharacterHeader;
    talents?: TalentsAndTraitsBlock;
    editable?: boolean;
  } = {}
) {
  return {
    header: overrides.header ?? { characterName: "Brother Corvus" },
    talents: overrides.talents ?? { homeworld: "", talents: [], traits: [] },
    editable: overrides.editable ?? true,
    experience: { total: 0, spent: 0, ranks: [] },
    insanity: { points: 0, disorders: [] },
    onUpdateCharacter: vi.fn(),
    onReturnToDashboard: vi.fn(),
    onComplete: vi.fn(),
  };
}

describe("CompleteBackgroundSetupModal", () => {
  it("requires Homeworld, Career, and the automatically assigned Rank before continuing", async () => {
    const user = userEvent.setup();
    const incomplete = modalProps();
    const view = render(<CompleteBackgroundSetupModal {...incomplete} />);

    expect(screen.getByRole("dialog", { name: "Complete Background" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Select Rank" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Select Homeworld" })).toHaveClass(
      ...uiRoundedDividedEntry.split(" ")
    );

    const complete = modalProps({
      header: { characterName: "Brother Corvus", career: "Arbitrator", rank: "Trooper" },
      talents: { homeworld: "hive-world", talents: [], traits: [] },
    });
    view.rerender(<CompleteBackgroundSetupModal {...complete} />);

    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(complete.onComplete).toHaveBeenCalledOnce();
  });

  it("offers the Rank 1 Advance Scheme in setup after saving an eligible Career", async () => {
    const user = userEvent.setup();
    const props = modalProps({ talents: { homeworld: "hive-world", talents: [], traits: [] } });
    props.onUpdateCharacter.mockResolvedValue(true);
    const view = render(<CompleteBackgroundSetupModal {...props} />);

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(screen.getByRole("button", { name: "Scum" }));
    const header = { ...props.header, career: "Scum", rank: "Dreg" };
    expect(props.onUpdateCharacter).toHaveBeenCalledWith(expect.objectContaining({ header }));
    view.rerender(<CompleteBackgroundSetupModal {...props} header={header} />);

    const picker = within(await screen.findByRole("dialog", { name: "Advance Scheme" }));
    expect(picker.getByRole("button", { name: "Dreg" })).toHaveAttribute("aria-pressed", "true");
    await user.click(picker.getByRole("button", { name: "Reclamator" }));
    const experience = {
      ...props.experience,
      alternateRanks: [{ alternateRankId: "reclamator", replacedRankId: "dreg", takenAtTier: 1 }],
    };
    expect(props.onUpdateCharacter).toHaveBeenLastCalledWith({ experience });
    view.rerender(<CompleteBackgroundSetupModal {...props} header={header} experience={experience} />);

    const rank = screen.getByRole("button", { name: "Change Advance Scheme" });
    expect(rank).toHaveTextContent("Reclamator");
    expect(rank).toHaveTextContent("0–499 XP");
    expect(screen.queryByText("Dreg")).not.toBeInTheDocument();
    await user.click(rank);
    expect(
      within(screen.getByRole("dialog", { name: "Advance Scheme" })).getByRole("button", {
        name: "Reclamator",
      })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("is a large pop-up", () => {
    render(<CompleteBackgroundSetupModal {...modalProps()} />);

    const dialog = screen.getByRole("dialog", { name: "Complete Background" });
    expect(dialog).toHaveClass(...uiWidthLarge.split(" "));
    expect(dialog).not.toHaveClass("max-w-2xl");
  });

  it("provides an explicit dashboard exit", async () => {
    const user = userEvent.setup();
    const props = modalProps();
    render(<CompleteBackgroundSetupModal {...props} />);

    await user.click(screen.getByRole("button", { name: "Return" }));
    expect(props.onReturnToDashboard).toHaveBeenCalledOnce();
  });

  it("cannot be dismissed with Escape", () => {
    const props = modalProps();
    render(<CompleteBackgroundSetupModal {...props} />);
    const dialog = screen.getByRole("dialog", { name: "Complete Background" });
    const cancelEvent = new Event("cancel", { bubbles: true, cancelable: true });

    fireEvent(dialog, cancelEvent);

    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(dialog).toHaveAttribute("open");
  });

  it("explains when character editing is disabled", () => {
    render(<CompleteBackgroundSetupModal {...modalProps({ editable: false })} />);

    expect(
      screen.getByText("The DM must enable character editing before you can complete this setup.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });
});
