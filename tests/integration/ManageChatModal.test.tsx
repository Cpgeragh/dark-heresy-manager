// tests/integration/ManageChatModal.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { ServerWakeContext } from "../../src/context/useServerWake";
import { MANAGE_CHAT_JOBS } from "../../src/context/wakeJobs";
import type { ChatSummaryWithId } from "../../src/types/Firestore";
import { uiIconButtonBorderless } from "../../src/ui/styles/buttonStyles";
import { colourButtonPrimary } from "../../src/ui/styles/colourTokens";

const clearChatMock = vi.fn();
const exportChatMock = vi.fn();
vi.mock("../../src/services/chatService", () => ({
  clearChat: (...args: unknown[]) => clearChatMock(...args),
  exportChat: (...args: unknown[]) => exportChatMock(...args),
}));

const downloadTextFileMock = vi.fn();
vi.mock("../../src/utils/downloadTextFile", () => ({
  downloadTextFile: (...args: unknown[]) => downloadTextFileMock(...args),
}));

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
vi.mock("../../src/components/Toast", () => ({
  useToast: () => ({ error: mockToastError, success: mockToastSuccess }),
}));

import { ManageChatModal } from "../../src/components/chat/ManageChatModal";

const CHAT_ID = "c1__char-1__player-1";

function chat(over: Partial<ChatSummaryWithId> = {}): ChatSummaryWithId {
  return {
    id: CHAT_ID,
    campaignId: "c1",
    characterId: "char-1",
    playerAccountId: "player-1",
    role: "dm",
    otherAccountId: "player-1",
    otherName: "Anna",
    campaignName: "Calixis",
    characterName: "Brother Kael",
    lastMessage: "Hello",
    lastTimestamp: null,
    unreadCount: 0,
    closed: false,
    ...over,
  };
}

const wakeServer = vi.fn();

function renderModal(over: Partial<ChatSummaryWithId> = {}) {
  const onClose = vi.fn();
  render(
    <ServerWakeContext.Provider value={wakeServer}>
      <ManageChatModal accountId="dm-1" chat={chat(over)} onClose={onClose} />
    </ServerWakeContext.Provider>
  );
  return { onClose };
}

beforeEach(() => {
  vi.clearAllMocks();
  clearChatMock.mockResolvedValue(undefined);
  exportChatMock.mockResolvedValue({
    exportId: "e1",
    fileName: "kael-chat.txt",
    text: "export text",
    fingerprint: "abc",
    messageCount: 3,
  });
});

describe("ManageChatModal", () => {
  it("is the Manage Chat window for the chat's character, with the two actions", () => {
    renderModal();

    const dialog = screen.getByRole("dialog", { name: "Manage Brother Kael" });
    expect(within(dialog).getByRole("heading", { name: "Manage Chat" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Export Chat" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Delete Chat" })).toBeInTheDocument();
  });

  it("draws each action as an icon button with no outline", () => {
    renderModal();

    for (const name of ["Export Chat", "Delete Chat"]) {
      const button = screen.getByRole("button", { name });
      expect(button.querySelector("svg")).not.toBeNull();
      expect(button).toHaveClass(...uiIconButtonBorderless.split(" "));
    }
  });

  it("offers both actions for a closed chat", () => {
    renderModal({ closed: true });

    expect(screen.getByRole("button", { name: "Export Chat" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Chat" })).toBeInTheDocument();
  });

  it("wakes the export job while the window is open", () => {
    renderModal();

    expect(wakeServer).toHaveBeenCalledWith(MANAGE_CHAT_JOBS);
  });

  it("downloads the exported file and says how many messages it holds", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole("button", { name: "Export Chat" }));

    expect(exportChatMock).toHaveBeenCalledWith(CHAT_ID);
    expect(downloadTextFileMock).toHaveBeenCalledWith("kael-chat.txt", "export text");
    expect(mockToastSuccess).toHaveBeenCalledWith("Chat exported with 3 messages.");
  });

  it("shows the server's message and downloads nothing when the export fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    exportChatMock.mockRejectedValue(new Error("This chat is too large to export in one file."));
    renderModal();

    await user.click(screen.getByRole("button", { name: "Export Chat" }));

    expect(mockToastError).toHaveBeenCalledWith("This chat is too large to export in one file.");
    expect(downloadTextFileMock).not.toHaveBeenCalled();
  });

  it("asks first, with the normal red Delete button, before deleting the chat", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole("button", { name: "Delete Chat" }));

    const confirm = screen.getByRole("dialog", { name: "Delete Chat" });
    expect(within(confirm).getByText("Delete this chat?")).toBeInTheDocument();
    expect(within(confirm).getByRole("button", { name: "Delete" })).toHaveClass(
      ...colourButtonPrimary.split(" ")
    );
    expect(clearChatMock).not.toHaveBeenCalled();
  });

  it("moves the chat on confirmation, reports success and closes the window", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole("button", { name: "Delete Chat" }));
    const confirm = screen.getByRole("dialog", { name: "Delete Chat" });
    await user.click(within(confirm).getByRole("button", { name: "Delete" }));

    expect(clearChatMock).toHaveBeenCalledWith("dm-1", CHAT_ID);
    expect(mockToastSuccess).toHaveBeenCalledWith(expect.stringContaining("Recently deleted"));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("does nothing when the user cancels moving the chat", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole("button", { name: "Delete Chat" }));
    const confirm = screen.getByRole("dialog", { name: "Delete Chat" });
    await user.click(within(confirm).getByRole("button", { name: "Cancel" }));

    expect(clearChatMock).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: "Delete Chat" })).not.toBeInTheDocument();
  });

  it("shows an error and keeps the question open when moving the chat fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    clearChatMock.mockRejectedValue(new Error("offline"));
    const { onClose } = renderModal();

    await user.click(screen.getByRole("button", { name: "Delete Chat" }));
    const confirm = screen.getByRole("dialog", { name: "Delete Chat" });
    await user.click(within(confirm).getByRole("button", { name: "Delete" }));

    expect(mockToastError).toHaveBeenCalledWith("Failed to delete the chat. Please try again.");
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(within(confirm).getByRole("button", { name: "Delete" })).toBeEnabled()
    );
    expect(within(confirm).getByText("Delete this chat?")).toBeInTheDocument();
  });
});
