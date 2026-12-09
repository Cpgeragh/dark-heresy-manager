// src/components/chat/ChatBinRow.tsx

import { useState } from "react";
import type { ChatSummaryWithId } from "../../types/Firestore";
import { DividedListRow } from "../../ui/DividedList";
import { RestoreButton } from "../../ui/buttons/RestoreButton";
import { ConfirmModal } from "../../ui/modals/ConfirmModal";
import {
  uiInlineRow,
  uiItemName,
  uiSplitRow,
  uiTextMeta,
  uiTextNoticeBody,
} from "../../ui/styles/editableStyles";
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
  const [confirmOpen, setConfirmOpen] = useState(false);
  const avatarName = chat.role === "dm" ? chat.characterName : chat.otherName;
  const daysLeft = chat.clearedAt ? daysLeftInBin(chat.clearedAt) : 0;
  const earlierMessagesDeleted = !isChatBinned(chat);

  return (
    <>
      <DividedListRow className={uiSplitRow}>
        <ChatAvatar name={avatarName} picture={{ status: "none" }} />
        <div className="min-w-0 flex-1">
          <span className={`${uiItemName} block truncate`}>{chat.characterName}</span>
          <p className={`${uiTextMeta} truncate`}>{chat.campaignName}</p>
          {earlierMessagesDeleted && <p className={uiTextMeta}>Earlier messages deleted</p>}
        </div>
        <div className={`${uiInlineRow} shrink-0 self-center`}>
          <span className={uiTextNoticeBody}>{describeDaysLeft(daysLeft)}</span>
          <RestoreButton
            label={`Restore ${chat.characterName}`}
            onClick={() => setConfirmOpen(true)}
          />
        </div>
      </DividedListRow>

      {confirmOpen && (
        <ConfirmModal
          title="Restore Chat"
          message="Restore this chat? It returns to your inbox with its old messages."
          confirmLabel="Restore"
          confirmVariant="neutral"
          onConfirm={async () => {
            await onRestore();
            setConfirmOpen(false);
          }}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
