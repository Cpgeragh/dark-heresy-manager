// tests/integration/CyberneticsTab.test.tsx
//
// ImplantPicker, ImplantRow, IntegratedWeaponPicker, CustomImplantForm,
// CustomRangedForm, CustomMeleeForm, and ConcealedWeaponBionicInstaller are all
// mocked here, each already has its own dedicated test file. This file is
// scoped to CyberneticsTab's own orchestration: the
// concealed-weapon-bionic install flow, quality-cycling and its weapon-link side
// effect, the custom/library implant flows, and integrated-weapon wiring.
import { useState } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import type {
  UseCampaignCustomItemsArgs,
  UseCampaignCustomItemsResult,
} from "../../src/hooks/useCampaignCustomItems";

const recordComponentRenderMock = vi.hoisted(() => vi.fn());

const useCampaignCustomItemsMock = vi.fn<
  (args: UseCampaignCustomItemsArgs) => UseCampaignCustomItemsResult
>(() => ({ items: [], loading: false, error: null }));
vi.mock("../../src/hooks/useCampaignCustomItems", () => ({
  useCampaignCustomItems: (args: UseCampaignCustomItemsArgs) => useCampaignCustomItemsMock(args),
}));

const createDraftCustomItemMock = vi.fn();
vi.mock("../../src/services/customItemService", async () => {
  const actual = await vi.importActual<typeof import("../../src/services/customItemService")>(
    "../../src/services/customItemService"
  );
  return {
    ...actual,
    createDraftCustomItem: (...args: unknown[]) => createDraftCustomItemMock(...args),
  };
});

vi.mock("../../src/pages/CharacterSheet/CyberneticsTab/ImplantPicker", () => ({
  ImplantPicker: ({
    onSelect,
    onSelectCustomItem,
    onCustom,
  }: {
    onSelect: (
      ref: unknown,
      craftsmanship?: string,
      bodyLocation?: unknown,
      gmValue?: string,
      gmRarity?: string,
      gmWeight?: string
    ) => void;
    onSelectCustomItem: (libraryItem: unknown) => void;
    onCustom: () => void;
  }) => (
    <div>
      <button
        onClick={() =>
          onSelect(
            { id: "auto-quill", name: "Auto-Quill", source: "CR", availability: "Rare" },
            "Common"
          )
        }
      >
        Mock Select Plain Implant
      </button>
      <button
        onClick={() =>
          onSelect(
            { id: "auto-quill", name: "Auto-Quill", source: "CR", availability: "Rare" },
            "Common",
            undefined,
            undefined,
            undefined,
            "3 kg"
          )
        }
      >
        Mock Select Weighted Implant
      </button>
      <button
        onClick={() =>
          onSelect(
            { id: "ih-concealed-weapon-bionic", name: "Concealed Weapon Bionic", source: "IH" },
            "Common"
          )
        }
      >
        Mock Select Concealed Weapon Bionic
      </button>
      <button
        onClick={() =>
          onSelectCustomItem({
            id: "custom-lib-1",
            status: "published",
            publishedVersionId: "v1",
            data: { name: "Custom Grafted Claw", source: "Custom" },
          })
        }
      >
        Mock Select Library Implant
      </button>
      <button onClick={onCustom}>Mock Add Custom Implant Trigger</button>
    </div>
  ),
}));

vi.mock("../../src/pages/CharacterSheet/CyberneticsTab/ImplantRow", () => ({
  ImplantRow: ({
    item,
    onToggleInstalled,
    onRemove,
  }: {
    item: { id: string; name: string };
    onToggleInstalled: (id: string) => void;
    onRemove: (id: string) => unknown;
  }) => {
    recordComponentRenderMock("ImplantRow");
    const [refused, setRefused] = useState(false);
    return (
      <div>
        <span>{item.name}</span>
        <button onClick={() => onToggleInstalled(item.id)}>Toggle {item.name}</button>
        <button onClick={async () => setRefused((await onRemove(item.id)) === false)}>
          Remove {item.name}
        </button>
        {refused && <span>Removal refused</span>}
      </div>
    );
  },
}));

vi.mock("../../src/pages/CharacterSheet/CyberneticsTab/CustomImplantForm", () => ({
  CustomImplantForm: ({
    onAdd,
    onCancel,
  }: {
    onAdd: (item: unknown) => void;
    onCancel: () => void;
  }) => (
    <div>
      <button onClick={() => onAdd({ id: "draft-1", name: "Custom Bionic Eye", source: "Custom" })}>
        Mock Submit Custom Implant
      </button>
      <button onClick={onCancel}>Mock Cancel</button>
    </div>
  ),
}));

vi.mock("../../src/pages/CharacterSheet/CyberneticsTab/ConcealedWeaponBionicInstaller", () => ({
  ConcealedWeaponBionicInstaller: ({
    onInstall,
    onClose,
  }: {
    onInstall: (armId: string, weapon: { id: string; type: "ranged" | "melee" }) => void;
    onClose: () => void;
  }) => (
    <div>
      <button onClick={() => onInstall("arm-1", { id: "ranged-1", type: "ranged" })}>
        Mock Complete Concealed Install
      </button>
      <button onClick={onClose}>Mock Cancel Concealed Install</button>
    </div>
  ),
}));

vi.mock("../../src/pages/CharacterSheet/weapons/IntegratedWeaponPicker", () => ({
  IntegratedWeaponPicker: ({
    onSelectRanged,
    onCustomRanged,
  }: {
    onSelectRanged: (ref: unknown, craftsmanship?: string) => void;
    onCustomRanged?: () => void;
  }) => (
    <div>
      <button
        onClick={() =>
          onSelectRanged(
            { id: "las-pistol", name: "Las Pistol", damage: "1d10+2", pen: "0" },
            "Common"
          )
        }
      >
        Mock Select Integrated Ranged
      </button>
      {onCustomRanged && (
        <button onClick={onCustomRanged}>Mock Add Custom Integrated Ranged Trigger</button>
      )}
    </div>
  ),
}));

vi.mock("../../src/pages/CharacterSheet/weapons/CustomRangedForm", () => ({
  // The real form sets `integrated` on the submitted weapon from its own
  // `integrated` prop (CyberneticsTab always passes it true here), so the mock
  // replicates that instead of hardcoding it, matching real behaviour.
  CustomRangedForm: ({
    integrated,
    onAdd,
    onCancel,
  }: {
    integrated?: boolean;
    onAdd: (weapon: unknown) => void;
    onCancel: () => void;
  }) => (
    <div>
      <button
        onClick={() =>
          onAdd({
            id: "draft-ranged-1",
            name: "Custom Snub Pistol",
            damage: "1d10",
            pen: "0",
            integrated,
          })
        }
      >
        Mock Submit Custom Integrated Ranged
      </button>
      <button onClick={onCancel}>Mock Cancel</button>
    </div>
  ),
}));

vi.mock("../../src/pages/CharacterSheet/weapons/CustomMeleeForm", () => ({
  CustomMeleeForm: () => <div>Mock Custom Melee Form</div>,
}));

import { CyberneticsTab } from "../../src/pages/CharacterSheet/CyberneticsTab";
import { swipeLeft } from "../utils/swipe";
import { ToastProvider } from "../../src/components/Toast";
import type { CyberneticItem, RangedWeapon } from "../../src/types/Character";
import { applyTechPriestImplants } from "../../src/mechanics/career/careerStartingBenefits";

function renderTab(props: Partial<React.ComponentProps<typeof CyberneticsTab>> = {}) {
  const onUpdate = vi.fn();
  const onUpdateRanged = vi.fn();
  const onUpdateMelee = vi.fn();
  render(
    <ToastProvider>
      <CyberneticsTab
        campaignId="campaign-1"
        characterId="char-1"
        userId="user-1"
        isDM={false}
        cybernetics={[]}
        rangedWeapons={[]}
        meleeWeapons={[]}
        editable={true}
        onUpdate={onUpdate}
        onUpdateRanged={onUpdateRanged}
        onUpdateMelee={onUpdateMelee}
        {...props}
      />
    </ToastProvider>
  );
  return { onUpdate, onUpdateRanged, onUpdateMelee };
}

beforeEach(() => {
  vi.clearAllMocks();
  useCampaignCustomItemsMock.mockReturnValue({ items: [], loading: false, error: null });
});

describe("CyberneticsTab", () => {
  it("does not rebuild installed implants when a picker opens", async () => {
    const user = userEvent.setup();
    useCampaignCustomItemsMock.mockImplementation(({ enabled }) => ({
      items: [],
      loading: Boolean(enabled),
      error: null,
    }));
    renderTab({
      cybernetics: [{ id: "implant-1", name: "Auto-Quill", source: "CR" }],
    });
    const initialRenderCount = recordComponentRenderMock.mock.calls.filter(
      ([name]) => name === "ImplantRow"
    ).length;

    await user.click(screen.getByRole("button", { name: "Add Integrated Weapon" }));

    expect(screen.getAllByText("Auto-Quill").length).toBeGreaterThan(0);
    expect(initialRenderCount).toBeGreaterThan(0);
    expect(
      recordComponentRenderMock.mock.calls.filter(([name]) => name === "ImplantRow").length
    ).toBe(initialRenderCount);
  });

  it("enables the custom-item subscription only after a picker opens", async () => {
    const user = userEvent.setup();
    renderTab();

    expect(useCampaignCustomItemsMock.mock.lastCall?.[0].enabled).toBe(false);

    await user.click(screen.getByRole("button", { name: "Add Integrated Weapon" }));

    expect(useCampaignCustomItemsMock.mock.lastCall?.[0].enabled).toBe(true);
  });

  it("shows an error state when custom items fail to load", () => {
    useCampaignCustomItemsMock.mockReturnValue({
      items: [],
      loading: false,
      error: new Error("boom"),
    });
    renderTab({
      cybernetics: [{ id: "implant-1", name: "Linked Implant", customLibraryId: "library-1" }],
    });
    expect(
      screen.getByText("Unable to load custom cybernetic or integrated weapon items.")
    ).toBeInTheDocument();
  });

  it("shows no loading text while custom items load", () => {
    useCampaignCustomItemsMock.mockReturnValue({ items: [], loading: true, error: null });
    renderTab({
      cybernetics: [{ id: "implant-1", name: "Linked Implant", customLibraryId: "library-1" }],
    });
    expect(screen.queryByText("Loading custom cybernetic items…")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows both empty messages when there is nothing to list", () => {
    renderTab();
    expect(screen.getByText("No integrated weapons installed.")).toBeInTheDocument();
    expect(screen.getByText("No implants.")).toBeInTheDocument();
  });

  it("lists the granted Tech-Priest implants only under Implants, with no separate Mechanicus Implants section", () => {
    renderTab({ cybernetics: applyTechPriestImplants([], "Tech-Priest") });

    expect(screen.queryByText("Mechanicus Implants")).not.toBeInTheDocument();
    expect(screen.queryByText("Granted by Mechanicus Implants")).not.toBeInTheDocument();
    const implants = screen.getByRole("heading", { name: "Implants" }).closest("section");
    for (const name of [
      "Electro-Graft",
      "Electoo Inductors",
      "Respirator Unit",
      "Cyber-Mantle",
      "Potentia Coil",
      "Cranial Circuitry",
    ]) {
      const matches = screen.getAllByText(name);
      expect(matches.every((match) => implants?.contains(match))).toBe(true);
    }
  });

  it("installs a plain cybernetic from the picker", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Implant" }));
    await user.click(screen.getByText("Mock Select Plain Implant"));

    expect(onUpdate).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          referenceId: "auto-quill",
          name: "Auto-Quill",
          craftsmanship: "Common",
          installed: false,
        }),
      ],
      { optimistic: true }
    );
  });

  it("stores the weight chosen in the picker on the new implant", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Implant" }));
    await user.click(screen.getByText("Mock Select Weighted Implant"));

    expect(onUpdate).toHaveBeenCalledWith([expect.objectContaining({ weight: "3 kg" })], {
      optimistic: true,
    });
  });

  it("opens the concealed-weapon installer instead of adding directly", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Implant" }));
    await user.click(screen.getByText("Mock Select Concealed Weapon Bionic"));

    expect(onUpdate).not.toHaveBeenCalled();
    expect(screen.getByText("Mock Complete Concealed Install")).toBeInTheDocument();
  });

  it("completes a concealed-weapon-bionic install, linking the chosen weapon", async () => {
    const user = userEvent.setup();
    const rangedWeapon: RangedWeapon = {
      id: "ranged-1",
      name: "Lasgun",
      damage: "1d10+3",
      pen: "0",
    };
    const { onUpdate, onUpdateRanged } = renderTab({ rangedWeapons: [rangedWeapon] });

    await user.click(screen.getByRole("button", { name: "Add Implant" }));
    await user.click(screen.getByText("Mock Select Concealed Weapon Bionic"));
    await user.click(screen.getByText("Mock Complete Concealed Install"));

    expect(onUpdate).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          name: "Concealed Weapon Bionic",
          installed: true,
          concealedWeapon: { armId: "arm-1", weaponId: "ranged-1", weaponType: "ranged" },
        }),
      ],
      { optimistic: true }
    );
    expect(onUpdateRanged).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          id: "ranged-1",
          concealedBionic: { cyberneticId: expect.any(String), craftsmanship: "Common" },
        }),
      ],
      { optimistic: true }
    );
  });

  it("installs a custom cybernetic from the campaign library", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Implant" }));
    await user.click(screen.getByText("Mock Select Library Implant"));
    await user.click(screen.getByText("Mock Submit Custom Implant"));

    expect(onUpdate).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          customLibraryId: "custom-lib-1",
          customLibraryVersionId: "v1",
          installed: false,
        }),
      ],
      { optimistic: true }
    );
  });

  it("creates a brand-new custom implant", async () => {
    const user = userEvent.setup();
    createDraftCustomItemMock.mockResolvedValue({ customItemId: "lib-1", versionId: "v1" });
    const { onUpdate } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Implant" }));
    await user.click(screen.getByText("Mock Add Custom Implant Trigger"));
    await user.click(screen.getByText("Mock Submit Custom Implant"));

    expect(createDraftCustomItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ campaignId: "campaign-1", category: "cybernetic" })
    );
    expect(onUpdate).toHaveBeenCalledWith([
      expect.objectContaining({
        customLibraryId: "lib-1",
        customLibraryVersionId: "v1",
        installed: false,
      }),
    ]);
  });

  it("blocks custom-implant creation with a toast when no one is signed in", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab({ userId: null });

    await user.click(screen.getByRole("button", { name: "Add Implant" }));
    await user.click(screen.getByText("Mock Add Custom Implant Trigger"));
    await user.click(screen.getByText("Mock Submit Custom Implant"));

    expect(createDraftCustomItemMock).not.toHaveBeenCalled();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("removes an implant", async () => {
    const user = userEvent.setup();
    const item: CyberneticItem = { id: "c1", name: "Auto-Quill" };
    const { onUpdate } = renderTab({ cybernetics: [item] });

    await user.click(screen.getAllByText("Remove Auto-Quill")[0]);

    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith([]));
  });

  it("flips an implant between installed and not installed", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab({
      cybernetics: [{ id: "c1", name: "Auto-Quill", installed: false }],
    });

    await user.click(screen.getAllByText("Toggle Auto-Quill")[0]);

    expect(onUpdate).toHaveBeenCalledWith([{ id: "c1", name: "Auto-Quill", installed: true }], {
      optimistic: true,
    });
  });

  it("flips an Archeotech cybernetic between installed and not installed", async () => {
    const user = userEvent.setup();
    const onUpdateArcheotech = vi.fn();
    renderTab({
      archeotech: [{ id: "a1", name: "Cortex Lattice", type: "Cybernetic", installed: false }],
      onUpdateArcheotech,
    });

    await user.click(screen.getByRole("button", { name: "Install" }));

    expect(onUpdateArcheotech).toHaveBeenCalledWith(
      [{ id: "a1", name: "Cortex Lattice", type: "Cybernetic", installed: true }],
      { optimistic: true }
    );
  });

  it("passes a refused implant removal back to the row", async () => {
    const user = userEvent.setup();
    const item: CyberneticItem = { id: "c1", name: "Auto-Quill" };
    const onUpdateCharacter = vi.fn().mockResolvedValue(false);
    renderTab({ cybernetics: [item], onUpdateCharacter });

    await user.click(screen.getAllByText("Remove Auto-Quill")[0]);

    expect(await screen.findByText("Removal refused")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing an Archeotech implant is refused", async () => {
    const user = userEvent.setup();
    const onUpdateArcheotech = vi.fn().mockResolvedValue(false);
    renderTab({
      archeotech: [{ id: "a1", name: "Cortex Lattice", type: "Cybernetic" }],
      onUpdateArcheotech,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Cortex Lattice" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateArcheotech).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing an Archeotech integrated weapon is refused", async () => {
    const user = userEvent.setup();
    const onUpdateArcheotech = vi.fn().mockResolvedValue(false);
    renderTab({
      archeotech: [{ id: "a2", name: "Phase Gauntlet", type: "Integrated Weapon" }],
      onUpdateArcheotech,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Phase Gauntlet" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateArcheotech).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows Remove and no Equip button on an integrated ranged weapon and removes it after confirmation", async () => {
    const user = userEvent.setup();
    const onUpdateRanged = vi.fn();
    renderTab({
      rangedWeapons: [
        { id: "ir1", name: "Las Pistol", damage: "1d10+3 E", pen: "0", integrated: true },
      ],
      onUpdateRanged,
    });

    expect(screen.queryByRole("button", { name: /^(Equip|Unequip)$/ })).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Remove Las Pistol" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateRanged).toHaveBeenCalledWith([]));
  });

  it("keeps the Remove pop-up open when removing an integrated ranged weapon is refused", async () => {
    const user = userEvent.setup();
    const onUpdateRanged = vi.fn().mockResolvedValue(false);
    renderTab({
      rangedWeapons: [
        { id: "ir1", name: "Las Pistol", damage: "1d10+3 E", pen: "0", integrated: true },
      ],
      onUpdateRanged,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Las Pistol" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateRanged).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows Remove and no Equip button on an integrated melee weapon and removes it after confirmation", async () => {
    const user = userEvent.setup();
    const onUpdateMelee = vi.fn();
    renderTab({
      meleeWeapons: [
        { id: "im1", name: "Mono-Blade", damage: "1d10+2 R", pen: "2", integrated: true },
      ],
      onUpdateMelee,
    });

    expect(screen.queryByRole("button", { name: /^(Equip|Unequip)$/ })).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Remove Mono-Blade" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateMelee).toHaveBeenCalledWith([]));
  });

  it("keeps the Remove pop-up open when removing an integrated melee weapon is refused", async () => {
    const user = userEvent.setup();
    const onUpdateMelee = vi.fn().mockResolvedValue(false);
    renderTab({
      meleeWeapons: [
        { id: "im1", name: "Mono-Blade", damage: "1d10+2 R", pen: "2", integrated: true },
      ],
      onUpdateMelee,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Mono-Blade" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateMelee).toHaveBeenCalledWith([]));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows no Equip button on an Archeotech integrated weapon", () => {
    renderTab({
      archeotech: [{ id: "a2", name: "Phase Gauntlet", type: "Integrated Weapon" }],
      onUpdateArcheotech: vi.fn(),
    });

    expect(screen.queryByRole("button", { name: /^(Equip|Unequip)$/ })).not.toBeInTheDocument();
  });

  it("adds an integrated ranged weapon from reference", async () => {
    const user = userEvent.setup();
    const { onUpdateRanged } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Integrated Weapon" }));
    await user.click(screen.getByText("Mock Select Integrated Ranged"));

    expect(onUpdateRanged).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          referenceId: "las-pistol",
          name: "Las Pistol",
          integrated: true,
        }),
      ],
      { optimistic: true }
    );
  });

  it("creates a custom integrated ranged weapon", async () => {
    const user = userEvent.setup();
    createDraftCustomItemMock.mockResolvedValue({ customItemId: "lib-3", versionId: "v3" });
    const { onUpdateRanged } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Integrated Weapon" }));
    await user.click(screen.getByText("Mock Add Custom Integrated Ranged Trigger"));
    await user.click(screen.getByText("Mock Submit Custom Integrated Ranged"));

    expect(createDraftCustomItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ campaignId: "campaign-1", category: "weapon" })
    );
    expect(onUpdateRanged).toHaveBeenCalledWith([
      expect.objectContaining({
        customLibraryId: "lib-3",
        customLibraryVersionId: "v3",
        integrated: true,
      }),
    ]);
  });

  it("keeps the custom integrated ranged form open until the character save settles", async () => {
    const user = userEvent.setup();
    createDraftCustomItemMock.mockResolvedValue({ customItemId: "lib-4", versionId: "v4" });
    let settle: () => void = () => {};
    const onUpdateRanged = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        })
    );
    renderTab({ onUpdateRanged });

    await user.click(screen.getByRole("button", { name: "Add Integrated Weapon" }));
    await user.click(screen.getByText("Mock Add Custom Integrated Ranged Trigger"));
    await user.click(screen.getByText("Mock Submit Custom Integrated Ranged"));

    expect(onUpdateRanged).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Mock Submit Custom Integrated Ranged")).toBeInTheDocument();

    await act(async () => {
      settle();
    });
    expect(screen.queryByText("Mock Submit Custom Integrated Ranged")).not.toBeInTheDocument();
    expect(screen.getByText("Mock Select Integrated Ranged")).toBeInTheDocument();
  });
});

describe("CyberneticsTab sections as swipe tabs", () => {
  const panel = (name: string) =>
    document.getElementById(`cybernetics-sections-${name}-panel`) as HTMLElement;

  it("shows one section at a time on a phone and keeps both sections for a wide screen", () => {
    renderTab();

    expect(panel("integrated")).not.toHaveClass("hidden");
    expect(panel("implants")).toHaveClass("hidden", "lg:block");
  });

  it("switches section from the tab bar", async () => {
    renderTab();

    await userEvent.setup().click(screen.getByRole("tab", { name: "Implants" }));

    expect(panel("implants")).not.toHaveClass("hidden");
    expect(panel("integrated")).toHaveClass("hidden", "lg:block");
  });

  it("switches section for a sideways swipe on the page", () => {
    renderTab();
    panel("integrated").parentElement!.getBoundingClientRect = () =>
      ({ top: 100, bottom: 300 }) as DOMRect;

    swipeLeft(document.body, 200);

    expect(panel("implants")).not.toHaveClass("hidden");
    expect(panel("integrated")).toHaveClass("hidden", "lg:block");
  });
});
