// tests/integration/Dashboard.test.tsx
//
// PortraitUpload, RecoveryBackupBanner, and ClaimPreview are
// all mocked, each already has its own dedicated test file. useRecoveryLookup
// and the claim service are also mocked directly, same reasoning. This file is
// scoped to Dashboard's own orchestration: DM campaign
// CRUD (create/edit/archive/delete-with-preflight-progress/restore), the player
// campaign list, and the claim-a-character flow including the
// ?code= URL auto-lookup.
import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { User } from "firebase/auth";
import "@testing-library/jest-dom";

const navigateMock = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

const useCampaignsContextMock = vi.fn();
const archivedStateMock = vi.fn();
vi.mock("../../src/context/useCampaignsContext", () => ({
  useCampaignsContext: () => {
    const archived = archivedStateMock();
    return {
      archivedCampaigns: archived.campaigns,
      archivedLoading: archived.loading,
      archivedError: archived.error,
      ...useCampaignsContextMock(),
    };
  },
}));

const chatsState = vi.hoisted(() => ({
  value: { chats: [] as unknown[], loading: false, error: null as Error | null },
}));
vi.mock("../../src/context/useChatsContext", () => ({
  useChatsContext: () => chatsState.value,
}));
vi.mock("../../src/services/chatService", () => ({ clearChat: vi.fn() }));

const useRecoveryLookupMock = vi.fn();
const resetRecoveryLookupMock = vi.fn();
vi.mock("../../src/hooks/useRecoveryLookup", () => ({
  useRecoveryLookup: () => useRecoveryLookupMock(),
}));

const claimCharacterMock = vi.fn();
vi.mock("../../src/services/characterService", () => ({
  claimCharacter: (...args: unknown[]) => claimCharacterMock(...args),
}));

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastWarning = vi.fn();
vi.mock("../../src/components/Toast", () => ({
  useToast: () => ({ error: mockToastError, success: mockToastSuccess, warning: mockToastWarning }),
}));

const createCampaignMock = vi.fn();
const updateCampaignDetailsMock = vi.fn();
const archiveCampaignMock = vi.fn();
const restoreCampaignMock = vi.fn();
const preflightCampaignDeletionMock = vi.fn();
const deleteCampaignMock = vi.fn();
vi.mock("../../src/services/campaignService", () => ({
  createCampaign: (...args: unknown[]) => createCampaignMock(...args),
  updateCampaignDetails: (...args: unknown[]) => updateCampaignDetailsMock(...args),
  archiveCampaign: (...args: unknown[]) => archiveCampaignMock(...args),
  restoreCampaign: (...args: unknown[]) => restoreCampaignMock(...args),
  preflightCampaignDeletion: (...args: unknown[]) => preflightCampaignDeletionMock(...args),
  deleteCampaign: (...args: unknown[]) => deleteCampaignMock(...args),
}));

vi.mock("../../src/components/PortraitUpload", () => ({
  PortraitUpload: () => <div>Mock Portrait</div>,
}));

vi.mock("../../src/components/RecoveryBackupBanner", () => ({
  RecoveryBackupBanner: () => <div>Mock RecoveryBackupBanner</div>,
}));

vi.mock("../../src/pages/ClaimCharacter/ClaimPreview", () => ({
  ClaimPreview: ({ characterName, onClaim }: { characterName: string; onClaim: () => void }) => (
    <div>
      Mock ClaimPreview: {characterName}
      <button onClick={onClaim}>Mock Claim</button>
    </div>
  ),
}));

import Dashboard from "../../src/pages/Dashboard";
import { AppHeader } from "../../src/components/AppHeader";
import { HeaderExtensionProvider } from "../../src/context/HeaderExtensionContext";
import { ServerWakeContext } from "../../src/context/useServerWake";
import {
  CLAIM_CHARACTER_JOBS,
  CREATE_CAMPAIGN_JOBS,
  DELETE_CAMPAIGN_JOBS,
  MANAGE_CAMPAIGN_JOBS,
} from "../../src/context/wakeJobs";
import type { CampaignWithId } from "../../src/types/Firestore";
import { swipeLeft } from "../utils/swipe";
import {
  uiDesktopColumnDivider,
  uiCampaignRowName,
  uiCampaignRowNameText,
  uiDesktopColumnsPageHeight,
  uiDividedRowList,
  uiRoundedDividedEntry,
  uiRuledHeadingRow,
} from "../../src/ui/styles/editableStyles";
import { uiPrimaryActionButton } from "../../src/ui/styles/buttonStyles";
import { colourTextMuted } from "../../src/ui/styles/colourTokens";
import { uiFloatingActionRoom } from "../../src/ui/styles/floatingStyles";

const user1 = { uid: "user-1" } as User;
const desktopMatchMedia = window.matchMedia;

function dmCampaign(over: Partial<CampaignWithId> = {}): CampaignWithId {
  return { id: "campaign-1", name: "The Lathe Run", dmId: "user-1", ...over } as CampaignWithId;
}

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location-search">{location.search}</span>;
}

const wakeServer = vi.fn();

function renderDashboard(
  props: Partial<React.ComponentProps<typeof Dashboard>> = {},
  initialEntry = "/"
) {
  render(
    <ServerWakeContext.Provider value={wakeServer}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Dashboard user={user1} effectiveUserId="user-1" firstName="Alice" {...props} />
        <LocationProbe />
      </MemoryRouter>
    </ServerWakeContext.Provider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  useCampaignsContextMock.mockReturnValue({
    dmCampaigns: [],
    playerCampaigns: [],
    dmLoading: false,
    playerLoading: false,
    dmError: null,
    playerError: null,
  });
  archivedStateMock.mockReturnValue({ campaigns: [], loading: false, error: null });
  chatsState.value = { chats: [], loading: false, error: null };
  useRecoveryLookupMock.mockReturnValue({
    loading: false,
    error: null,
    data: null,
    lookup: vi.fn(),
    reset: resetRecoveryLookupMock,
  });
});

afterEach(() => {
  window.matchMedia = desktopMatchMedia;
});

it("shows the personalized dashboard heading only in the app header", () => {
  render(
    <MemoryRouter>
      <HeaderExtensionProvider>
        <AppHeader currentPath="/" onOpenSettings={vi.fn()} />
        <main>
          <Dashboard user={user1} effectiveUserId="user-1" firstName="Cormac" />
        </main>
      </HeaderExtensionProvider>
    </MemoryRouter>
  );

  const heading = screen.getByRole("heading", { level: 1, name: "Cormac's Dashboard" });
  expect(screen.getByRole("banner")).toContainElement(heading);
  expect(screen.queryByText("Dark Heresy Manager")).not.toBeInTheDocument();
});

describe("Dashboard server wake-ups", () => {
  it("wakes the create job only when the Create Campaign form opens", async () => {
    const user = userEvent.setup();
    renderDashboard();
    expect(wakeServer).not.toHaveBeenCalledWith(CREATE_CAMPAIGN_JOBS);

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));

    expect(wakeServer).toHaveBeenCalledWith(CREATE_CAMPAIGN_JOBS);
  });

  it("wakes the lookup and claim jobs only when the Claim a Character form opens", async () => {
    const user = userEvent.setup();
    renderDashboard();
    expect(wakeServer).not.toHaveBeenCalledWith(CLAIM_CHARACTER_JOBS);

    await user.click(screen.getByRole("button", { name: "Claim a Character" }));

    expect(wakeServer).toHaveBeenCalledWith(CLAIM_CHARACTER_JOBS);
  });
});

describe("Dashboard DM campaign list", () => {
  it("creates a campaign and shows a success toast", async () => {
    const user = userEvent.setup();
    renderDashboard();

    expect(screen.queryByLabelText("Campaign Name *")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Create Campaign" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });
    await user.type(within(form).getByLabelText("Campaign Name *"), "New Crusade");
    await user.click(within(form).getByRole("button", { name: "Create Campaign" }));

    expect(createCampaignMock).toHaveBeenCalledWith("New Crusade", undefined, expect.any(String));
    await waitFor(() =>
      expect(mockToastSuccess).toHaveBeenCalledWith("Campaign created successfully")
    );
  });

  it("passes a typed Inquisitor Name through to createCampaign", async () => {
    const user = userEvent.setup();
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });
    await user.type(within(form).getByLabelText(/Inquisitor Name/), "Inquisitor Vail");
    await user.type(within(form).getByLabelText("Campaign Name *"), "New Crusade");
    await user.click(within(form).getByRole("button", { name: "Create Campaign" }));

    expect(createCampaignMock).toHaveBeenCalledWith(
      "New Crusade",
      "Inquisitor Vail",
      expect.any(String)
    );
  });

  it("asks the browser not to autofill the campaign create fields", async () => {
    const user = userEvent.setup();
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });

    for (const field of [
      within(form).getByLabelText("Campaign Name *"),
      within(form).getByLabelText(/Inquisitor Name/),
    ]) {
      expect(field).toHaveAttribute("autocomplete", "off");
      expect(field).toHaveAttribute("name");
    }
  });

  it("keeps campaign creation disabled until the required name is valid", async () => {
    const user = userEvent.setup();
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });

    expect(within(form).getByRole("button", { name: "Create Campaign" })).toBeDisabled();
    expect(createCampaignMock).not.toHaveBeenCalled();
    expect(mockToastWarning).not.toHaveBeenCalled();
  });

  it("submits campaign creation with Enter", async () => {
    const user = userEvent.setup();
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    await user.type(screen.getByLabelText("Campaign Name *"), "New Crusade{Enter}");

    expect(createCampaignMock).toHaveBeenCalledWith("New Crusade", undefined, expect.any(String));
  });

  it("keeps the form open and explains the daily creation limit", async () => {
    const user = userEvent.setup();
    createCampaignMock.mockRejectedValueOnce({
      code: "functions/resource-exhausted",
      details: { reason: "campaign-daily-limit" },
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });
    await user.type(within(form).getByLabelText("Campaign Name *"), "New Crusade");
    await user.click(within(form).getByRole("button", { name: "Create Campaign" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith(
        "You can create up to 10 campaigns in 24 hours. Try again later."
      )
    );
    expect(screen.getByRole("dialog", { name: "Create Campaign" })).toBeVisible();
  });

  it("explains the account-wide campaign limit", async () => {
    const user = userEvent.setup();
    createCampaignMock.mockRejectedValueOnce({
      code: "functions/resource-exhausted",
      details: { reason: "campaign-account-limit" },
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });
    await user.type(within(form).getByLabelText("Campaign Name *"), "New Crusade");
    await user.click(within(form).getByRole("button", { name: "Create Campaign" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith(
        "This account already has 100 campaigns. Permanently delete one before creating another."
      )
    );
  });

  it("reuses the same operation ID when campaign creation is retried", async () => {
    const user = userEvent.setup();
    createCampaignMock
      .mockRejectedValueOnce(new Error("response lost"))
      .mockResolvedValueOnce(undefined);
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });
    await user.type(within(form).getByLabelText("Campaign Name *"), "New Crusade");
    const createButton = within(form).getByRole("button", { name: "Create Campaign" });
    await user.click(createButton);
    await waitFor(() => expect(mockToastError).toHaveBeenCalled());

    const firstOperationId = createCampaignMock.mock.calls[0][2];
    await user.click(createButton);
    await waitFor(() => expect(createCampaignMock).toHaveBeenCalledTimes(2));

    expect(createCampaignMock.mock.calls[1][2]).toBe(firstOperationId);
  });

  it("edits a campaign name in a child modal", async () => {
    const user = userEvent.setup();
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Edit Campaign",
      })
    );
    const editDialog = screen.getByRole("dialog", { name: "Edit Campaign" });
    const input = within(editDialog).getByLabelText("Campaign Name");
    await user.clear(input);
    await user.type(input, "Renamed Crusade");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateCampaignDetailsMock).toHaveBeenCalledWith("campaign-1", "Renamed Crusade", "");
  });

  it("saves an edited campaign with Enter", async () => {
    const user = userEvent.setup();
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Edit Campaign",
      })
    );
    const input = screen.getByLabelText("Campaign Name");
    await user.clear(input);
    await user.type(input, "Renamed Crusade{Enter}");

    expect(updateCampaignDetailsMock).toHaveBeenCalledWith("campaign-1", "Renamed Crusade", "");
    expect(updateCampaignDetailsMock).toHaveBeenCalledOnce();
  });

  it("lays out Edit Campaign like Create Campaign, with the required name first and focused", async () => {
    const user = userEvent.setup();
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Edit Campaign",
      })
    );
    const dialog = within(screen.getByRole("dialog", { name: "Edit Campaign" }));
    const name = dialog.getByRole("textbox", { name: "Campaign Name" });
    const inquisitor = dialog.getByRole("textbox", { name: "Inquisitor Name" });

    expect(name).toHaveFocus();
    expect(name).toBeRequired();
    expect(inquisitor).not.toBeRequired();
    expect(
      name.compareDocumentPosition(inquisitor) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(dialog.getByText("Required")).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Save" })).toHaveAttribute("type", "submit");
    expect(dialog.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("does not save Edit Campaign with Enter while the name is empty", async () => {
    const user = userEvent.setup();
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Edit Campaign",
      })
    );
    const input = screen.getByRole("textbox", { name: "Campaign Name" });
    await user.clear(input);
    await user.type(input, "{Enter}");

    expect(updateCampaignDetailsMock).not.toHaveBeenCalled();
  });

  it("keeps an active create request visible when Escape is pressed", async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    createCampaignMock.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });
    await user.type(within(form).getByLabelText("Campaign Name *"), "New Crusade");
    await user.click(within(form).getByRole("button", { name: "Create Campaign" }));
    await user.keyboard("{Escape}");

    expect(screen.getByRole("dialog", { name: "Create Campaign" })).toBeVisible();
    finish();
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Create Campaign" })).not.toBeInTheDocument()
    );
  });

  it("shows no Inquisitor name on a campaign row, for a Game Master or a player", () => {
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign({ inquisitorName: "Inquisitor Vail" })],
      playerCampaigns: [
        dmCampaign({ id: "campaign-2", name: "Gilded Ash", inquisitorName: "Inquisitor Rey" }),
      ],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    expect(screen.getByText("The Lathe Run")).toBeInTheDocument();
    expect(screen.queryByText(/Inquisitor Vail/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Inquisitor Rey/)).not.toBeInTheDocument();
  });

  it("seeds and edits the Inquisitor Name alongside the campaign name", async () => {
    const user = userEvent.setup();
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign({ inquisitorName: "Inquisitor Vail" })],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Edit Campaign",
      })
    );
    const inquisitorInput = screen.getByLabelText("Inquisitor Name");
    expect(inquisitorInput).toHaveValue("Inquisitor Vail");
    await user.clear(inquisitorInput);
    await user.type(inquisitorInput, "Inquisitor Rey");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateCampaignDetailsMock).toHaveBeenCalledWith(
      "campaign-1",
      "The Lathe Run",
      "Inquisitor Rey"
    );
  });

  it("archives a campaign", async () => {
    const user = userEvent.setup();
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Archive Campaign",
      })
    );
    const archiveDialog = screen.getByRole("dialog", { name: "Archive Campaign" });
    await user.click(within(archiveDialog).getByRole("button", { name: "Archive" }));

    expect(archiveCampaignMock).toHaveBeenCalledWith("campaign-1");
  });

  it("runs the delete-with-preflight flow for an active campaign", async () => {
    const user = userEvent.setup();
    preflightCampaignDeletionMock.mockResolvedValue({ jobId: "job-1", totalCount: 5 });
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Delete Campaign",
      })
    );
    const deleteDialog = screen.getByRole("dialog", { name: "Delete Campaign" });
    expect(within(deleteDialog).getByRole("button", { name: "Delete Permanently" })).toBeDisabled();

    await user.type(within(deleteDialog).getByPlaceholderText("DELETE"), "DELETE");
    await waitFor(() =>
      expect(within(deleteDialog).getByRole("button", { name: "Delete Permanently" })).toBeEnabled()
    );
    await user.click(within(deleteDialog).getByRole("button", { name: "Delete Permanently" }));

    expect(deleteCampaignMock).toHaveBeenCalledWith("job-1");
  });

  it("reuses the deletion preflight when the active confirmation is reopened", async () => {
    const user = userEvent.setup();
    preflightCampaignDeletionMock.mockResolvedValue({ jobId: "job-1", totalCount: 5 });
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    const manageDialog = screen.getByRole("dialog", { name: "Manage The Lathe Run" });
    await user.click(within(manageDialog).getByRole("button", { name: "Delete Campaign" }));
    let deleteDialog = screen.getByRole("dialog", { name: "Delete Campaign" });
    await user.type(within(deleteDialog).getByPlaceholderText("DELETE"), "DELETE");
    await waitFor(() =>
      expect(within(deleteDialog).getByRole("button", { name: "Delete Permanently" })).toBeEnabled()
    );
    await user.click(within(deleteDialog).getByRole("button", { name: "Cancel" }));

    await user.click(within(manageDialog).getByRole("button", { name: "Delete Campaign" }));
    deleteDialog = screen.getByRole("dialog", { name: "Delete Campaign" });
    await user.type(within(deleteDialog).getByPlaceholderText("DELETE"), "DELETE");
    expect(within(deleteDialog).getByRole("button", { name: "Delete Permanently" })).toBeEnabled();
    expect(preflightCampaignDeletionMock).toHaveBeenCalledTimes(1);
  });

  it("shows the archived campaigns only while the Archived button is open", async () => {
    const user = userEvent.setup();
    archivedStateMock.mockReturnValue({
      campaigns: [dmCampaign({ id: "campaign-2", name: "Retired Crusade" })],
      loading: false,
      error: null,
    });
    renderDashboard();
    const button = screen.getByRole("button", { name: "Archived (1)" });

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Retired Crusade")).not.toBeInTheDocument();

    await user.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Retired Crusade")).toBeInTheDocument();

    await user.click(button);

    expect(screen.queryByText("Retired Crusade")).not.toBeInTheDocument();
  });

  it("covers only the archived row while it counts, without fading the cover with the row", async () => {
    const user = userEvent.setup();
    preflightCampaignDeletionMock.mockReturnValue(new Promise(() => {}));
    archivedStateMock.mockReturnValue({
      campaigns: [dmCampaign({ id: "campaign-2", name: "Retired Crusade" })],
      loading: false,
      error: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: /Archived/ }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    const cover = await screen.findByRole("status", { name: "Loading" });
    expect(cover).toHaveClass("absolute", "inset-0", "rounded-lg");
    expect(cover.closest(".opacity-60")).toBeNull();
    expect(cover.parentElement).toHaveTextContent("Retired Crusade");
    expect(screen.getByText("Retired Crusade").closest(".opacity-60")).not.toBeNull();
    expect(screen.getByText("Retired Crusade").closest("[inert]")).not.toBeNull();
    expect(screen.queryByRole("dialog", { name: "Delete Campaign" })).not.toBeInTheDocument();
  });

  it("uses the same named deletion confirmation for an archived campaign", async () => {
    const user = userEvent.setup();
    preflightCampaignDeletionMock.mockResolvedValue({ jobId: "archived-job", totalCount: 5 });
    archivedStateMock.mockReturnValue({
      campaigns: [dmCampaign({ id: "campaign-2", name: "Retired Crusade" })],
      loading: false,
      error: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: /Archived/ }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const deleteDialog = screen.getByRole("dialog", { name: "Delete Campaign" });
    expect(
      within(deleteDialog).getByText(
        "This permanently deletes this campaign: Retired Crusade. This cannot be undone."
      )
    ).toBeInTheDocument();
    expect(within(deleteDialog).queryByText(/documents|Checking affected/)).not.toBeInTheDocument();

    await user.type(within(deleteDialog).getByPlaceholderText("DELETE"), "DELETE");
    await waitFor(() =>
      expect(within(deleteDialog).getByRole("button", { name: "Delete Permanently" })).toBeEnabled()
    );
    await user.click(within(deleteDialog).getByRole("button", { name: "Delete Permanently" }));
    expect(preflightCampaignDeletionMock).toHaveBeenCalledWith("campaign-2");
    expect(deleteCampaignMock).toHaveBeenCalledWith("archived-job");
  });

  describe("chats after a campaign is deleted", () => {
    const campaignChat = (campaignId: string, characterId: string) => ({
      id: `${campaignId}__${characterId}__player-1`,
      campaignId,
      characterId,
      playerAccountId: "player-1",
      role: "dm",
      otherAccountId: "player-1",
      otherName: "Anna",
      campaignName: "Calixis",
      characterName: characterId,
      lastMessage: "Hello",
      lastTimestamp: null,
      unreadCount: 0,
      closed: true,
    });

    async function deleteActiveCampaign(user: ReturnType<typeof userEvent.setup>) {
      preflightCampaignDeletionMock.mockResolvedValue({ jobId: "job-1", totalCount: 5 });
      useCampaignsContextMock.mockReturnValue({
        dmCampaigns: [dmCampaign()],
        playerCampaigns: [],
        dmLoading: false,
        playerLoading: false,
        dmError: null,
        playerError: null,
      });
      renderDashboard();
      await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
      await user.click(
        within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
          name: "Delete Campaign",
        })
      );
      const deleteDialog = screen.getByRole("dialog", { name: "Delete Campaign" });
      await user.type(within(deleteDialog).getByPlaceholderText("DELETE"), "DELETE");
      await waitFor(() =>
        expect(
          within(deleteDialog).getByRole("button", { name: "Delete Permanently" })
        ).toBeEnabled()
      );
      await user.click(within(deleteDialog).getByRole("button", { name: "Delete Permanently" }));
    }

    it("asks about the DM's chats once a campaign that has chats is deleted", async () => {
      const user = userEvent.setup();
      deleteCampaignMock.mockResolvedValue(undefined);
      chatsState.value = {
        chats: [campaignChat("campaign-1", "c1"), campaignChat("campaign-1", "c2")],
        loading: false,
        error: null,
      };

      await deleteActiveCampaign(user);

      expect(await screen.findByRole("dialog", { name: "Keep Your Chats?" })).toBeInTheDocument();
      expect(screen.getByText(/You have 2 chats about this campaign/)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Keep My Chats" }));
      expect(screen.queryByRole("dialog", { name: "Keep Your Chats?" })).not.toBeInTheDocument();
    });

    it("asks nothing when the deleted campaign has no chats, or only other campaigns do", async () => {
      const user = userEvent.setup();
      deleteCampaignMock.mockResolvedValue(undefined);
      chatsState.value = {
        chats: [campaignChat("campaign-9", "c1")],
        loading: false,
        error: null,
      };

      await deleteActiveCampaign(user);

      await waitFor(() => expect(deleteCampaignMock).toHaveBeenCalledWith("job-1"));
      expect(screen.queryByRole("dialog", { name: /Keep Your Chat/ })).not.toBeInTheDocument();
    });

    it("asks nothing when the delete fails", async () => {
      const user = userEvent.setup();
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      deleteCampaignMock.mockRejectedValue(new Error("Chunk failed"));
      chatsState.value = {
        chats: [campaignChat("campaign-1", "c1")],
        loading: false,
        error: null,
      };

      await deleteActiveCampaign(user);

      await waitFor(() => expect(mockToastError).toHaveBeenCalledWith("Chunk failed"));
      expect(screen.queryByRole("dialog", { name: /Keep Your Chat/ })).not.toBeInTheDocument();
    });

    it("also asks after an archived campaign is deleted", async () => {
      const user = userEvent.setup();
      preflightCampaignDeletionMock.mockResolvedValue({ jobId: "archived-job", totalCount: 5 });
      deleteCampaignMock.mockResolvedValue(undefined);
      archivedStateMock.mockReturnValue({
        campaigns: [dmCampaign({ id: "campaign-2", name: "Retired Crusade" })],
        loading: false,
        error: null,
      });
      chatsState.value = {
        chats: [campaignChat("campaign-2", "c1")],
        loading: false,
        error: null,
      };
      renderDashboard();

      await user.click(screen.getByRole("button", { name: /Archived/ }));
      await user.click(screen.getByRole("button", { name: "Delete" }));
      const deleteDialog = screen.getByRole("dialog", { name: "Delete Campaign" });
      await user.type(within(deleteDialog).getByPlaceholderText("DELETE"), "DELETE");
      await waitFor(() =>
        expect(
          within(deleteDialog).getByRole("button", { name: "Delete Permanently" })
        ).toBeEnabled()
      );
      await user.click(within(deleteDialog).getByRole("button", { name: "Delete Permanently" }));

      expect(await screen.findByRole("dialog", { name: "Keep Your Chat?" })).toBeInTheDocument();
    });
  });

  it("shows archived campaigns behind a toggle, with a working restore action", async () => {
    const user = userEvent.setup();
    archivedStateMock.mockReturnValue({
      campaigns: [dmCampaign({ id: "campaign-2", name: "Retired Crusade" })],
      loading: false,
      error: null,
    });
    renderDashboard();

    expect(screen.queryByText("Retired Crusade")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Archived/ }));
    expect(screen.getByText("Retired Crusade")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Restore" }));
    expect(restoreCampaignMock).toHaveBeenCalledWith("campaign-2");
  });
});

describe("Dashboard player section", () => {
  it("shows a message when the player has no campaigns", () => {
    renderDashboard();
    const dmEmptyState = screen.getByText("You have not created any campaigns yet.");
    const playerEmptyState = screen.getByText(/You are not part of any campaigns yet/);
    expect(dmEmptyState).toHaveClass("text-slate-500");
    expect(playerEmptyState).toHaveClass("text-slate-500");
    expect(dmEmptyState.parentElement).toHaveClass("space-y-3");
    expect(playerEmptyState.parentElement).toHaveClass("space-y-3");
    expect(dmEmptyState.closest(".rounded-lg")).toBeNull();
    expect(playerEmptyState.closest(".rounded-lg")).toBeNull();
    expect(screen.getByRole("button", { name: "Claim a Character" })).toBeVisible();
    expect(screen.queryByText("No archived campaigns.")).not.toBeInTheDocument();
  });

  it("renders a clickable row for each campaign the player is in", () => {
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [],
      playerCampaigns: [{ id: "campaign-2", name: "Second Campaign" }] as CampaignWithId[],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    expect(screen.getByRole("link", { name: "Second Campaign" })).toHaveAttribute(
      "href",
      "/campaign/campaign-2"
    );
  });

  it("keeps campaign actions outside the campaign navigation link", () => {
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    const campaignLink = screen.getByRole("link", { name: "The Lathe Run" });
    expect(within(campaignLink).queryByRole("button")).not.toBeInTheDocument();
  });

  it("uses the standard segmented swipe layout on mobile", async () => {
    const user = userEvent.setup();
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      }) as MediaQueryList;

    renderDashboard();

    expect(screen.getByRole("tab", { name: "Your Campaigns" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("heading", { name: "Your Campaigns" })).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "Campaigns You Play In" })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Playing In" }));

    expect(screen.getByRole("heading", { name: "Campaigns You Play In" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Your Campaigns" })).not.toBeInTheDocument();
  });
});

describe("Dashboard side by side on a wide screen", () => {
  it("puts each button, as a plus in the main action look, on its own heading row", () => {
    renderDashboard();

    for (const [heading, button] of [
      ["Your Campaigns", "Create Campaign"],
      ["Campaigns You Play In", "Claim a Character"],
    ]) {
      const row = screen.getByRole("heading", { name: heading }).parentElement;
      const control = within(row as HTMLElement).getByRole("button", { name: button });
      expect(control.querySelector("svg")).not.toBeNull();
      expect(control).not.toHaveTextContent(button);
      expect(control).toHaveClass(...uiPrimaryActionButton.split(" "));
      expect(control.closest(".fixed")).toBeNull();
    }
  });

  it("separates the two columns with a line that runs down the page, and no boxes", () => {
    renderDashboard();

    const second = screen
      .getByRole("heading", { name: "Campaigns You Play In" })
      .closest(".min-w-0") as HTMLElement;
    expect(second).toHaveClass(...uiDesktopColumnDivider.split(" "));
    expect(second.closest(".rounded-lg")).toBeNull();
    expect(second.parentElement).toHaveClass(uiDesktopColumnsPageHeight, "grid-cols-2");
  });
});

describe("Dashboard on a phone", () => {
  beforeEach(() => {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      }) as MediaQueryList;
  });

  /** jsdom lays nothing out, so the swipe area is given a place from 100 to 300 pixels down. */
  function placeSwipeArea() {
    const area = screen.getByRole("tabpanel").parentElement as HTMLElement;
    area.getBoundingClientRect = () => ({ top: 100, bottom: 300 }) as DOMRect;
  }

  const selected = (name: string) =>
    screen.getByRole("tab", { name }).getAttribute("aria-selected");

  it("floats the button of the open tab outside the sliding list, with no box round the list", async () => {
    const user = userEvent.setup();
    renderDashboard();

    const create = screen.getByRole("button", { name: "Create Campaign" });
    expect(screen.getByRole("tabpanel")).not.toContainElement(create);
    expect(create.parentElement).toHaveClass("fixed", "right-2", "bottom-[calc(100svh/6)]");
    expect(create.querySelector("svg")).not.toBeNull();
    expect(create).not.toHaveTextContent("Create Campaign");
    expect(create).toHaveClass(...uiPrimaryActionButton.split(" "));
    expect(screen.getByRole("tabpanel").closest(".rounded-lg")).toBeNull();
    expect(screen.queryByRole("button", { name: "Claim a Character" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Playing In" }));

    const claim = screen.getByRole("button", { name: "Claim a Character" });
    expect(screen.getByRole("tabpanel")).not.toContainElement(claim);
    expect(claim.parentElement).toHaveClass("fixed", "right-2", "bottom-[calc(100svh/6)]");
    expect(claim.querySelector("svg")).not.toBeNull();
    expect(claim).toHaveClass(...uiPrimaryActionButton.split(" "));
    expect(screen.queryByRole("button", { name: "Create Campaign" })).not.toBeInTheDocument();
  });

  it("leaves room under a long list for the floating button", () => {
    renderDashboard();

    expect(screen.getByRole("tabpanel")).toHaveClass(uiFloatingActionRoom);
  });

  it("changes tab for a swipe below the list, down at the bottom of the screen", () => {
    renderDashboard();
    placeSwipeArea();

    swipeLeft(document.body, 700);

    expect(selected("Playing In")).toBe("true");
  });

  it("keeps Create Campaign and its typing through a swipe on the pop-up", async () => {
    const user = userEvent.setup();
    renderDashboard();
    await user.click(screen.getByRole("button", { name: "Create Campaign" }));
    const form = screen.getByRole("dialog", { name: "Create Campaign" });
    await user.type(within(form).getByLabelText("Campaign Name *"), "New Crusade");
    placeSwipeArea();

    swipeLeft(form, 200);

    expect(selected("Your Campaigns")).toBe("true");
    expect(within(form).getByLabelText("Campaign Name *")).toHaveValue("New Crusade");
  });
});

describe("Dashboard claim-a-character flow", () => {
  it("shows lookup failures in the global error toast", async () => {
    const user = userEvent.setup();
    useRecoveryLookupMock.mockReturnValue({
      loading: false,
      error: "No character found with this recovery code.",
      data: null,
      lookup: vi.fn(),
      reset: resetRecoveryLookupMock,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Claim a Character" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("No character found with this recovery code.")
    );
    expect(
      screen.queryByText("No character found with this recovery code.")
    ).not.toBeInTheDocument();
  });

  it("clears the previous lookup when the form closes", async () => {
    const user = userEvent.setup();
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Claim a Character" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(resetRecoveryLookupMock).toHaveBeenCalledOnce();
  });

  it("submits a recovery-code lookup with Enter", async () => {
    const user = userEvent.setup();
    const lookup = vi.fn();
    useRecoveryLookupMock.mockReturnValue({
      loading: false,
      error: null,
      data: null,
      lookup,
      reset: resetRecoveryLookupMock,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Claim a Character" }));
    await user.type(screen.getByLabelText("Recovery Code *"), "AAAABBBB{Enter}");

    expect(lookup).toHaveBeenCalledWith("DH-AAAA-BBBB");
  });

  it("shows the claim preview once a lookup resolves, and claims on confirm", async () => {
    const user = userEvent.setup();
    useRecoveryLookupMock.mockReturnValue({
      loading: false,
      error: null,
      data: { characterName: "Vex", campaignName: "The Lathe Run", ownership: "unclaimed" },
      lookup: vi.fn(),
      reset: resetRecoveryLookupMock,
    });
    claimCharacterMock.mockResolvedValue({ campaignId: "campaign-1", characterId: "char-1" });
    renderDashboard();

    expect(screen.queryByText("Mock ClaimPreview: Vex")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Claim a Character" }));
    const form = screen.getByRole("dialog", { name: "Claim a Character" });
    expect(within(form).getByText("Mock ClaimPreview: Vex")).toBeInTheDocument();
    await user.click(within(form).getByText("Mock Claim"));

    expect(claimCharacterMock).toHaveBeenCalled();
    await waitFor(() => expect(navigateMock).toHaveBeenCalled());
  });

  it("shows an error when claiming fails", async () => {
    const user = userEvent.setup();
    useRecoveryLookupMock.mockReturnValue({
      loading: false,
      error: null,
      data: { characterName: "Vex", campaignName: "The Lathe Run", ownership: "unclaimed" },
      lookup: vi.fn(),
      reset: resetRecoveryLookupMock,
    });
    claimCharacterMock.mockRejectedValue(new Error("Already claimed"));
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Claim a Character" }));
    const form = screen.getByRole("dialog", { name: "Claim a Character" });
    await user.click(within(form).getByText("Mock Claim"));

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith("Already claimed"));
    expect(screen.queryByText("Already claimed")).not.toBeInTheDocument();
  });

  it("auto-looks-up a code passed in the URL on mount", () => {
    const lookup = vi.fn();
    useRecoveryLookupMock.mockReturnValue({
      loading: false,
      error: null,
      data: null,
      lookup,
      reset: resetRecoveryLookupMock,
    });
    renderDashboard({}, "/?code=DH-AAAA-BBBB");

    expect(lookup).toHaveBeenCalledWith("DH-AAAA-BBBB");
    expect(screen.getByRole("dialog", { name: "Claim a Character" })).toBeVisible();
  });

  it("removes a recovery code from the URL when the form closes", async () => {
    const user = userEvent.setup();
    renderDashboard({}, "/?code=DH-AAAA-BBBB&source=qr");

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByTestId("location-search")).toHaveTextContent("?source=qr");
  });

  it("does not look up a malformed recovery code from the URL", () => {
    const lookup = vi.fn();
    useRecoveryLookupMock.mockReturnValue({
      loading: false,
      error: null,
      data: null,
      lookup,
      reset: resetRecoveryLookupMock,
    });

    renderDashboard({}, "/?code=bad-code");

    expect(lookup).not.toHaveBeenCalled();
    expect(mockToastWarning).toHaveBeenCalledWith("This recovery-code link is invalid.");
  });
});

describe("Dashboard campaign window wake-ups", () => {
  it("wakes the start job with the Manage window and the process job with the delete confirmation", async () => {
    const user = userEvent.setup();
    preflightCampaignDeletionMock.mockResolvedValue({ jobId: "job-1", totalCount: 5 });
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [dmCampaign()],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();
    expect(wakeServer).not.toHaveBeenCalledWith(MANAGE_CAMPAIGN_JOBS);

    await user.click(screen.getByRole("button", { name: "Manage The Lathe Run" }));
    expect(wakeServer).toHaveBeenCalledWith(MANAGE_CAMPAIGN_JOBS);
    expect(wakeServer).not.toHaveBeenCalledWith(DELETE_CAMPAIGN_JOBS);

    await user.click(
      within(screen.getByRole("dialog", { name: "Manage The Lathe Run" })).getByRole("button", {
        name: "Delete Campaign",
      })
    );

    expect(wakeServer).toHaveBeenCalledWith(DELETE_CAMPAIGN_JOBS);
  });
});

describe("Dashboard campaign lists with no boxes", () => {
  it("lists the campaigns you run under a red heading, as thin line rows with no box each", () => {
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [
        dmCampaign({ id: "c1", name: "First" }),
        dmCampaign({ id: "c2", name: "Second" }),
      ],
      playerCampaigns: [],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    const heading = screen.getByRole("heading", { name: "Your Campaigns" });
    expect(heading.parentElement).toHaveClass(...uiRuledHeadingRow.split(" "));

    const first = screen.getByRole("link", { name: "First" }).parentElement as HTMLElement;
    expect(first).toHaveClass(...uiRoundedDividedEntry.split(" "));
    expect(first.parentElement).toHaveClass(...uiDividedRowList.split(" "));
    expect(first.parentElement?.closest(".rounded-lg")).toBeNull();
    expect(screen.getByText("First")).toHaveClass(...uiCampaignRowName.split(" "));
    expect(screen.getByRole("link", { name: "Second" }).parentElement?.parentElement).toBe(
      first.parentElement
    );
  });

  it("lists the campaigns you play in under a red heading, as thin line rows with no box each", () => {
    useCampaignsContextMock.mockReturnValue({
      dmCampaigns: [],
      playerCampaigns: [{ id: "c9", name: "Second Campaign" }] as CampaignWithId[],
      dmLoading: false,
      playerLoading: false,
      dmError: null,
      playerError: null,
    });
    renderDashboard();

    const heading = screen.getByRole("heading", { name: "Campaigns You Play In" });
    expect(heading.parentElement).toHaveClass(...uiRuledHeadingRow.split(" "));

    const row = screen.getByRole("link", { name: "Second Campaign" });
    expect(row).toHaveClass(...uiRoundedDividedEntry.split(" "));
    expect(row.parentElement).toHaveClass(...uiDividedRowList.split(" "));
    expect(row.parentElement?.closest(".rounded-lg")).toBeNull();
  });

  it("lists the archived campaigns the same way, dimmed, when the Archived button is open", async () => {
    const user = userEvent.setup();
    archivedStateMock.mockReturnValue({
      campaigns: [
        dmCampaign({ id: "a1", name: "Retired Crusade" }),
        dmCampaign({ id: "a2", name: "Lost Hope" }),
      ],
      loading: false,
      error: null,
    });
    renderDashboard();

    await user.click(screen.getByRole("button", { name: "Archived (2)" }));

    const entry = screen.getByText("Retired Crusade").parentElement?.parentElement;
    expect(entry).toHaveClass(...uiRoundedDividedEntry.split(" "));
    expect(entry?.parentElement).toHaveClass(...uiDividedRowList.split(" "));
    expect(entry?.parentElement?.closest(".rounded-lg")).toBeNull();
    expect(entry?.parentElement?.children).toHaveLength(2);
    expect(screen.getByText("Retired Crusade")).toHaveClass(
      ...uiCampaignRowNameText.split(" "),
      colourTextMuted
    );
    expect(screen.getAllByRole("button", { name: "Restore" })).toHaveLength(2);
  });
});
