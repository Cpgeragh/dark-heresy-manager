// tests/integration/WeaponsTab.test.tsx
import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { openCardSection } from "../utils/entryCard";
import type {
  UseCampaignCustomItemsArgs,
  UseCampaignCustomItemsResult,
} from "../../src/hooks/useCampaignCustomItems";

const recordComponentRenderMock = vi.hoisted(() => vi.fn());
vi.mock("../../src/performance/performanceMetrics", async () => {
  const actual = await vi.importActual<typeof import("../../src/performance/performanceMetrics")>(
    "../../src/performance/performanceMetrics"
  );
  return { ...actual, recordComponentRender: recordComponentRenderMock };
});

const useCampaignCustomItemsMock = vi.fn<
  (args: UseCampaignCustomItemsArgs) => UseCampaignCustomItemsResult
>(() => ({
  items: [],
  loading: false,
  error: null,
}));
vi.mock("../../src/hooks/useCampaignCustomItems", () => ({
  useCampaignCustomItems: (args: UseCampaignCustomItemsArgs) => useCampaignCustomItemsMock(args),
}));

const publishCustomItemMock = vi.fn();
const archiveCustomItemMock = vi.fn();
vi.mock("../../src/services/customItemService", async () => {
  const actual = await vi.importActual<typeof import("../../src/services/customItemService")>(
    "../../src/services/customItemService"
  );
  return {
    ...actual,
    publishCustomItem: (...args: unknown[]) => publishCustomItemMock(...args),
    archiveAndRemoveAllCustomItemCopies: (...args: unknown[]) => archiveCustomItemMock(...args),
    preflightCustomItemArchive: vi.fn().mockResolvedValue({
      safe: true,
      affectedDocuments: 2,
      affectedCopies: 1,
    }),
    publishAndUpdateAllCopies: vi.fn(),
  };
});

import { WeaponsTab } from "../../src/pages/CharacterSheet/WeaponsTab";
import { ToastProvider } from "../../src/components/Toast";
import type {
  RangedWeapon,
  MeleeWeapon,
  CyberneticItem,
  ArcheotechItem,
  GrenadeItem,
  ShieldItem,
} from "../../src/types/Character";
import type { CampaignCustomItem } from "../../src/types/CustomItems";

const ranged: RangedWeapon = { id: "r1", name: "Lasgun", damage: "1d10+3", pen: "0" };
const melee: MeleeWeapon = { id: "m1", name: "Chainsword", damage: "1d10+2", pen: "2" };

function renderTab(props: Partial<React.ComponentProps<typeof WeaponsTab>> = {}) {
  const noop = vi.fn();
  render(
    <ToastProvider>
      <WeaponsTab
        campaignId="test-campaign"
        characterId="test-char"
        userId="test-user"
        isDM={false}
        rangedWeapons={[ranged]}
        meleeWeapons={[melee]}
        grenades={[]}
        editable={true}
        strengthBonus={4}
        onUpdateRanged={noop}
        onUpdateMelee={noop}
        onUpdateGrenades={noop}
        shields={[]}
        onUpdateShields={noop}
        cybernetics={[] as CyberneticItem[]}
        archeotech={[] as ArcheotechItem[]}
        onUpdateArcheotech={noop}
        {...props}
      />
    </ToastProvider>
  );
  return { noop };
}

beforeEach(() => {
  vi.clearAllMocks();
  useCampaignCustomItemsMock.mockReturnValue({ items: [], loading: false, error: null });
});

describe("WeaponsTab upgrades", () => {
  const customRanged: RangedWeapon = {
    id: "w1",
    name: "Custom Lasgun",
    class: "Basic",
    damage: "1d10+3 E",
    range: "100m",
    clip: "60",
    pen: "0",
    rld: "Full",
    ammoType: "Las",
    custom: true,
  };
  const customMelee: MeleeWeapon = {
    id: "w2",
    name: "Custom Chainsword",
    class: "Melee",
    damage: "1d10+3 R",
    pen: "2",
    custom: true,
  };

  function addButtonNear(labelText: string): HTMLElement {
    const title = screen.getByRole("button", { name: labelText });
    const button = title.parentElement!.querySelector<HTMLElement>("button:not([aria-expanded])");
    if (!button) throw new Error(`No button found near label: ${labelText}`);
    return button;
  }

  it("asks for an optimistic save when an upgrade is added to a ranged weapon", async () => {
    const user = userEvent.setup();
    const onUpdateRanged = vi.fn();
    renderTab({ rangedWeapons: [customRanged], meleeWeapons: [], onUpdateRanged });

    await user.click(screen.getByRole("button", { name: "Expand Custom Lasgun details" }));
    await user.click(addButtonNear("Upgrades"));
    await user.click(screen.getByText("Compact"));

    expect(onUpdateRanged).toHaveBeenCalledWith(
      [expect.objectContaining({ id: "w1", upgrades: ["cr-compact"] })],
      { optimistic: true }
    );
  });

  it("waits for the server when an upgrade is removed from a ranged weapon", async () => {
    const user = userEvent.setup();
    const onUpdateRanged = vi.fn();
    renderTab({
      rangedWeapons: [{ ...customRanged, upgrades: ["cr-compact"] }],
      meleeWeapons: [],
      onUpdateRanged,
    });

    await user.click(screen.getByRole("button", { name: "Expand Custom Lasgun details" }));
    openCardSection("Upgrades");
    const compactLabel = screen.getAllByText("Compact")[0];
    await user.click(compactLabel.parentElement!.querySelector("button")!);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdateRanged).toHaveBeenCalledWith([
      expect.objectContaining({ id: "w1", upgrades: [] }),
    ]);
  });

  it("asks for an optimistic save when an upgrade is added to a melee weapon", async () => {
    const user = userEvent.setup();
    const onUpdateMelee = vi.fn();
    renderTab({ rangedWeapons: [], meleeWeapons: [customMelee], onUpdateMelee });

    await user.click(screen.getByRole("button", { name: "Expand Custom Chainsword details" }));
    await user.click(screen.getByRole("button", { name: "Add Upgrade" }));
    await user.click(screen.getByText("Mono"));

    expect(onUpdateMelee).toHaveBeenCalledWith(
      [expect.objectContaining({ id: "w2", upgrades: ["cr-mono"] })],
      { optimistic: true }
    );
  });

  it("waits for the server when an upgrade is removed from a melee weapon", async () => {
    const user = userEvent.setup();
    const onUpdateMelee = vi.fn();
    renderTab({
      rangedWeapons: [],
      meleeWeapons: [{ ...customMelee, upgrades: ["cr-mono"] }],
      onUpdateMelee,
    });

    await user.click(screen.getByRole("button", { name: "Expand Custom Chainsword details" }));
    openCardSection("Upgrades");
    const monoLabel = screen.getAllByText("Mono")[0];
    await user.click(monoLabel.parentElement!.querySelector("button")!);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdateMelee).toHaveBeenCalledWith([
      expect.objectContaining({ id: "w2", upgrades: [] }),
    ]);
  });

  it("keeps the Remove pop-up open when removing a ranged weapon upgrade is refused", async () => {
    const user = userEvent.setup();
    const onUpdateRanged = vi.fn().mockResolvedValue(false);
    renderTab({
      rangedWeapons: [{ ...customRanged, upgrades: ["cr-compact"] }],
      meleeWeapons: [],
      onUpdateRanged,
    });

    await user.click(screen.getByRole("button", { name: "Expand Custom Lasgun details" }));
    openCardSection("Upgrades");
    const compactLabel = screen.getAllByText("Compact")[0];
    await user.click(compactLabel.parentElement!.querySelector("button")!);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateRanged).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing a melee weapon upgrade is refused", async () => {
    const user = userEvent.setup();
    const onUpdateMelee = vi.fn().mockResolvedValue(false);
    renderTab({
      rangedWeapons: [],
      meleeWeapons: [{ ...customMelee, upgrades: ["cr-mono"] }],
      onUpdateMelee,
    });

    await user.click(screen.getByRole("button", { name: "Expand Custom Chainsword details" }));
    openCardSection("Upgrades");
    const monoLabel = screen.getAllByText("Mono")[0];
    await user.click(monoLabel.parentElement!.querySelector("button")!);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateMelee).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("WeaponsTab quantities", () => {
  it("asks for an optimistic save when a ranged weapon quantity changes", async () => {
    const user = userEvent.setup();
    const onUpdateRanged = vi.fn();
    renderTab({
      rangedWeapons: [
        { id: "t1", name: "Throwing Star", class: "Thrown", custom: true, quantity: 2 },
      ],
      meleeWeapons: [],
      onUpdateRanged,
    });

    await user.click(screen.getByRole("button", { name: "Expand Throwing Star details" }));
    await user.click(screen.getAllByRole("button", { name: "Increase quantity" })[0]);

    expect(onUpdateRanged).toHaveBeenCalledWith(
      [expect.objectContaining({ id: "t1", quantity: 3 })],
      { optimistic: true }
    );
  });

  it("asks for an optimistic save when a melee weapon quantity changes", async () => {
    const user = userEvent.setup();
    const onUpdateMelee = vi.fn();
    renderTab({
      rangedWeapons: [],
      meleeWeapons: [{ ...melee, class: "Melee / Thrown", quantity: 2 }],
      onUpdateMelee,
    });

    await user.click(screen.getByRole("button", { name: "Expand Chainsword details" }));
    await user.click(screen.getAllByRole("button", { name: "Increase quantity" })[0]);

    expect(onUpdateMelee).toHaveBeenCalledWith(
      [expect.objectContaining({ id: "m1", quantity: 3 })],
      { optimistic: true }
    );
  });
});

describe("WeaponsTab", () => {
  it("does not rebuild owned weapon cards when a picker opens and closes", async () => {
    const user = userEvent.setup();
    useCampaignCustomItemsMock.mockImplementation(({ enabled }) => ({
      items: [],
      loading: Boolean(enabled),
      error: null,
    }));
    renderTab();
    const cardRenderCount = () =>
      recordComponentRenderMock.mock.calls.filter(
        ([name]) => name === "RangedCard" || name === "MeleeCard"
      ).length;
    const initialCardRenderCount = cardRenderCount();

    await user.click(screen.getByRole("button", { name: "Add Ranged Weapon" }));
    expect(screen.getAllByText("Lasgun").length).toBeGreaterThan(0);
    await user.keyboard("{Escape}");

    expect(initialCardRenderCount).toBe(2);
    expect(cardRenderCount()).toBe(initialCardRenderCount);
  });

  it("uses one combined subscription for weapon and armour library items", () => {
    useCampaignCustomItemsMock.mockClear();
    renderTab();

    expect(useCampaignCustomItemsMock).toHaveBeenCalled();
    for (const [args] of useCampaignCustomItemsMock.mock.calls) {
      expect(args).toEqual(expect.objectContaining({ categories: ["weapon", "armour"] }));
      expect(args.category).toBeUndefined();
    }
  });

  it("enables the custom-item subscription only after a picker opens", async () => {
    const user = userEvent.setup();
    useCampaignCustomItemsMock.mockClear();
    renderTab({ rangedWeapons: [], meleeWeapons: [], grenades: [], shields: [] });

    expect(useCampaignCustomItemsMock.mock.lastCall?.[0].enabled).toBe(false);

    await user.click(screen.getByRole("button", { name: "Add Ranged Weapon" }));

    expect(useCampaignCustomItemsMock.mock.lastCall?.[0].enabled).toBe(true);
  });

  it("renders the Ranged and Melee sections", () => {
    renderTab();
    expect(screen.getAllByText("Ranged").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Melee").length).toBeGreaterThanOrEqual(1);
  });

  it("renders provided weapons by name", () => {
    renderTab();
    expect(screen.getByText("Lasgun")).toBeInTheDocument();
    expect(screen.getByText("Chainsword")).toBeInTheDocument();
  });

  it("shows empty states when there are no weapons", () => {
    renderTab({ rangedWeapons: [], meleeWeapons: [] });
    expect(screen.getByText("No ranged weapons.")).toBeInTheDocument();
    expect(screen.getByText("No melee weapons.")).toBeInTheDocument();
  });

  it("shows add affordances when editable", () => {
    renderTab({ rangedWeapons: [], meleeWeapons: [] });
    expect(screen.getAllByRole("button", { name: /^Add /i }).length).toBeGreaterThanOrEqual(2);
  });

  it("shows 'View' labels in read-only mode", () => {
    renderTab({ editable: false, rangedWeapons: [], meleeWeapons: [] });
    expect(screen.getAllByRole("button", { name: /^View /i }).length).toBeGreaterThanOrEqual(2);
  });

  it("shows only rounds for loose-loaded ranged ammo", async () => {
    const user = userEvent.setup();
    renderTab({
      meleeWeapons: [],
      rangedWeapons: [
        {
          id: "shotgun",
          referenceId: "cr-shotgun",
          name: "Shotgun",
          class: "Basic",
          clip: "2",
          weight: "5 kg",
          equipped: true,
          ammoEntries: [
            {
              id: "shells",
              referenceId: "cr-shells",
              name: "Shells",
              clips: 3,
              rounds: 1,
              loaded: true,
            },
          ],
        },
      ],
    });

    expect(screen.queryByText("Rounds")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand Shotgun details" }));
    openCardSection("Ammo");
    expect(screen.getByText("Rounds")).toBeInTheDocument();
    expect(screen.queryByText("Clips")).not.toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("shows clips and rounds for clip-fed ranged ammo", async () => {
    const user = userEvent.setup();
    renderTab({
      meleeWeapons: [],
      rangedWeapons: [
        {
          id: "autogun",
          referenceId: "cr-autogun",
          name: "Autogun",
          class: "Basic",
          clip: "30",
          weight: "5 kg",
          equipped: true,
          ammoEntries: [
            {
              id: "bullets",
              referenceId: "cr-bullets",
              name: "Bullets",
              clips: 2,
              rounds: 5,
              loaded: true,
            },
          ],
        },
      ],
    });

    await user.click(screen.getByRole("button", { name: "Expand Autogun details" }));
    openCardSection("Ammo");
    expect(screen.getByText("Clips")).toBeInTheDocument();
    expect(screen.getByText("Rounds")).toBeInTheDocument();
  });
});

function addButtonIn(sectionHeading: string): HTMLElement {
  // The mobile tab bar also has a button with the same text as each section
  // heading, find the match that's inside an actual <section> (the desktop
  // heading), not the tablist button.
  const heading = screen
    .getAllByText(sectionHeading)
    .map((el) => el.closest("section"))
    .find((el): el is HTMLElement => el !== null);
  if (!heading) throw new Error(`No <section> found for heading: ${sectionHeading}`);
  return within(heading).getByRole("button", { name: /^Add /i });
}

describe("WeaponsTab add from reference", () => {
  it("adds a Ranged weapon with default (Common) craftsmanship", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab({ rangedWeapons: [], meleeWeapons: [] });
    await user.click(addButtonIn("Ranged"));
    await user.click(screen.getByRole("button", { name: "Select Lasgun" }));
    await user.click(screen.getByRole("button", { name: "Add Weapon" }));
    expect(noop).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ name: "Lasgun", craftsmanship: "Common" }),
      ]),
      { optimistic: true }
    );
  }, 15_000);

  it("adds a Ranged weapon with Poor craftsmanship, which adds the Unreliable quality", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab({ rangedWeapons: [], meleeWeapons: [] });
    await user.click(addButtonIn("Ranged"));
    await user.click(screen.getByRole("button", { name: "Select Lasgun" }));
    await user.click(screen.getByRole("button", { name: "Poor" }));
    await user.click(screen.getByRole("button", { name: "Add Weapon" }));
    expect(noop).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Lasgun",
          craftsmanship: "Poor",
          specialRules: expect.stringContaining("Unreliable"),
        }),
      ]),
      { optimistic: true }
    );
  }, 15_000);

  it("adds a Melee weapon with Best craftsmanship, which adds +1 damage", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab({ rangedWeapons: [], meleeWeapons: [] });
    await user.click(addButtonIn("Melee"));
    await user.click(screen.getByRole("button", { name: "Select Chainsword" }));
    await user.click(screen.getByRole("button", { name: "Best" }));
    await user.click(screen.getByRole("button", { name: "Add Weapon" }));
    expect(noop).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ name: "Chainsword", craftsmanship: "Best" }),
      ]),
      { optimistic: true }
    );
    const addedWeapon = noop.mock.calls[0][0][0];
    expect(addedWeapon.damage).not.toBe(""); // sanity: damage was computed, not left blank
  }, 15_000);

  it("adds a Grenade from the reference picker in a single step (no craftsmanship screen)", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab({});
    await user.click(addButtonIn("Explosives"));
    await user.click(screen.getByRole("button", { name: "Select Frag Grenade" }));
    expect(noop).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: "Frag Grenade" })]),
      { optimistic: true }
    );
  }, 15_000);

  it("adds a Shield from the reference picker in a single step", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab({});
    await user.click(addButtonIn("Shields"));
    await user.click(screen.getByRole("button", { name: "Select Enforcer Riot Shield" }));
    expect(noop).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: "Enforcer Riot Shield" })]),
      { optimistic: true }
    );
  });
});

describe("WeaponsTab remove / equip-toggle", () => {
  it("removes a Ranged weapon", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab();
    await user.click(screen.getByRole("button", { name: "Expand Lasgun details" }));
    await user.click(screen.getByRole("button", { name: "Remove Lasgun" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(noop).toHaveBeenCalledWith([]);
  });

  it("keeps the Remove pop-up open when removing a Ranged weapon is refused", async () => {
    const user = userEvent.setup();
    const onUpdateRanged = vi.fn().mockResolvedValue(false);
    renderTab({ onUpdateRanged });
    await user.click(screen.getByRole("button", { name: "Expand Lasgun details" }));
    await user.click(screen.getByRole("button", { name: "Remove Lasgun" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(onUpdateRanged).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing a Melee weapon is refused", async () => {
    const user = userEvent.setup();
    const onUpdateMelee = vi.fn().mockResolvedValue(false);
    renderTab({ onUpdateMelee });
    await user.click(screen.getByRole("button", { name: "Expand Chainsword details" }));
    await user.click(screen.getByRole("button", { name: "Remove Chainsword" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(onUpdateMelee).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing a Grenade is refused", async () => {
    const user = userEvent.setup();
    const onUpdateGrenades = vi.fn().mockResolvedValue(false);
    const grenade: GrenadeItem = {
      id: "g1",
      name: "Custom Frag",
      quantity: 5,
      type: "Grenade",
      class: "Thrown",
      damage: "2d10 X",
      pen: "0",
      weight: "0.5 kg",
      value: "10 Thrones",
      availability: "Common",
      custom: true,
    };
    renderTab({ grenades: [grenade], onUpdateGrenades });
    await user.click(screen.getAllByRole("button", { name: "Remove Custom Frag" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(onUpdateGrenades).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing a Shield is refused", async () => {
    const user = userEvent.setup();
    const onUpdateShields = vi.fn().mockResolvedValue(false);
    const shield: ShieldItem = {
      id: "s1",
      name: "Custom Buckler",
      ap: 2,
      locations: "Arm",
      damage: "1d10 I",
      pen: "0",
      specialRules: "Defensive",
      weight: "2 kg",
      value: "30 Thrones",
      availability: "Scarce",
      custom: true,
    };
    renderTab({ shields: [shield], onUpdateShields });
    await user.click(screen.getAllByRole("button", { name: "Remove Custom Buckler" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(onUpdateShields).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("removes an Archeotech item from the Weapons tab", async () => {
    const user = userEvent.setup();
    const relicShield: ArcheotechItem = { id: "a1", name: "Relic Buckler", type: "Shield" };
    const { noop } = renderTab({ archeotech: [relicShield] });
    await user.click(screen.getAllByRole("button", { name: "Remove Relic Buckler" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(noop).toHaveBeenCalledWith([]);
  });

  it("keeps the Remove pop-up open when removing an Archeotech item is refused", async () => {
    const user = userEvent.setup();
    const onUpdateArcheotech = vi.fn().mockResolvedValue(false);
    const relicShield: ArcheotechItem = { id: "a1", name: "Relic Buckler", type: "Shield" };
    renderTab({ archeotech: [relicShield], onUpdateArcheotech });
    await user.click(screen.getAllByRole("button", { name: "Remove Relic Buckler" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(onUpdateArcheotech).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog", { name: "Remove Archeotech Item" })).toBeInTheDocument();
  });

  it("always lists an integrated weapon without a Remove or Equip button", () => {
    renderTab({
      rangedWeapons: [
        { id: "ir1", name: "Las Pistol", damage: "1d10+3 E", pen: "0", integrated: true },
      ],
      meleeWeapons: [],
    });

    expect(screen.getAllByText("Las Pistol").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Remove Las Pistol" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^(Equip|Unequip)$/ })).not.toBeInTheDocument();
  });

  it("toggles equip on a Ranged weapon", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab();
    const equipButtons = screen.getAllByRole("button", { name: "Equip" });
    await user.click(equipButtons[0]);
    expect(noop).toHaveBeenCalledWith([expect.objectContaining({ id: "r1", equipped: true })], {
      optimistic: true,
    });
  });

  it("toggles equip on a Melee weapon", async () => {
    const user = userEvent.setup();
    const { noop } = renderTab();
    const equipButtons = screen.getAllByRole("button", { name: "Equip" });
    await user.click(equipButtons[1]);
    expect(noop).toHaveBeenCalledWith([expect.objectContaining({ id: "m1", equipped: true })], {
      optimistic: true,
    });
  });
});

describe("WeaponsTab custom-item library actions", () => {
  function makeLibraryItem(): CampaignCustomItem<"weapon"> {
    return {
      id: "lib1",
      campaignId: "test-campaign",
      category: "weapon",
      status: "draft",
      name: "Custom Lasgun",
      creator: { userId: "u1" },
      latestVersionId: "v1",
      latestVersionNumber: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: { userId: "u1" },
      updatedBy: { userId: "u1" },
      draftVersionId: "v1",
      publishedVersionId: null,
      data: {
        weaponKind: "ranged",
        name: "Custom Lasgun",
        class: "Basic",
        damage: "1d10+3",
        pen: "0",
      },
    };
  }

  const linkedWeapon: RangedWeapon = {
    id: "r-linked",
    name: "Custom Lasgun",
    damage: "1d10+3",
    pen: "0",
    customLibraryId: "lib1",
    customLibraryVersionId: "v1",
  };

  // This test takes about 2 seconds alone, so it needs a longer limit when the whole suite runs at once.
  it("adds an existing library ranged weapon optimistically", async () => {
    const user = userEvent.setup();
    useCampaignCustomItemsMock.mockReturnValue({
      items: [makeLibraryItem()],
      loading: false,
      error: null,
    });
    const { noop } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Ranged Weapon" }));
    await user.click(screen.getByRole("button", { name: "Select Custom Lasgun" }));

    expect(noop).toHaveBeenCalledWith(
      [
        expect.objectContaining({ id: "r1" }),
        expect.objectContaining({
          name: "Custom Lasgun",
          customLibraryId: "lib1",
          customLibraryVersionId: "v1",
        }),
      ],
      { optimistic: true }
    );

    useCampaignCustomItemsMock.mockReturnValue({ items: [], loading: false, error: null });
  }, 15_000);

  it("calls publishCustomItem when a DM clicks Publish on a draft library weapon", async () => {
    const user = userEvent.setup();
    useCampaignCustomItemsMock.mockReturnValue({
      items: [makeLibraryItem()],
      loading: false,
      error: null,
    });

    renderTab({ isDM: true, rangedWeapons: [linkedWeapon], meleeWeapons: [] });
    await user.click(screen.getByRole("button", { name: "Expand Custom Lasgun details" }));
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(publishCustomItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ customItemId: "lib1" })
    );

    useCampaignCustomItemsMock.mockReturnValue({ items: [], loading: false, error: null });
  });

  it("preflights and archives a library weapon when a DM confirms", async () => {
    const user = userEvent.setup();
    useCampaignCustomItemsMock.mockReturnValue({
      items: [makeLibraryItem()],
      loading: false,
      error: null,
    });

    renderTab({ isDM: true, rangedWeapons: [linkedWeapon], meleeWeapons: [] });
    await user.click(screen.getByRole("button", { name: "Expand Custom Lasgun details" }));
    await user.click(screen.getByRole("button", { name: "Archive" }));
    const dialog = await screen.findByRole("dialog", { name: "Archive Custom Item" });
    await user.click(within(dialog).getByRole("button", { name: "Archive" }));
    expect(archiveCustomItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ customItemId: "lib1" })
    );

    useCampaignCustomItemsMock.mockReturnValue({ items: [], loading: false, error: null });
  });
});
