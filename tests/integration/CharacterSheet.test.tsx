// tests/integration/CharacterSheet.test.tsx
//
// useCharacterSheet is mocked entirely (already has its own dedicated unit
// test). All 20 tab components, AdminTab, CompleteBackgroundSetupModal,
// SectionDrawer, and CharacterKebabContent are mocked too, each already has
// its own coverage. This file is scoped to
// CharacterSheet's own orchestration: loading/error/not-found states, the
// mandatory Background-setup gate, tab switching via the URL, the DM
// override bar, the kebab-content wiring, and the XP-reconciliation effect.
import { ServerWakeContext } from "../../src/context/useServerWake";
import { CHARACTER_SHEET_JOBS } from "../../src/context/wakeJobs";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import "@testing-library/jest-dom";
import type { Character } from "../../src/types/Character";
import { uiFloatingEdge } from "../../src/ui/styles/floatingStyles";
import { uiSquareButtonSize } from "../../src/ui/styles/sizeStyles";

const useCampaignCustomItemsRawMock = vi.fn<(...args: unknown[]) => unknown>(() => ({
  items: [],
  loading: false,
  error: null,
}));
vi.mock("../../src/hooks/useCampaignCustomItems", () => ({
  useCampaignCustomItemsRaw: (...args: unknown[]) => useCampaignCustomItemsRawMock(...args),
  CampaignCustomItemsScope: ({ children }: { children: React.ReactNode }) => children,
}));

const chatsState = vi.hoisted(() => ({
  value: { chats: [] as unknown[], loading: false, error: null as Error | null },
}));
vi.mock("../../src/context/useChatsContext", () => ({
  useChatsContext: () => chatsState.value,
}));
vi.mock("../../src/services/chatService", () => ({ clearChat: vi.fn() }));
vi.mock("../../src/components/Toast", () => ({
  useToast: () => ({ error: vi.fn(), success: vi.fn() }),
}));

const useCharacterSheetMock = vi.fn();
vi.mock("../../src/pages/CharacterSheet/useCharacterSheet", () => ({
  useCharacterSheet: (...args: unknown[]) => useCharacterSheetMock(...args),
}));

const setBackHrefMock = vi.fn();
const clearBackHrefMock = vi.fn();
const setKebabContentMock = vi.fn();
const clearKebabContentMock = vi.fn();
const setChatTargetMock = vi.fn();
const clearChatTargetMock = vi.fn();
const setHeaderTitleMock = vi.fn();
const clearHeaderTitleMock = vi.fn();
vi.mock("../../src/context/useHeaderExtension", () => ({
  useHeaderExtensionSetters: () => ({
    setBackHref: setBackHrefMock,
    clearBackHref: clearBackHrefMock,
    setKebabContent: setKebabContentMock,
    clearKebabContent: clearKebabContentMock,
    setChatTarget: setChatTargetMock,
    clearChatTarget: clearChatTargetMock,
    setHeaderTitle: setHeaderTitleMock,
    clearHeaderTitle: clearHeaderTitleMock,
  }),
}));

const useUserProfileMock = vi.fn();
const backgroundTabPropsMock = vi.fn();
vi.mock("../../src/hooks/useUserProfile", () => ({
  useUserProfile: (...args: unknown[]) => useUserProfileMock(...args),
}));

const getSpentXpMock = vi.fn();
const reconcileCharacterSpentXpMock = vi.fn();
const registerRecoveryCodeMock = vi.fn();
const revokeRecoveryCodeMock = vi.fn();
vi.mock("shared-rules", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared-rules")>();
  return {
    ...actual,
    getSpentXp: (...args: unknown[]) => getSpentXpMock(...args),
  };
});
vi.mock("../../src/services/characterService", () => ({
  reconcileCharacterSpentXp: (...args: unknown[]) => reconcileCharacterSpentXpMock(...args),
  registerRecoveryCode: (...args: unknown[]) => registerRecoveryCodeMock(...args),
  revokeRecoveryCode: (...args: unknown[]) => revokeRecoveryCodeMock(...args),
}));

vi.mock("../../src/pages/CharacterSheet/CharacterKebabContent", () => ({
  CharacterKebabContent: (props: Record<string, unknown>) => (
    <div>
      Mock CharacterKebabContent
      <button onClick={() => (props.onGenerateRecoveryCode as () => void)()}>Mock Generate</button>
      <button onClick={() => (props.onRequestRevoke as () => void)()}>Mock Revoke</button>
      <button onClick={() => (props.onPlayerRelease as () => void)()}>Mock Release</button>
    </div>
  ),
}));

vi.mock("../../src/pages/CharacterSheet/BackgroundTab/CompleteBackgroundSetupModal", () => ({
  CompleteBackgroundSetupModal: () => <div>Mock CompleteBackgroundSetupModal</div>,
}));

vi.mock("../../src/components/SectionDrawer", () => ({
  SectionDrawer: ({ onPageChange }: { onPageChange: (id: string) => void }) => (
    <div>
      <button onClick={() => onPageChange("skills")}>Mock Switch To Skills</button>
      <button onClick={() => onPageChange("archeotech")}>Mock Switch To Archeotech</button>
    </div>
  ),
}));

// One mock per tab, each rendering a distinguishable marker. vi.mock calls
// are hoisted by static analysis, so these must be literal top-level calls,
// not generated in a loop (a loop compiles fine but breaks at runtime since
// the hoist happens before the loop variable exists).
vi.mock("../../src/pages/CharacterSheet/VitalsTab", () => ({
  VitalsTab: () => <div>Mock VitalsTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/InsanityTab", () => ({
  InsanityTab: () => <div>Mock InsanityTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/CorruptionTab", () => ({
  CorruptionTab: () => <div>Mock CorruptionTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/CharacteristicsTab", async () => {
  const { useContext } = await import("react");
  const { FloatingSpotContext } = await import("../../src/context/FloatingSpotContext");
  return {
    CharacteristicsTab: () => {
      const spot = useContext(FloatingSpotContext);
      return (
        <>
          <div>Mock CharacteristicsTab</div>
          <output aria-label="floating spot">{spot ? "offered" : "none"}</output>
        </>
      );
    },
  };
});
vi.mock("../../src/pages/CharacterSheet/SkillsTab", async () => {
  const { useState } = await import("react");
  const { usePersonalNotesSaver } = await import("../../src/context/usePersonalNotesSaver");
  return {
    SkillsTab: () => {
      const savePersonalNotes = usePersonalNotesSaver();
      const [result, setResult] = useState("");
      const save = async (id: string) =>
        setResult(`saved: ${await savePersonalNotes?.("skills", id, "Hold the line")}`);
      return (
        <div>
          Mock SkillsTab
          <button onClick={() => void save("dodge")}>Mock Save Skill Note</button>
          <button onClick={() => void save("missing")}>Mock Save Missing Skill Note</button>
          <span>{result}</span>
        </div>
      );
    },
  };
});
vi.mock("../../src/mechanics/talents/TalentsTab", () => ({
  TalentsTab: (props: { onUpdateCharacter: (partial: Record<string, unknown>) => void }) => (
    <div>
      Mock TalentsTab
      <button
        onClick={() =>
          props.onUpdateCharacter({
            talentsAndTraits: { homeworld: "", talents: [], traits: [] },
          })
        }
      >
        Mock Drop Talents
      </button>
    </div>
  ),
}));
vi.mock("../../src/mechanics/eliteAdvances/ElitePackagesTab", () => ({
  ElitePackagesTab: () => <div>Mock ElitePackagesTab</div>,
}));
vi.mock("../../src/mechanics/eliteAdvances/EliteSkillsTab", () => ({
  EliteSkillsTab: () => <div>Mock EliteSkillsTab</div>,
}));
vi.mock("../../src/mechanics/eliteAdvances/EliteTalentsTab", () => ({
  EliteTalentsTab: () => <div>Mock EliteTalentsTab</div>,
}));
vi.mock("../../src/mechanics/traits/TraitsTab", () => ({
  TraitsTab: () => <div>Mock TraitsTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/WeaponsTab", () => ({
  WeaponsTab: () => <div>Mock WeaponsTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/ArmourTab", () => ({
  ArmourTab: () => <div>Mock ArmourTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/CyberneticsTab", () => ({
  CyberneticsTab: () => <div>Mock CyberneticsTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/PsychicTab", () => ({
  PsychicTab: () => <div>Mock PsychicTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/GearTab", () => ({
  GearTab: () => <div>Mock GearTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/DrugsTab", () => ({
  DrugsTab: () => <div>Mock DrugsTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/ExperienceTab", () => ({
  ExperienceTab: () => <div>Mock ExperienceTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/NotesTab", () => ({
  NotesTab: () => <div>Mock NotesTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/AdminTab", () => ({
  AdminTab: (props: Record<string, unknown>) => (
    <div>
      Mock AdminTab
      <button onClick={() => (props.onDMForceRelease as () => void)()}>Mock Force Release</button>
    </div>
  ),
}));
// Suspends until a test lets it through, to stand in for a tab that is still downloading.
const archeotechDownload = vi.hoisted(() => {
  const state = { finished: false, finish: () => {}, done: Promise.resolve() };
  state.done = new Promise<void>((resolve) => {
    state.finish = () => {
      state.finished = true;
      resolve();
    };
  });
  return state;
});
vi.mock("../../src/pages/CharacterSheet/ArcheotechTab", () => ({
  ArcheotechTab: () => {
    if (!archeotechDownload.finished) throw archeotechDownload.done;
    return <div>Mock ArcheotechTab</div>;
  },
}));
vi.mock("../../src/pages/CharacterSheet/BackgroundTab", () => ({
  BackgroundTab: (props: Record<string, unknown>) => {
    backgroundTabPropsMock(props);
    return <div>Mock BackgroundTab</div>;
  },
}));
vi.mock("../../src/pages/CharacterSheet/WeaponTrainingTab", () => ({
  WeaponTrainingTab: () => <div>Mock WeaponTrainingTab</div>,
}));
vi.mock("../../src/pages/CharacterSheet/CompanionsTab", () => ({
  CompanionsTab: () => <div>Mock CompanionsTab</div>,
}));

import CharacterSheet from "../../src/pages/CharacterSheet";

function character(over: Partial<Character> = {}): Character {
  return {
    id: "char-1",
    campaignId: "campaign-1",
    userId: "player-1",
    recoveryCode: "DH-AAAA-BBBB",
    backgroundComplete: true,
    header: { characterName: "Vex", career: "Guardsman", rank: "Trooper" },
    talentsAndTraits: { homeworld: "", talents: [], traits: [] },
    experience: { ranks: [], total: 500, spent: 200 },
    ...over,
  } as Character;
}

function baseSheetResult(overrides: Record<string, unknown> = {}) {
  return {
    path: { campaignId: "campaign-1", characterId: "char-1" },
    character: character(),
    characterLoading: false,
    characterError: null,
    isDM: false,
    isDMLoading: false,
    memberIds: [],
    getCharField: vi.fn(() => ({ base: 30, advances: 0 })),
    getEffectiveCharTotal: vi.fn(() => 30),
    getCharBonus: vi.fn(() => 3),
    updateCharacteristic: vi.fn(),
    updateField: vi.fn(),
    updateFields: vi.fn(),
    releaseCharacter: vi.fn(),
    dmForceRelease: vi.fn(),
    dmForceAssign: vi.fn(),
    dmToggleEdit: vi.fn(),
    allowedToEdit: true,
    isOwner: true,
    canPlayerRelease: false,
    isReleasing: false,
    isDmForceReleasing: false,
    isDmForceAssigning: false,
    isDmTogglingEdit: false,
    isUpdating: false,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
  useUserProfileMock.mockReturnValue({ firstName: null, loading: false, error: null });
  getSpentXpMock.mockReturnValue(200);
  reconcileCharacterSpentXpMock.mockResolvedValue(undefined);
  useCharacterSheetMock.mockReturnValue(baseSheetResult());
  useCampaignCustomItemsRawMock.mockReturnValue({ items: [], loading: false, error: null });
  chatsState.value = { chats: [], loading: false, error: null };
});

const wakeServer = vi.fn();

function renderSheet(initialPath = "/campaign/campaign-1/character/char-1?tab=stats") {
  const renderRoutes = () => (
    <ServerWakeContext.Provider value={wakeServer}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/campaign/:campaignId/character/:characterId"
            element={<CharacterSheet effectiveUserId="player-1" effectiveUserFirstName="Iris" />}
          />
          <Route path="/" element={<div>Mock Shared Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </ServerWakeContext.Provider>
  );
  const view = render(renderRoutes());
  return {
    ...view,
    rerenderSheet: () => view.rerender(renderRoutes()),
  };
}

describe("CharacterSheet server wake-ups", () => {
  it("wakes the save, XP and number jobs when a character sheet opens", () => {
    wakeServer.mockClear();
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ path: null }));

    renderSheet();

    expect(wakeServer).toHaveBeenCalledWith(CHARACTER_SHEET_JOBS);
  });
});

describe("CharacterSheet loading/error states", () => {
  it("shows Invalid Character Route when path is null", () => {
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ path: null }));
    renderSheet();
    expect(screen.getByRole("heading", { name: "Invalid Character Route" })).toBeInTheDocument();
  });

  function expectNothingShown() {
    expect(screen.queryByText("Loading character…")).not.toBeInTheDocument();
    expect(screen.queryByText("Character not found.")).not.toBeInTheDocument();
    expect(screen.queryByText("Mock CharacteristicsTab")).not.toBeInTheDocument();
  }

  it("shows nothing, not even loading text, while the character loads", () => {
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ characterLoading: true }));
    renderSheet();
    expectNothingShown();
  });

  it("shows nothing while the DM check is still loading", () => {
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ isDMLoading: true }));
    renderSheet();
    expectNothingShown();
  });

  it("shows nothing while custom items are still loading", () => {
    useCampaignCustomItemsRawMock.mockReturnValue({ items: [], loading: true, error: null });
    renderSheet();
    expectNothingShown();
  });

  it("keeps the release transition neutral if access is revoked before navigation completes", async () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({
        character: undefined,
        characterError: new Error("permission-denied"),
        isReleasing: true,
      })
    );
    renderSheet();

    expect(await screen.findByRole("status", { name: "Loading" })).toHaveClass(
      "fixed",
      "inset-x-0",
      "bottom-0"
    );
    expect(screen.queryByText("Releasing character…")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Unable to Load This Character" })
    ).not.toBeInTheDocument();
  });

  it("shows an error state", () => {
    const initialAccessError = Object.assign(new Error("permission-denied"), {
      code: "permission-denied",
    });
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: null, characterError: initialAccessError })
    );
    renderSheet();
    expect(
      screen.getByRole("heading", { name: "Unable to Load This Character" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "You may no longer have access, or there may be a temporary connection problem."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Return to Dashboard" })).toBeInTheDocument();
  });

  it("returns to the dashboard when access is revoked after the character loaded", async () => {
    let sheetResult = baseSheetResult();
    useCharacterSheetMock.mockImplementation(() => sheetResult);
    const { rerenderSheet } = renderSheet();

    expect(screen.getByText("Mock CharacteristicsTab")).toBeInTheDocument();
    await waitFor(() => expect(setKebabContentMock).toHaveBeenCalled());

    const revokedError = Object.assign(new Error("permission-denied"), {
      code: "permission-denied",
    });
    sheetResult = baseSheetResult({ character: null, characterError: revokedError });
    rerenderSheet();

    expect(await screen.findByText("Mock Shared Dashboard")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Unable to Load This Character" })
    ).not.toBeInTheDocument();
  });

  it("shows Character not found when there is no character", () => {
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ character: undefined }));
    renderSheet();
    expect(screen.getByText("Character not found.")).toBeInTheDocument();
  });
});

describe("CharacterSheet owner profile subscription", () => {
  it("reuses the account profile when the effective user owns the character", () => {
    renderSheet();

    expect(useUserProfileMock).toHaveBeenCalledWith(null);
  });

  it("subscribes to another player's profile when viewing their character", () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: character({ userId: "player-2" }) })
    );

    renderSheet();

    expect(useUserProfileMock).toHaveBeenCalledWith("player-2");
  });

  it("passes the effective owner's live name separately from the displayed value", () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=background");

    expect(backgroundTabPropsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        playerName: "Iris",
        hasLivePlayerName: true,
        playerNameProfileUnresolved: false,
      })
    );
  });

  it("keeps a stored fallback distinguishable while another owner's profile is loading", () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({
        character: character({
          userId: "player-2",
          header: { characterName: "Vex", playerName: "Temporary Name" },
        }),
      })
    );
    useUserProfileMock.mockReturnValue({ firstName: null, loading: true, error: null });

    renderSheet("/campaign/campaign-1/character/char-1?tab=background");

    expect(backgroundTabPropsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        playerName: "Temporary Name",
        hasLivePlayerName: false,
        playerNameProfileUnresolved: true,
      })
    );
  });
});

describe("CharacterSheet Background setup gate", () => {
  it("shows the mandatory setup modal for a player with an incomplete Background", () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: character({ backgroundComplete: false }), isDM: false })
    );
    renderSheet();
    expect(screen.getByText("Mock CompleteBackgroundSetupModal")).toBeInTheDocument();
  });

  it("never gates the DM, even with an incomplete Background", () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: character({ backgroundComplete: false }), isDM: true })
    );
    renderSheet();
    expect(screen.queryByText("Mock CompleteBackgroundSetupModal")).not.toBeInTheDocument();
  });

  it.each([false, true])(
    "passes Background confirmation (%s) to the DM's Background tab",
    async (backgroundComplete) => {
      useCharacterSheetMock.mockReturnValue(
        baseSheetResult({ character: character({ backgroundComplete }), isDM: true })
      );
      renderSheet("/campaign/campaign-1/character/char-1?tab=background");

      await screen.findByText("Mock BackgroundTab");
      expect(backgroundTabPropsMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ backgroundComplete })
      );
    }
  );
});

describe("CharacterSheet header button and back", () => {
  it("points the header button at the campaign's Party page", () => {
    renderSheet();

    expect(setBackHrefMock).toHaveBeenLastCalledWith("/campaign/campaign-1");
  });

  it("adds no history entry of its own, so the back button can leave the sheet", () => {
    const pushState = vi.spyOn(window.history, "pushState");

    renderSheet("/campaign/campaign-1/character/char-1");

    expect(pushState).not.toHaveBeenCalled();
    pushState.mockRestore();
  });
});

describe("CharacterSheet tabs", () => {
  it("defaults to the stats tab", () => {
    renderSheet("/campaign/campaign-1/character/char-1");
    expect(screen.getByText("Mock CharacteristicsTab")).toBeInTheDocument();
  });

  it("renders whichever tab the ?tab= URL param names", () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=skills");
    expect(screen.getByText("Mock SkillsTab")).toBeInTheDocument();
    expect(screen.queryByText("Mock CharacteristicsTab")).not.toBeInTheDocument();
  });

  it("loads a deferred tab directly from its ?tab= URL", async () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=weapons");

    expect(screen.queryByText("Loading section…")).not.toBeInTheDocument();
    expect(await screen.findByText("Mock WeaponsTab")).toBeInTheDocument();
    expect(screen.queryByText("Mock CharacteristicsTab")).not.toBeInTheDocument();
  });

  it.each([
    ["xp", "Mock ExperienceTab"],
    ["training", "Mock WeaponTrainingTab"],
  ])("loads the deferred %s tab directly from its ?tab= URL", async (tab, text) => {
    renderSheet(`/campaign/campaign-1/character/char-1?tab=${tab}`);

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryByText("Mock CharacteristicsTab")).not.toBeInTheDocument();
  });

  it("switches tabs when the drawer requests a change", async () => {
    const user = userEvent.setup();
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    await user.click(screen.getByRole("button", { name: "Mock Switch To Skills" }));

    expect(screen.getByText("Mock SkillsTab")).toBeInTheDocument();
  });

  it("covers everything below the top bar while a tab downloads, the side menu included", async () => {
    const user = userEvent.setup();
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    await user.click(screen.getByRole("button", { name: "Mock Switch To Archeotech" }));

    expect(await screen.findByRole("status", { name: "Loading" })).toHaveClass(
      "fixed",
      "inset-x-0",
      "bottom-0"
    );
    expect(screen.getByText("Mock CharacteristicsTab")).toBeInTheDocument();
    expect(screen.getByText("Mock Switch To Skills").closest("[inert]")).not.toBeNull();
    expect(document.body.style.overflow).toBe("hidden");

    await act(async () => {
      archeotechDownload.finish();
    });

    expect(await screen.findByText("Mock ArcheotechTab")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();
    expect(screen.getByText("Mock Switch To Skills").closest("[inert]")).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });

  it("shows the character's name in the top bar and the tab name as the heading", () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    expect(setHeaderTitleMock).toHaveBeenCalledWith("Vex");
    expect(screen.getByRole("heading", { level: 2, name: "Characteristics" })).toBeInTheDocument();
  });

  it("shows Unnamed Character in the top bar when the character has no name yet", () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({
        character: character({
          header: {
            characterName: "",
            career: "Guardsman",
            rank: "Trooper",
          } as Character["header"],
        }),
      })
    );
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    expect(setHeaderTitleMock).toHaveBeenCalledWith("Unnamed Character");
  });

  it("only renders the Admin tab for the DM", () => {
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ isDM: true }));
    renderSheet("/campaign/campaign-1/character/char-1?tab=admin");
    expect(screen.getByText("Mock AdminTab")).toBeInTheDocument();
  });

  it("returns a player who enters the Admin URL to Characteristics", async () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=admin");

    expect(await screen.findByText("Mock CharacteristicsTab")).toBeInTheDocument();
    expect(screen.queryByText("Mock AdminTab")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Admin" })).not.toBeInTheDocument();
  });

  it("returns an unknown tab URL to Characteristics", async () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=not-a-real-tab");

    expect(await screen.findByText("Mock CharacteristicsTab")).toBeInTheDocument();
  });

  it("has no Messages button of its own, because the header carries it", () => {
    renderSheet();

    expect(screen.queryByRole("button", { name: "Messages" })).not.toBeInTheDocument();
  });

  it("publishes the character's chat for the header Messages button", () => {
    renderSheet();

    expect(setChatTargetMock).toHaveBeenCalledWith({
      campaignId: "campaign-1",
      characterId: "char-1",
      playerAccountId: "player-1",
      characterName: "Vex",
    });
  });

  it("publishes no player for an unclaimed character", () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: character({ userId: null }) })
    );
    renderSheet();

    expect(setChatTargetMock).toHaveBeenCalledWith(
      expect.objectContaining({ playerAccountId: null })
    );
  });

  it("publishes nothing while the character is still loading", () => {
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ character: null }));
    renderSheet();

    expect(setChatTargetMock).not.toHaveBeenCalled();
  });

  it("clears the chat target when the sheet closes", () => {
    const view = renderSheet();
    expect(clearChatTargetMock).not.toHaveBeenCalled();

    view.unmount();

    expect(clearChatTargetMock).toHaveBeenCalled();
  });
});

describe("CharacterSheet Scroll to top", () => {
  it("appears once the sheet is scrolled down, 8 pixels from the right edge", () => {
    renderSheet();
    expect(screen.queryByRole("button", { name: "Scroll to top" })).not.toBeInTheDocument();

    Object.defineProperty(window, "scrollY", { configurable: true, value: 300 });
    fireEvent.scroll(window);

    expect(screen.getByRole("button", { name: "Scroll to top" })).toHaveClass(
      "fixed",
      "bottom-6",
      uiFloatingEdge,
      ...uiSquareButtonSize.split(" ")
    );
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
  });
});

describe("CharacterSheet for the DM", () => {
  it("has no DM View bar and no read-only toggle for a player", () => {
    renderSheet();

    expect(screen.queryByText("DM View")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enable editing mode" })).not.toBeInTheDocument();
  });

  it("has no DM View bar and no read-only toggle for the DM, who always edits", () => {
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ isDM: true }));
    renderSheet();

    expect(screen.queryByText("DM View")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enable editing mode" })).not.toBeInTheDocument();
  });
});

describe("CharacterSheet kebab content", () => {
  it("wires the generate recovery-code callback", async () => {
    const user = userEvent.setup();
    renderSheet();

    await waitFor(() => expect(setKebabContentMock).toHaveBeenCalled());
    const kebabContent = setKebabContentMock.mock.calls.at(-1)?.[0];
    render(kebabContent);

    await user.click(screen.getByText("Mock Generate"));
    expect(registerRecoveryCodeMock).toHaveBeenCalledWith("campaign-1", "char-1");
  });

  it("returns to the player dashboard after a successful release", async () => {
    const user = userEvent.setup();
    const releaseCharacter = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ canPlayerRelease: true, releaseCharacter })
    );
    renderSheet();

    await waitFor(() => expect(setKebabContentMock).toHaveBeenCalled());
    render(setKebabContentMock.mock.calls.at(-1)?.[0]);
    await user.click(screen.getByText("Mock Release"));
    await user.click(screen.getByRole("button", { name: "Release" }));

    expect(releaseCharacter).toHaveBeenCalledOnce();
    expect(await screen.findByText("Mock Shared Dashboard")).toBeInTheDocument();
  });

  it("stays on the character sheet with the question open when release fails", async () => {
    const user = userEvent.setup();
    const releaseCharacter = vi.fn().mockResolvedValue(false);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ canPlayerRelease: true, releaseCharacter })
    );
    renderSheet();

    await waitFor(() => expect(setKebabContentMock).toHaveBeenCalled());
    render(setKebabContentMock.mock.calls.at(-1)?.[0]);
    await user.click(screen.getByText("Mock Release"));
    await user.click(screen.getByRole("button", { name: "Release" }));

    expect(releaseCharacter).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.getByRole("button", { name: "Release" })).toBeEnabled());
    expect(screen.getByRole("dialog", { name: "Release This Character?" })).toBeInTheDocument();
    expect(screen.queryByText("Mock Shared Dashboard")).not.toBeInTheDocument();
    expect(screen.getByText("Mock CharacteristicsTab")).toBeInTheDocument();
  });
});

async function openRevoke(user: ReturnType<typeof userEvent.setup>) {
  await waitFor(() => expect(setKebabContentMock).toHaveBeenCalled());
  render(setKebabContentMock.mock.calls.at(-1)?.[0]);
  await user.click(screen.getByText("Mock Revoke"));
}

describe("CharacterSheet revoke pop-up", () => {
  it("asks before revoking and revokes nothing until the DM confirms", async () => {
    const user = userEvent.setup();
    renderSheet();

    await openRevoke(user);

    expect(screen.getByRole("dialog", { name: "Revoke Recovery Code?" })).toBeInTheDocument();
    expect(revokeRecoveryCodeMock).not.toHaveBeenCalled();
  });

  it("does nothing when the DM cancels", async () => {
    const user = userEvent.setup();
    renderSheet();

    await openRevoke(user);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(revokeRecoveryCodeMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("revokes the code and closes once the DM confirms", async () => {
    const user = userEvent.setup();
    revokeRecoveryCodeMock.mockResolvedValueOnce(undefined);
    renderSheet();

    await openRevoke(user);
    const dialog = screen.getByRole("dialog", { name: "Revoke Recovery Code?" });
    await user.click(within(dialog).getByRole("button", { name: "Revoke" }));

    expect(revokeRecoveryCodeMock).toHaveBeenCalledWith("campaign-1", "char-1");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("keeps the pop-up open when the revoke fails", async () => {
    const user = userEvent.setup();
    revokeRecoveryCodeMock.mockRejectedValueOnce(new Error("Failed to reach the server."));
    renderSheet();

    await openRevoke(user);
    const dialog = screen.getByRole("dialog", { name: "Revoke Recovery Code?" });
    await user.click(within(dialog).getByRole("button", { name: "Revoke" }));

    await waitFor(() => expect(revokeRecoveryCodeMock).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(within(dialog).getByRole("button", { name: "Revoke" })).toBeEnabled()
    );
    expect(screen.getByRole("dialog", { name: "Revoke Recovery Code?" })).toBeInTheDocument();
  });
});

const RELEASE_CHAT = {
  id: "campaign-1__char-1__player-1",
  campaignId: "campaign-1",
  characterId: "char-1",
  playerAccountId: "player-1",
  role: "player",
  otherAccountId: "dm-1",
  otherName: "Marcus",
  campaignName: "Calixis",
  characterName: "Vex",
  lastMessage: "Hello",
  lastTimestamp: null,
  unreadCount: 0,
  closed: false,
};

async function openPlayerRelease(user: ReturnType<typeof userEvent.setup>) {
  await waitFor(() => expect(setKebabContentMock).toHaveBeenCalled());
  render(setKebabContentMock.mock.calls.at(-1)?.[0]);
  await user.click(screen.getByText("Mock Release"));
}

describe("CharacterSheet release pop-ups", () => {
  it("asks before releasing and releases nothing until the player confirms", async () => {
    const user = userEvent.setup();
    const releaseCharacter = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ canPlayerRelease: true, releaseCharacter })
    );
    renderSheet();

    await openPlayerRelease(user);

    expect(screen.getByRole("dialog", { name: "Release This Character?" })).toBeInTheDocument();
    expect(releaseCharacter).not.toHaveBeenCalled();
  });

  it("does nothing when the player cancels the confirmation", async () => {
    const user = userEvent.setup();
    const releaseCharacter = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ canPlayerRelease: true, releaseCharacter })
    );
    renderSheet();

    await openPlayerRelease(user);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(releaseCharacter).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks whether to keep the chat, and only leaves the sheet once the player has chosen", async () => {
    const user = userEvent.setup();
    chatsState.value = { chats: [RELEASE_CHAT], loading: false, error: null };
    const releaseCharacter = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ canPlayerRelease: true, releaseCharacter })
    );
    renderSheet();

    await openPlayerRelease(user);
    await user.click(screen.getByRole("button", { name: "Release" }));

    expect(await screen.findByRole("dialog", { name: "Keep Your Chat?" })).toBeInTheDocument();
    expect(screen.queryByText("Mock Shared Dashboard")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keep My Chat" }));

    expect(await screen.findByText("Mock Shared Dashboard")).toBeInTheDocument();
  });

  it("keeps the question open when the release has already cost the player access to the character", async () => {
    const user = userEvent.setup();
    chatsState.value = { chats: [RELEASE_CHAT], loading: false, error: null };
    const releaseCharacter = vi.fn(async () => {
      useCharacterSheetMock.mockReturnValue(
        baseSheetResult({
          canPlayerRelease: true,
          releaseCharacter,
          characterError: Object.assign(new Error("denied"), { code: "permission-denied" }),
        })
      );
      return true;
    });
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ canPlayerRelease: true, releaseCharacter })
    );
    renderSheet();

    await openPlayerRelease(user);
    await user.click(screen.getByRole("button", { name: "Release" }));

    expect(await screen.findByRole("dialog", { name: "Keep Your Chat?" })).toBeInTheDocument();
    expect(screen.queryByText("Mock Shared Dashboard")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keep My Chat" }));

    expect(await screen.findByText("Mock Shared Dashboard")).toBeInTheDocument();
  });

  it("asks the DM to confirm a force release before it runs, and the DM stays on the sheet", async () => {
    const user = userEvent.setup();
    const dmForceRelease = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ isDM: true, dmForceRelease }));
    renderSheet("/campaign/campaign-1/character/char-1?tab=admin");

    await user.click(screen.getByText("Mock Force Release"));

    expect(
      screen.getByRole("dialog", { name: "Force Release This Character?" })
    ).toBeInTheDocument();
    expect(dmForceRelease).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Force release" }));

    await waitFor(() => expect(dmForceRelease).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("Mock AdminTab")).toBeInTheDocument();
  });

  it("asks the DM whether to keep their chat after a force release", async () => {
    const user = userEvent.setup();
    chatsState.value = { chats: [{ ...RELEASE_CHAT, role: "dm" }], loading: false, error: null };
    const dmForceRelease = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ isDM: true, dmForceRelease }));
    renderSheet("/campaign/campaign-1/character/char-1?tab=admin");

    await user.click(screen.getByText("Mock Force Release"));
    await user.click(screen.getByRole("button", { name: "Force release" }));

    expect(await screen.findByRole("dialog", { name: "Keep Your Chat?" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keep My Chat" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("Mock AdminTab")).toBeInTheDocument();
  });
});

describe("CharacterSheet XP reconciliation", () => {
  it("reconciles spent XP when the computed value differs from what's stored", async () => {
    getSpentXpMock.mockReturnValue(999);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({
        character: character({ experience: { ranks: [], total: 500, spent: 200 } }),
      })
    );
    renderSheet();

    await waitFor(() =>
      expect(reconcileCharacterSpentXpMock).toHaveBeenCalledWith("campaign-1", "char-1")
    );
  });

  it("does not reconcile when the computed value already matches", async () => {
    getSpentXpMock.mockReturnValue(200);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({
        character: character({ experience: { ranks: [], total: 500, spent: 200 } }),
      })
    );
    renderSheet();

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(reconcileCharacterSpentXpMock).not.toHaveBeenCalled();
  });

  it("does not reconcile when the viewer isn't allowed to edit", async () => {
    getSpentXpMock.mockReturnValue(999);
    useCharacterSheetMock.mockReturnValue(baseSheetResult({ allowedToEdit: false }));
    renderSheet();

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(reconcileCharacterSpentXpMock).not.toHaveBeenCalled();
  });
});

describe("CharacterSheet personal notes", () => {
  const skills = [
    { id: "dodge", name: "Dodge", level: "trained" },
    { id: "awareness", name: "Awareness", level: "trained", personalNotes: "Keep watch" },
  ] as unknown as Character["skills"];

  function renderSkillsSheet(patchFieldWithResult: ReturnType<typeof vi.fn>) {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: character({ skills }), patchFieldWithResult })
    );
    renderSheet("/campaign/campaign-1/character/char-1?tab=skills");
  }

  it("saves the note of one skill through the skills handler and leaves the others alone", async () => {
    const user = userEvent.setup();
    const patchFieldWithResult = vi.fn().mockResolvedValue(true);
    renderSkillsSheet(patchFieldWithResult);

    await user.click(await screen.findByRole("button", { name: "Mock Save Skill Note" }));

    expect(await screen.findByText("saved: true")).toBeInTheDocument();
    expect(patchFieldWithResult).toHaveBeenCalledWith(
      "skills",
      [{ ...skills[0], personalNotes: "Hold the line" }, skills[1]],
      undefined
    );
  });

  it("reports a failed save to the pop-up", async () => {
    const user = userEvent.setup();
    renderSkillsSheet(vi.fn().mockResolvedValue(false));

    await user.click(await screen.findByRole("button", { name: "Mock Save Skill Note" }));

    expect(await screen.findByText("saved: false")).toBeInTheDocument();
  });

  it("saves nothing for an entry that is no longer on the character", async () => {
    const user = userEvent.setup();
    const patchFieldWithResult = vi.fn().mockResolvedValue(true);
    renderSkillsSheet(patchFieldWithResult);

    await user.click(await screen.findByRole("button", { name: "Mock Save Missing Skill Note" }));

    expect(await screen.findByText("saved: false")).toBeInTheDocument();
    expect(patchFieldWithResult).not.toHaveBeenCalled();
  });
});

describe("CharacterSheet talent saves", () => {
  const hardy = {
    homeworld: "",
    talents: [{ uid: "s1", talentId: "sound-constitution", name: "Sound Constitution" }],
    traits: [],
  };
  const wounds = { total: 10, current: 11, criticalDamage: 0, fatigue: 0 };
  const hurt = () => character({ talentsAndTraits: hardy, wounds, fate: { total: 2, current: 1 } });

  it("lowers current Wounds in the same save as a talent change that lowers the total", async () => {
    const user = userEvent.setup();
    const patchFieldsWithResult = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: hurt(), patchFieldsWithResult })
    );
    renderSheet("/campaign/campaign-1/character/char-1?tab=talents");

    await user.click(await screen.findByRole("button", { name: "Mock Drop Talents" }));

    expect(patchFieldsWithResult).toHaveBeenCalledWith({
      talentsAndTraits: { homeworld: "", talents: [], traits: [] },
      wounds: { ...wounds, current: 10 },
    });
  });

  it("does the same for a talent block saved on its own", async () => {
    const patchField = vi.fn().mockResolvedValue(true);
    const patchFields = vi.fn().mockResolvedValue(undefined);
    const patchFieldsWithResult = vi.fn().mockResolvedValue(true);
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({ character: hurt(), patchField, patchFields, patchFieldsWithResult })
    );
    renderSheet("/campaign/campaign-1/character/char-1?tab=background");
    await screen.findByText("Mock BackgroundTab");
    const props = backgroundTabPropsMock.mock.lastCall![0] as {
      onUpdateTalents: (next: unknown) => unknown;
    };

    await act(async () => {
      await props.onUpdateTalents({ homeworld: "", talents: [], traits: [] });
    });

    expect(patchFieldsWithResult).toHaveBeenCalledWith(
      expect.objectContaining({ wounds: { ...wounds, current: 10 } })
    );
    expect(patchField).not.toHaveBeenCalled();
  });
});

describe("CharacterSheet name in the top bar", () => {
  it("puts the character's name in the top bar", () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    expect(setHeaderTitleMock).toHaveBeenCalledWith("Vex");
  });

  it("puts Unnamed Character in the top bar when the character has no name yet", () => {
    useCharacterSheetMock.mockReturnValue(
      baseSheetResult({
        character: character({
          header: {
            characterName: "",
            career: "Guardsman",
            rank: "Trooper",
          } as Character["header"],
        }),
      })
    );
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    expect(setHeaderTitleMock).toHaveBeenCalledWith("Unnamed Character");
  });

  it("clears the name from the top bar when the sheet closes", () => {
    const view = renderSheet("/campaign/campaign-1/character/char-1?tab=stats");
    expect(clearHeaderTitleMock).not.toHaveBeenCalled();

    view.unmount();

    expect(clearHeaderTitleMock).toHaveBeenCalled();
  });

  it("draws no big name title above the tab heading", () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    expect(screen.queryByRole("heading", { level: 1, name: "Vex" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Characteristics" })).toBeInTheDocument();
  });
});

describe("CharacterSheet floating spot", () => {
  it("offers the open tab a place for its floating button, outside the tab", () => {
    renderSheet("/campaign/campaign-1/character/char-1?tab=stats");

    expect(screen.getByLabelText("floating spot")).toHaveTextContent("offered");
  });
});
