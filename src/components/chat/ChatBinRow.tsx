// src/components/chat/ChatBinRow.tsx

import type { ChatSummaryWithId } from "../../types/Firestore";
import { DividedListRow } from "../../ui/DividedList";
import { Button } from "../../ui/buttons/Button";
import { uiItemName, uiSplitRow, uiTextMeta } from "../../ui/styles/editableStyles";
import { daysLeftInBin, isChatBinned } from "../../utils/chatBin";
import { ChatAvatar } from "./ChatAvatar";

interface ChatBinRowProps {
  chat: ChatSummaryWithId;
  onRestore: () => Promise<void> | void;
}

function describeDaysLeft(daysLeft: number): string {
  if (daysLeft <= 0) return "Removal due";
  return daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
}

export function ChatBinRow({ chat, onRestore }: ChatBinRowProps) {
  const avatarName = chat.role === "dm" ? chat.characterName : chat.otherName;
  const daysLeft = chat.clearedAt ? daysLeftInBin(chat.clearedAt) : 0;
  const status = isChatBinned(chat) ? "Deleted" : "Earlier messages deleted";

  return (
    <DividedListRow className={uiSplitRow}>
      <ChatAvatar name={avatarName} picture={{ status: "none" }} />
      <div className="min-w-0 flex-1">
        <span className={`${uiItemName} block truncate`}>{chat.characterName}</span>
        <p className={`${uiTextMeta} truncate`}>
          {chat.otherName} · {chat.campaignName}
        </p>
        <p className={uiTextMeta}>
          {status} · {describeDaysLeft(daysLeft)}
        </p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        aria-label={`Restore ${chat.characterName}`}
        onClick={onRestore}
      >
        Restore
      </Button>
    </DividedListRow>
  );
}
