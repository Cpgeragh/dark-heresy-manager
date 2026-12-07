// tests/integration/ArmourTab.test.tsx
import { beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

import type {
  UseCampaignCustomItemsArgs,
  UseCampaignCustomItemsResult,
} from "../../src/hooks/useCampaignCustomItems";

const useCampaignCustomItemsMock = vi.fn<
  (args: UseCampaignCustomItemsArgs) => UseCampaignCustomItemsResult
>(() => ({ items: [], loading: false, error: null }));
vi.mock("../../src/hooks/useCampaignCustomItems", () => ({
  useCampaignCustomItems: (args: UseCampaignCustomItemsArgs) => useCampaignCustomItemsMock(args),
}));

import { ArmourTab } from "../../src/pages/CharacterSheet/ArmourTab";
import { ToastProvider } from "../../src/components/Toast";
import { uiPrimaryActionButton } from "../../src/ui/styles/buttonStyles";
import { swipeLeft } from "../utils/swipe";
import { openCardSection } from "../utils/entryCard";
import type { WornArmourPiece, CyberneticItem } from "../../src/types/Character";

function piece(over: Partial<WornArmourPiece> = {}): WornArmourPiece {
  return { id: "a1", name: "Flak Jacket", locations: ["body"], ap: 3, worn: true, ...over };
}

function libraryArmour(name: string) {
  return {
    id: "lib-armour",
    campaignId: "test-campaign",
    category: "armour",
    status: "published",
    name,
    creator: { userId: "u1" },
    latestVersionId: "v1",
    latestVersionNumber: 1,
    publishedVersionId: "v1",
    draftVersionId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: { userId: "u1" },
    updatedBy: { userId: "u1" },
    data: { armourKind: "worn", name, locations: ["body"], ap: 2 },
  };
}

function renderTab(props: Partial<React.ComponentProps<typeof ArmourTab>> = {}) {
  const onUpdate = vi.fn();
  render(
    <ToastProvider>
      <ArmourTab
        campaignId="test-campaign"
        characterId="test-char"
        userId="test-user"
        isDM={false}
        armour={[piece()]}
        toughnessBonus={4}
        editable={true}
        onUpdate={onUpdate}
        cybernetics={[] as CyberneticItem[]}
        {...props}
      />
    </ToastProvider>
  );
  return { onUpdate };
}

beforeEach(() => {
  useCampaignCustomItemsMock.mockClear();
  useCampaignCustomItemsMock.mockReturnValue({ items: [], loading: false, error: null });
});

describe("ArmourTab", () => {
  it("enables the custom-item subscription only after a picker opens", () => {
    renderTab({ armour: [] });

    expect(useCampaignCustomItemsMock.mock.lastCall?.[0].enabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Equip Armour" }));

    expect(useCampaignCustomItemsMock.mock.lastCall?.[0].enabled).toBe(true);
  });

  it("renders the location summary and section headers", () => {
    renderTab();
    expect(screen.getByText("Location Summary")).toBeInTheDocument();
    expect(screen.getAllByText("Worn").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Stowed").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Force Fields").length).toBeGreaterThan(0);
  });

  it("renders a worn piece by name", () => {
    renderTab();
    expect(screen.getAllByText("Flak Jacket").length).toBeGreaterThan(0);
  });

  it("reflects the toughness bonus in the summary table", () => {
    renderTab({ toughnessBonus: 4 });
    // TB column shows the bonus for each of the six locations.
    expect(screen.getAllByText("4").length).toBeGreaterThanOrEqual(6);
  });

  it("adds the Natural Armour trait's AP to every location's total", () => {
    renderTab({
      armour: [],
      toughnessBonus: 0,
      traits: [
        { uid: "t1", talentId: "natural-armour", name: "Natural Armour (3)", specialisation: "3" },
      ],
    });
    // Total column: ap(0) + toughnessBonus(0) + bionic(0) + naturalArmourBonus(3) = 3, for all six locations.
    expect(screen.getAllByText("3").length).toBeGreaterThanOrEqual(6);
  });

  it("adds The Flesh is Weak Machine AP to every location and labels its source", () => {
    renderTab({
      armour: [],
      toughnessBonus: 0,
      talents: {
        homeworld: "",
        talents: [
          { uid: "f1", talentId: "the-flesh-is-weak", name: "The Flesh is Weak" },
          { uid: "f2", talentId: "the-flesh-is-weak", name: "The Flesh is Weak" },
        ],
        traits: [],
      },
    });
    expect(screen.getAllByText("2").length).toBeGreaterThanOrEqual(6);
    expect(
      screen.getByRole("button", { name: "Show information about Misc Bonuses" })
    ).toBeInTheDocument();
  });

  it("shows equip/stow add affordances when editable", () => {
    renderTab();
    for (const name of ["Equip Armour", "Stow Armour"]) {
      const button = screen.getByRole("button", { name });
      expect(button.querySelector("svg")).not.toBeNull();
      expect(button).toHaveClass(...uiPrimaryActionButton.split(" "));
    }
  });

  it("shows 'View' instead of add affordances in read-only mode", () => {
    renderTab({ editable: false, armour: [] });
    expect(screen.getAllByRole("button", { name: "View" }).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole("button", { name: "Equip Armour" })).not.toBeInTheDocument();
  });

  it("shows empty states when there is no armour", () => {
    renderTab({ armour: [] });
    expect(screen.getByText("No armour worn.")).toBeInTheDocument();
    expect(screen.getByText("No armour stowed.")).toBeInTheDocument();
    expect(screen.getByText("No force field equipped.")).toBeInTheDocument();
  });

  it("adds an existing library armour piece optimistically", () => {
    useCampaignCustomItemsMock.mockReturnValue({
      items: [libraryArmour("Custom Coat")] as never,
      loading: false,
      error: null,
    });
    const { onUpdate } = renderTab({ armour: [] });

    fireEvent.click(screen.getByRole("button", { name: "Equip Armour" }));
    fireEvent.click(screen.getByRole("button", { name: "Select Custom Coat" }));

    expect(onUpdate).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          name: "Custom Coat",
          worn: true,
          customLibraryId: "lib-armour",
          customLibraryVersionId: "v1",
        }),
      ],
      { optimistic: true }
    );
  });

  it("fits Hexagramatic Wards to compatible armour", () => {
    const armour = [
      piece({
        referenceId: "cr-power-armour",
        name: "Power Armour",
        locations: ["head", "body", "rightArm", "leftArm", "rightLeg", "leftLeg"],
      }),
    ];
    const { onUpdate } = renderTab({ armour });

    fireEvent.click(screen.getAllByRole("button", { name: "Expand Power Armour details" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Add Upgrade" }));
    fireEvent.click(screen.getByText("Hexagramatic Wards"));

    expect(onUpdate).toHaveBeenCalledWith(
      [expect.objectContaining({ upgrades: ["ih-hexagramatic-wards"] })],
      { optimistic: true }
    );
  });

  it("waits for the server when an upgrade is removed from armour", () => {
    const armour = [
      piece({
        referenceId: "cr-power-armour",
        name: "Power Armour",
        locations: ["head", "body", "rightArm", "leftArm", "rightLeg", "leftLeg"],
        upgrades: ["ih-hexagramatic-wards"],
      }),
    ];
    const { onUpdate } = renderTab({ armour });

    fireEvent.click(screen.getAllByRole("button", { name: "Expand Power Armour details" })[0]);
    openCardSection("Upgrades");
    const wardsLabel = screen.getAllByText("Hexagramatic Wards")[0];
    fireEvent.click(wardsLabel.parentElement!.querySelector("button")!);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdate).toHaveBeenCalledWith([expect.objectContaining({ upgrades: [] })]);
  });

  it("asks for an optimistic update when a worn piece is stowed", () => {
    const { onUpdate } = renderTab();

    fireEvent.click(screen.getAllByRole("button", { name: "Stow" })[0]);

    expect(onUpdate).toHaveBeenCalledWith([expect.objectContaining({ id: "a1", worn: false })], {
      optimistic: true,
    });
  });

  it("asks for an optimistic update when a stowed piece is worn", () => {
    const { onUpdate } = renderTab({ armour: [piece({ worn: false })] });

    fireEvent.click(screen.getAllByRole("button", { name: "Wear" })[0]);

    expect(onUpdate).toHaveBeenCalledWith([expect.objectContaining({ id: "a1", worn: true })], {
      optimistic: true,
    });
  });

  it("waits for the server when a piece is removed", () => {
    const { onUpdate } = renderTab();

    fireEvent.click(screen.getAllByRole("button", { name: "Remove Flak Jacket" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdate).toHaveBeenCalledWith([]);
  });

  it("asks for an optimistic update when a force field is deactivated", () => {
    const { onUpdate } = renderTab({
      armour: [
        piece({
          id: "f1",
          name: "Refraction Field",
          locations: [],
          ap: 0,
          isForceField: true,
          protectionRating: 30,
        }),
      ],
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Deactivate" })[0]);

    expect(onUpdate).toHaveBeenCalledWith([expect.objectContaining({ id: "f1", worn: false })], {
      optimistic: true,
    });
  });

  it("asks for an optimistic update when the spare cell count of a force field changes", () => {
    const { onUpdate } = renderTab({
      armour: [
        piece({
          id: "f1",
          name: "Refractor Field",
          referenceId: "ih-refractor-field",
          locations: [],
          ap: 0,
          isForceField: true,
          spareCells: 1,
        }),
      ],
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Expand Refractor Field details" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Increase" })[0]);

    expect(onUpdate).toHaveBeenCalledWith([expect.objectContaining({ id: "f1", spareCells: 2 })], {
      optimistic: true,
    });
  });

  it("waits for the server when Archeotech armour is removed", () => {
    const onUpdateArcheotech = vi.fn();
    renderTab({
      armour: [],
      archeotech: [
        {
          id: "x1",
          name: "Ork Mega Armour",
          type: "Armour",
          ap: 10,
          locations: ["head", "body"],
          equipped: true,
        },
      ],
      onUpdateArcheotech,
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Remove Ork Mega Armour" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdateArcheotech).toHaveBeenCalledWith([]);
  });

  it("keeps the Remove pop-up open when removing a piece is refused", async () => {
    const onUpdate = vi.fn().mockResolvedValue(false);
    renderTab({ onUpdate });

    fireEvent.click(screen.getAllByRole("button", { name: "Remove Flak Jacket" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing an upgrade is refused", async () => {
    const onUpdate = vi.fn().mockResolvedValue(false);
    const armour = [
      piece({
        referenceId: "cr-power-armour",
        name: "Power Armour",
        locations: ["head", "body", "rightArm", "leftArm", "rightLeg", "leftLeg"],
        upgrades: ["ih-hexagramatic-wards"],
      }),
    ];
    renderTab({ armour, onUpdate });

    fireEvent.click(screen.getAllByRole("button", { name: "Expand Power Armour details" })[0]);
    openCardSection("Upgrades");
    const wardsLabel = screen.getAllByText("Hexagramatic Wards")[0];
    fireEvent.click(wardsLabel.parentElement!.querySelector("button")!);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing Archeotech armour is refused", async () => {
    const onUpdateArcheotech = vi.fn().mockResolvedValue(false);
    renderTab({
      armour: [],
      archeotech: [
        {
          id: "x1",
          name: "Ork Mega Armour",
          type: "Armour",
          ap: 10,
          locations: ["head", "body"],
          equipped: true,
        },
      ],
      onUpdateArcheotech,
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Remove Ork Mega Armour" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateArcheotech).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("ArmourTab sections as swipe tabs", () => {
  const panel = (name: string) =>
    document.getElementById(`armour-sections-${name}-panel`) as HTMLElement;

  it("shows one section at a time on a phone and keeps every section for a wide screen", () => {
    renderTab();

    expect(panel("worn")).not.toHaveClass("hidden");
    for (const name of ["stowed", "fields"]) {
      expect(panel(name)).toHaveClass("hidden", "lg:block");
    }
  });

  it("switches section from the tab bar", () => {
    renderTab();

    fireEvent.click(screen.getByRole("tab", { name: "Stowed" }));

    expect(panel("stowed")).not.toHaveClass("hidden");
    expect(panel("worn")).toHaveClass("hidden", "lg:block");
    expect(panel("fields")).toHaveClass("hidden", "lg:block");
  });

  it("switches section for a sideways swipe on the page", () => {
    renderTab();
    panel("worn").parentElement!.getBoundingClientRect = () =>
      ({ top: 100, bottom: 300 }) as DOMRect;

    swipeLeft(document.body, 200);

    expect(panel("stowed")).not.toHaveClass("hidden");
    expect(panel("worn")).toHaveClass("hidden", "lg:block");
  });
});

describe("ArmourTab piece Upgrades section", () => {
  const powerArmour = () =>
    piece({
      referenceId: "cr-power-armour",
      name: "Power Armour",
      locations: ["head", "body", "rightArm", "leftArm", "rightLeg", "leftLeg"],
    });

  it("starts closed and opens and closes from its own title", () => {
    renderTab({ armour: [powerArmour()] });
    fireEvent.click(screen.getAllByRole("button", { name: "Expand Power Armour details" })[0]);
    const upgrades = screen.getByRole("button", { name: "Upgrades" });

    expect(upgrades).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(upgrades);
    expect(upgrades).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(upgrades);
    expect(upgrades).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps Add Upgrade in reach while the section is closed", () => {
    renderTab({ armour: [powerArmour()] });
    fireEvent.click(screen.getAllByRole("button", { name: "Expand Power Armour details" })[0]);

    fireEvent.click(screen.getByRole("button", { name: "Add Upgrade" }));

    expect(screen.getByRole("dialog", { name: "Add Upgrade" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrades" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });
});
