import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import type { ReactNode } from "react";

const { mockUseClaimLogs } = vi.hoisted(() => ({
  mockUseClaimLogs: vi.fn<(...args: unknown[]) => unknown>(() => ({
    logs: [],
    loading: false,
    error: null,
  })),
}));

vi.mock("../../src/hooks/useClaimLogs", () => ({
  useClaimLogs: (...args: unknown[]) => mockUseClaimLogs(...args),
}));
vi.mock("../../src/services/profileService", () => ({ getFirstName: vi.fn() }));
vi.mock("../../src/components/Toast", () => ({
  useToast: () => ({ error: vi.fn(), success: vi.fn(), warning: vi.fn() }),
}));

import { ServerWakeContext } from "../../src/context/useServerWake";
import {
  CUSTOM_ITEM_FORM_JOBS,
  CUSTOM_ITEM_LIBRARY_JOBS,
  DM_ADMIN_JOBS,
  BEGIN_SESSION_JOBS,
} from "../../src/context/wakeJobs";
import { AdminTab } from "../../src/pages/CharacterSheet/AdminTab";
import { BeginSessionForm } from "../../src/pages/CampaignOverview/BeginSessionForm";
import { CharacterKebabContent } from "../../src/pages/CharacterSheet/CharacterKebabContent";
import { CustomRangedForm } from "../../src/pages/CharacterSheet/weapons/CustomRangedForm";
import { CustomTraitForm } from "../../src/mechanics/traits/CustomTraitForm";
import { CustomArcheotechForm } from "../../src/pages/CharacterSheet/ArcheotechTab/CustomArcheotechForm";
import { CustomPieceForm } from "../../src/pages/CharacterSheet/ArmourTab/CustomPieceForm";
import { CustomImplantForm } from "../../src/pages/CharacterSheet/CyberneticsTab/CustomImplantForm";
import { CustomPowerForm } from "../../src/pages/CharacterSheet/PsychicTab/CustomPowerForm";
import { CustomGrenadeForm } from "../../src/pages/CharacterSheet/weapons/CustomGrenadeForm";
import { CustomMeleeForm } from "../../src/pages/CharacterSheet/weapons/CustomMeleeForm";
import { CustomShieldForm } from "../../src/pages/CharacterSheet/weapons/CustomShieldForm";
import { CustomGearForm } from "../../src/pages/CharacterSheet/GearTab/CustomGearForm";
import { CustomConsumableForm } from "../../src/pages/CharacterSheet/GearTab/CustomConsumableForm";
import { CustomDrugForm } from "../../src/pages/CharacterSheet/DrugsTab/CustomDrugForm";
import { ArchiveCustomItemButton } from "../../src/ui/forms/ArchiveCustomItemButton";
import type { Character } from "../../src/types/Character";

const wake = vi.fn();

function withWake(ui: ReactNode) {
  return <ServerWakeContext.Provider value={wake}>{ui}</ServerWakeContext.Provider>;
}

function kebab(overrides: Partial<React.ComponentProps<typeof CharacterKebabContent>> = {}) {
  return (
    <CharacterKebabContent
      recoveryCode=""
      canManageRecoveryCode={false}
      onGenerateRecoveryCode={vi.fn()}
      onRequestRevoke={vi.fn()}
      canExport={false}
      onExport={() => undefined}
      canPlayerRelease={false}
      onPlayerRelease={() => undefined}
      isReleasing={false}
      {...overrides}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockUseClaimLogs.mockReturnValue({ logs: [], loading: false, error: null });
});

describe("character options menu wake-ups", () => {
  it("wakes the job that makes a recovery code when the character has none", () => {
    render(withWake(kebab({ canManageRecoveryCode: true })));
    expect(wake).toHaveBeenCalledWith(["registerRecoveryCode"]);
  });

  it("wakes the revoke job when the character has a recovery code", () => {
    render(withWake(kebab({ canManageRecoveryCode: true, recoveryCode: "DH-TEST-0001" })));
    expect(wake).toHaveBeenCalledWith(["revokeRecoveryCode"]);
  });

  it("wakes the release job for a player who can release", () => {
    render(withWake(kebab({ canPlayerRelease: true })));
    expect(wake).toHaveBeenCalledWith(["releaseCharacter"]);
  });

  it("wakes both jobs the menu offers together", () => {
    render(
      withWake(
        kebab({ canManageRecoveryCode: true, recoveryCode: "DH-TEST-0001", canPlayerRelease: true })
      )
    );
    expect(wake).toHaveBeenCalledWith(["revokeRecoveryCode", "releaseCharacter"]);
  });

  it("wakes nothing when the menu offers neither", () => {
    render(withWake(kebab()));
    expect(wake).not.toHaveBeenCalled();
  });
});

describe("form and tab wake-ups", () => {
  it("wakes the start job when the Begin Session form opens", () => {
    render(
      withWake(
        <BeginSessionForm
          characters={[{ id: "c1", characterName: "Vex" }]}
          onBegin={vi.fn()}
          onClose={vi.fn()}
        />
      )
    );
    expect(wake).toHaveBeenCalledWith(BEGIN_SESSION_JOBS);
  });

  it("wakes the custom item job when a custom item form opens", () => {
    render(withWake(<CustomRangedForm onAdd={vi.fn()} onCancel={vi.fn()} />));
    expect(wake).toHaveBeenCalledWith(CUSTOM_ITEM_FORM_JOBS);
  });

  it.each([
    ["trait", CustomTraitForm],
    ["Archeotech item", CustomArcheotechForm],
    ["armour piece", CustomPieceForm],
    ["implant", CustomImplantForm],
    ["psychic power", CustomPowerForm],
    ["grenade", CustomGrenadeForm],
    ["melee weapon", CustomMeleeForm],
    ["shield", CustomShieldForm],
    ["gear item", CustomGearForm],
    ["consumable", CustomConsumableForm],
    ["drug", CustomDrugForm],
  ] as const)("wakes the custom item job when the custom %s form opens", (_name, Form) => {
    const AnyForm = Form as unknown as React.ComponentType<{
      onAdd: () => void;
      onCancel: () => void;
    }>;
    render(withWake(<AnyForm onAdd={vi.fn()} onCancel={vi.fn()} />));

    expect(wake).toHaveBeenCalledWith(CUSTOM_ITEM_FORM_JOBS);
  });

  it("wakes the library jobs only once the Archive pop-up opens", async () => {
    const user = userEvent.setup();
    render(
      withWake(
        <ArchiveCustomItemButton
          name="Custom Auspex"
          busy={false}
          archiving={false}
          onArchive={vi.fn()}
        />
      )
    );
    expect(wake).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Archive" }));

    expect(wake).toHaveBeenCalledWith(CUSTOM_ITEM_LIBRARY_JOBS);
  });

  it("wakes the force release and force assign jobs when the Admin tab opens", () => {
    render(
      withWake(
        <AdminTab
          campaignId="campaign-1"
          character={{ id: "char-1", userId: "owner-1", isEditableByPlayer: true } as Character}
          ownerName="Alice"
          onDMForceRelease={vi.fn()}
          onDMForceAssign={vi.fn()}
          onDMToggleEdit={vi.fn()}
          memberIds={["uid-1"]}
        />
      )
    );
    expect(wake).toHaveBeenCalledWith(DM_ADMIN_JOBS);
  });
});
