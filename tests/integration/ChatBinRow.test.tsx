// tests/integration/ChatBinRow.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { Timestamp } from "firebase/firestore";
import { ChatBinRow } from "../../src/components/chat/ChatBinRow";
import type { ChatSummaryWithId } from "../../src/types/Firestore";
import {
  uiRoundedDividedEntry,
  uiTextNoticeBody,
  uiTextNoticeLarge,
} from "../../src/ui/styles/editableStyles";

const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days: number) {
  return Timestamp.fromMillis(Date.now() - days * DAY);
}

function chat(over: Partial<ChatSummaryWithId> = {}): ChatSummaryWithId {
  return {
    id: "c1__char-1__player-1",
    campaignId: "c1",
    characterId: "char-1",
    playerAccountId: "player-1",
    role: "dm",
    otherAccountId: "player-1",
    otherName: "Anna",
    campaignName: "Calixis",
    characterName: "Brother Kael",
    lastMessage: "Hello",
    lastTimestamp: daysAgo(4),
    unreadCount: 0,
    closed: false,
    clearedAt: daysAgo(3.5),
    ...over,
  };
}

function renderRow(over: Partial<ChatSummaryWithId> = {}, onRestore = vi.fn()) {
  const { container } = render(<ChatBinRow chat={chat(over)} onRestore={onRestore} />);
  return { container, onRestore };
}

describe("ChatBinRow", () => {
  it("shows the character, the person, the campaign and the days left", () => {
    const { container } = renderRow();

    expect(container.firstElementChild).toHaveClass(...uiRoundedDividedEntry.split(" "));
    expect(screen.getByText("Brother Kael")).toBeInTheDocument();
    expect(screen.getByText("Calixis")).toBeInTheDocument();
    expect(screen.getByText("4 days left")).toBeInTheDocument();
    expect(screen.queryByText(/Anna/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Deleted/)).not.toBeInTheDocument();
  });

  it("says 1 day left on the last day", () => {
    renderRow({ clearedAt: daysAgo(6.5), lastTimestamp: daysAgo(7) });

    expect(screen.getByText("1 day left")).toBeInTheDocument();
  });

  it("says removal is due once the days are used up", () => {
    renderRow({ clearedAt: daysAgo(8), lastTimestamp: daysAgo(9) });

    expect(screen.getByText("Removal due")).toBeInTheDocument();
  });

  it("says earlier messages were deleted when newer messages arrived since", () => {
    renderRow({ lastTimestamp: daysAgo(1) });

    expect(screen.getByText("Earlier messages deleted")).toBeInTheDocument();
    expect(screen.getByText("4 days left")).toBeInTheDocument();
  });

  it("shows the days left in amber body text beside the restore button, centred in the row", () => {
    renderRow();

    const restore = screen.getByRole("button", { name: "Restore Brother Kael" });
    const daysLeft = screen.getByText("4 days left");
    expect(daysLeft).toHaveClass(...uiTextNoticeBody.split(" "));
    expect(daysLeft).not.toHaveClass(...uiTextNoticeLarge.split(" "));
    expect(daysLeft.nextElementSibling).toBe(restore);
    expect(restore.parentElement).toHaveClass("shrink-0", "self-center");
    expect(restore.parentElement?.nextElementSibling).toBeNull();
  });

  it("draws Restore as an icon button, with no gear and no Restore words on the row", () => {
    renderRow();

    const restore = screen.getByRole("button", { name: "Restore Brother Kael" });
    expect(restore.querySelector("svg")).not.toBeNull();
    expect(restore.textContent).toBe("");
    expect(screen.queryByRole("button", { name: /Manage/ })).not.toBeInTheDocument();
  });

  it("asks before restoring and restores nothing until Restore is confirmed", async () => {
    const user = userEvent.setup();
    const { onRestore } = renderRow();

    await user.click(screen.getByRole("button", { name: "Restore Brother Kael" }));

    const confirm = screen.getByRole("dialog", { name: "Restore Chat" });
    expect(
      within(confirm).getByText(/Restore this chat\? It returns to your inbox/)
    ).toBeInTheDocument();
    expect(onRestore).not.toHaveBeenCalled();
  });

  it("restores the chat when Restore is confirmed, and closes the question", async () => {
    const user = userEvent.setup();
    const { onRestore } = renderRow();

    await user.click(screen.getByRole("button", { name: "Restore Brother Kael" }));
    const confirm = screen.getByRole("dialog", { name: "Restore Chat" });
    await user.click(within(confirm).getByRole("button", { name: "Restore" }));

    expect(onRestore).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Restore Chat" })).not.toBeInTheDocument()
    );
  });

  it("restores nothing when the question is cancelled", async () => {
    const user = userEvent.setup();
    const { onRestore } = renderRow();

    await user.click(screen.getByRole("button", { name: "Restore Brother Kael" }));
    const confirm = screen.getByRole("dialog", { name: "Restore Chat" });
    await user.click(within(confirm).getByRole("button", { name: "Cancel" }));

    expect(onRestore).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: "Restore Chat" })).not.toBeInTheDocument();
  });

  it("uses the character's initials in the DM's view", () => {
    renderRow({ role: "dm" });

    expect(screen.getByText("BK")).toBeInTheDocument();
  });

  it("uses the DM's initials in the player's view", () => {
    renderRow({ role: "player", otherName: "Marcus Vane" });

    expect(screen.getByText("MV")).toBeInTheDocument();
  });
});
