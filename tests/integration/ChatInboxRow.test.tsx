// tests/integration/ChatInboxRow.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { Timestamp } from "firebase/firestore";

vi.mock("../../src/components/Toast", () => ({
  useToast: () => ({ error: vi.fn(), success: vi.fn() }),
}));

import { ChatInboxRow } from "../../src/components/chat/ChatInboxRow";
import type { ChatSummaryWithId } from "../../src/types/Firestore";
import { uiRoundedDividedEntry, uiTextNoticeLarge } from "../../src/ui/styles/editableStyles";
import { uiSoftAmberGlowPulse } from "../../src/ui/styles/glowPulseStyles";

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
    lastMessage: "Need backup",
    lastTimestamp: Timestamp.fromDate(new Date(2020, 0, 3, 12, 0)),
    unreadCount: 0,
    closed: false,
    ...over,
  };
}

function renderRow(
  over: Partial<ChatSummaryWithId> = {},
  props: Partial<React.ComponentProps<typeof ChatInboxRow>> = {}
) {
  return render(
    <ChatInboxRow
      accountId="dm-1"
      chat={chat(over)}
      picture={{ status: "none" }}
      onOpen={vi.fn()}
      {...props}
    />
  );
}

describe("ChatInboxRow", () => {
  it("shows only the campaign name directly below the character name", () => {
    const { container } = renderRow();

    expect(container.firstElementChild).toHaveClass(...uiRoundedDividedEntry.split(" "));
    expect(container.firstElementChild).not.toHaveClass("animate-psy-pulse");
    expect(screen.getByText("Brother Kael")).toBeInTheDocument();
    expect(screen.getByText("Calixis")).toBeInTheDocument();
    expect(screen.queryByText("Anna", { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByText("Need backup")).not.toBeInTheDocument();
  });

  it("shows the date of an older last message", () => {
    renderRow();

    const expected = new Date(2020, 0, 3, 12, 0).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("glows when unread and includes the count only in the accessible name", () => {
    const { container } = renderRow({ unreadCount: 3 });

    expect(container.firstElementChild).toHaveClass(...uiSoftAmberGlowPulse.split(" "));
    expect(screen.queryByText("3")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Brother Kael, Anna, 3 unread" })
    ).toBeInTheDocument();
  });

  it("shows a Closed chip and says so in the accessible name", () => {
    renderRow({ closed: true });

    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Brother Kael, Anna, closed" })).toBeInTheDocument();
  });

  it("opens the chat when pressed", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderRow({}, { onOpen });

    await user.click(screen.getByRole("button", { name: "Brother Kael, Anna" }));

    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("has a gear after the time, at the right end of the row", () => {
    renderRow();

    const gear = screen.getByRole("button", { name: "Manage Brother Kael" });
    expect(gear.querySelector("svg")).not.toBeNull();
    const time = gear.previousElementSibling as HTMLElement;
    expect(time).toHaveClass(...uiTextNoticeLarge.split(" "));
    expect(gear.parentElement).toHaveClass("pointer-events-auto", "shrink-0", "self-center");
    expect(gear.nextElementSibling).toBeNull();
  });

  it("opens the Manage Chat window from the gear without opening the chat", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderRow({}, { onOpen });

    await user.click(screen.getByRole("button", { name: "Manage Brother Kael" }));

    expect(screen.getByRole("dialog", { name: "Manage Brother Kael" })).toBeInTheDocument();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("closes the Manage Chat window with its Close button", async () => {
    const user = userEvent.setup();
    renderRow();

    await user.click(screen.getByRole("button", { name: "Manage Brother Kael" }));
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog", { name: "Manage Brother Kael" })).not.toBeInTheDocument();
  });

  it("keeps the gear on a closed chat", () => {
    renderRow({ closed: true });

    expect(screen.getByRole("button", { name: "Manage Brother Kael" })).toBeInTheDocument();
  });

  it("has the gear even when the chat has no time yet", () => {
    renderRow({ lastTimestamp: null });

    expect(screen.getByRole("button", { name: "Manage Brother Kael" })).toBeInTheDocument();
  });

  it("uses the character's initials in the DM's inbox", () => {
    renderRow({ role: "dm" });

    expect(screen.getByText("BK")).toBeInTheDocument();
  });

  it("uses the DM's initials in the player's inbox", () => {
    renderRow({ role: "player", otherName: "Marcus Vane" });

    expect(screen.getByText("MV")).toBeInTheDocument();
  });

  it("passes the picture through to the avatar", () => {
    const { container } = renderRow(
      {},
      { picture: { status: "ready", url: "data:image/png;base64,AA" } }
    );

    expect(container.querySelector("img")).toHaveAttribute("src", "data:image/png;base64,AA");
  });
});
