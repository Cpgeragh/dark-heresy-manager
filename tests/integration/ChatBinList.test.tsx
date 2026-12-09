// tests/integration/ChatBinList.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { Timestamp } from "firebase/firestore";
import { ChatBinList } from "../../src/components/chat/ChatBinList";
import type { ChatSummaryWithId } from "../../src/types/Firestore";
import {
  uiAfterHeadingGap,
  uiDividedRowList,
  uiStackBody,
  uiStackList,
  uiTextNotice,
} from "../../src/ui/styles/editableStyles";

const DAY = 24 * 60 * 60 * 1000;

function chat(id: string, characterName: string, daysAgo: number): ChatSummaryWithId {
  return {
    id,
    campaignId: "c1",
    characterId: id,
    playerAccountId: "player-1",
    role: "dm",
    otherAccountId: "player-1",
    otherName: "Anna",
    campaignName: "Calixis",
    characterName,
    lastMessage: "Hello",
    lastTimestamp: Timestamp.fromMillis(Date.now() - (daysAgo + 1) * DAY),
    unreadCount: 0,
    closed: false,
    clearedAt: Timestamp.fromMillis(Date.now() - daysAgo * DAY),
  };
}

describe("ChatBinList", () => {
  it("says how long deleted chats are kept", () => {
    render(<ChatBinList chats={[]} onRestore={vi.fn()} />);

    expect(screen.getByText(/stay here for 7 days/)).toBeInTheDocument();
  });

  it("centres the retention note in the shared note style", () => {
    render(<ChatBinList chats={[]} onRestore={vi.fn()} />);

    expect(screen.getByText(/stay here for 7 days/)).toHaveClass(
      "text-center",
      ...uiTextNotice.split(" ")
    );
  });

  it("leaves the same space above and below the retention note", () => {
    const { container } = render(
      <ChatBinList chats={[chat("a", "Brother Kael", 5)]} onRestore={vi.fn()} />
    );

    expect(container.firstElementChild).toHaveClass(...uiStackBody.split(" "));
    expect(container.firstElementChild).not.toHaveClass(...uiStackList.split(" "));
  });

  it("lists the deleted chats as filled rows with no gap added for a heading", () => {
    const { container } = render(
      <ChatBinList chats={[chat("a", "Brother Kael", 5)]} onRestore={vi.fn()} />
    );

    const list = container.firstElementChild?.lastElementChild as HTMLElement;
    expect(list).toContainElement(screen.getByText("Brother Kael"));
    expect(list).toHaveClass(...uiDividedRowList.split(" "));
    expect(list).not.toHaveClass(...uiAfterHeadingGap.split(" "));
  });

  it("shows an empty state", () => {
    render(<ChatBinList chats={[]} onRestore={vi.fn()} />);

    expect(screen.getByText("Nothing has been deleted.")).toBeInTheDocument();
  });

  it("lists the most recently deleted chat first", () => {
    render(
      <ChatBinList
        chats={[chat("a", "Brother Kael", 5), chat("b", "Sister Vex", 1)]}
        onRestore={vi.fn()}
      />
    );

    const names = screen.getAllByText(/Brother Kael|Sister Vex/).map((node) => node.textContent);
    expect(names).toEqual(["Sister Vex", "Brother Kael"]);
  });

  it("restores the chat that was pressed", async () => {
    const user = userEvent.setup();
    const onRestore = vi.fn();
    const chats = [chat("a", "Brother Kael", 5), chat("b", "Sister Vex", 1)];
    render(<ChatBinList chats={chats} onRestore={onRestore} />);

    await user.click(screen.getByRole("button", { name: "Restore Brother Kael" }));
    const confirm = screen.getByRole("dialog", { name: "Restore Chat" });
    expect(onRestore).not.toHaveBeenCalled();
    await user.click(within(confirm).getByRole("button", { name: "Restore" }));

    expect(onRestore).toHaveBeenCalledWith(chats[0]);
  });
});
