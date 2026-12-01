import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authState = vi.hoisted(() => ({
  currentUser: { uid: "user-1" } as { uid: string } | null,
  loading: false,
  error: null as Error | null,
  onboarded: true,
  setOnboarded: vi.fn(),
}));

const campaignProviderRenderMock = vi.hoisted(() => vi.fn());
const chatsProviderRenderMock = vi.hoisted(() => vi.fn());
const chatInboxModalRenderMock = vi.hoisted(() => vi.fn());
const chatsState = vi.hoisted(() => ({ loading: false, error: null as Error | null }));

const campaignsState = vi.hoisted(() => ({
  loading: false,
  archivedLoading: false,
  error: null as Error | null,
  archivedError: null as Error | null,
}));
const needsRecoveryCodeBackupMock = vi.hoisted(() => vi.fn());

vi.mock("../../src/context/useCampaignsContext", () => ({
  useCampaignsContext: () => campaignsState,
}));
vi.mock("../../src/context/useChatsContext", () => ({
  useChatsContext: () => chatsState,
}));
vi.mock("../../src/context/ChatsContext", () => ({
  ChatsProvider: ({ accountId, children }: { accountId: string; children: ReactNode }) => {
    chatsProviderRenderMock(accountId);
    return children;
  },
}));
vi.mock("../../src/components/chat/ChatInboxModal", () => ({
  ChatInboxModal: ({ accountId }: { accountId: string }) => {
    chatInboxModalRenderMock(accountId);
    return <div>Messages modal</div>;
  },
}));
vi.mock("../../src/services/userAccountService", () => ({
  needsRecoveryCodeBackup: (...args: unknown[]) => needsRecoveryCodeBackupMock(...args),
}));

vi.mock("../../src/hooks/useAuth", () => ({
  useAuth: () => authState,
}));
vi.mock("../../src/hooks/useDeviceLink", () => ({
  useDeviceLink: () => ({
    effectiveUserId: "user-1",
    disconnect: vi.fn(),
    loading: false,
    error: null,
  }),
}));
vi.mock("../../src/hooks/useLinkedDevices", () => ({
  useLinkedDevices: () => ({ devices: [], loading: false, error: null }),
}));
vi.mock("../../src/hooks/useUserProfile", () => ({
  useUserProfile: () => ({ firstName: "Iris", loading: false, error: null }),
}));

vi.mock("../../src/components/AppHeader", async () => {
  const { useChatInbox } = await import("../../src/context/useChatInbox");
  return {
    AppHeader: () => {
      const { openInbox } = useChatInbox();
      return (
        <header>
          Application header
          <button type="button" onClick={openInbox}>
            Open inbox
          </button>
        </header>
      );
    },
  };
});
vi.mock("../../src/components/OfflineIndicator", () => ({ OfflineIndicator: () => null }));
vi.mock("../../src/context/CampaignsContext", () => ({
  CampaignsProvider: ({ children }: { children: ReactNode }) => {
    campaignProviderRenderMock();
    return children;
  },
}));
vi.mock("../../src/context/HeaderExtensionContext", () => ({
  HeaderExtensionProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../src/components/Toast", () => ({
  ToastProvider: ({ children }: { children: ReactNode }) => children,
  ToastContainer: () => null,
  useToast: () => ({ warning: vi.fn() }),
}));

vi.mock("../../src/pages/Dashboard", () => ({ default: () => <div>Dashboard</div> }));
vi.mock("../../src/pages/CharacterSheet", () => ({ default: () => null }));
vi.mock("../../src/pages/CampaignOverview", () => ({ default: () => null }));
vi.mock("../../src/pages/Onboarding", () => ({ default: () => null }));
vi.mock("../../src/pages/Settings", () => ({ default: () => null }));

import App from "../../src/App";

describe("App loading boundaries", () => {
  beforeEach(() => {
    sessionStorage.clear();
    authState.currentUser = { uid: "user-1" };
    authState.loading = false;
    authState.error = null;
    authState.onboarded = true;
    campaignsState.loading = false;
    campaignsState.archivedLoading = false;
    campaignsState.error = null;
    campaignsState.archivedError = null;
    chatsState.loading = false;
    chatsState.error = null;
    chatsProviderRenderMock.mockClear();
    chatInboxModalRenderMock.mockClear();
    needsRecoveryCodeBackupMock.mockReset();
    needsRecoveryCodeBackupMock.mockResolvedValue(false);
    campaignProviderRenderMock.mockClear();
  });

  it("renders the dashboard without an intermediate page-loading state", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Application header")).toBeInTheDocument();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.queryByText("Loading page…")).not.toBeInTheDocument();
  });

  it("shows the startup error modal instead of an indefinite loading state", () => {
    authState.currentUser = null;
    authState.error = new Error("sign-in failed");

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole("dialog", { name: "Unable to load your account" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your account could not be loaded. There may be a temporary connection problem."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeInTheDocument();
  });

  it("starts campaign-list subscriptions before rendering dashboard routes", async () => {
    const campaignView = render(
      <MemoryRouter initialEntries={["/campaign/campaign-1"]}>
        <App />
      </MemoryRouter>
    );

    expect(campaignProviderRenderMock).toHaveBeenCalled();
    campaignView.unmount();

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(campaignProviderRenderMock).toHaveBeenCalled();
  });

  it("starts the chats list for the signed-in account before rendering the dashboard", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(chatsProviderRenderMock).toHaveBeenCalledWith("user-1");
  });

  it("keeps the Messages modal out of the page until the inbox is opened", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(screen.queryByText("Messages modal")).not.toBeInTheDocument();
    expect(chatInboxModalRenderMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Open inbox" }));

    expect(await screen.findByText("Messages modal")).toBeInTheDocument();
    expect(chatInboxModalRenderMock).toHaveBeenCalledWith("user-1");
  });
});
