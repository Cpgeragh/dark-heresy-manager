// src/components/chat/ChatInboxRow.tsx

import { useState } from "react";
import type { ChatSummaryWithId } from "../../types/Firestore";
import { DividedListRow } from "../../ui/DividedList";
import { CardOverlayButton } from "../../ui/buttons/CardOverlayButton";
import { IconButton } from "../../ui/buttons/IconButton";
import { Chip } from "../../ui/chips/Chip";
import { GearIcon } from "../../ui/icons/GearIcon";
import { uiIconSize } from "../../ui/styles/iconStyles";
import {
  uiInlineRow,
  uiOverlayItemNameHover,
  uiOverlayPeerHoverText,
  uiTextMeta,
  uiTextNoticeLarge,
  uiSplitRow,
} from "../../ui/styles/editableStyles";
import { uiSoftAmberGlowPulse } from "../../ui/styles/glowPulseStyles";
import { formatChatListTime } from "../../utils/formatChatListTime";
import { ChatAvatar, type ChatAvatarPicture } from "./ChatAvatar";
import { uiLayerLocal } from "../../ui/styles/layerStyles";
import { ManageChatModal } from "./ManageChatModal";
import { UnreadBadge } from "./UnreadBadge";

interface ChatInboxRowProps {
  accountId: string;
  chat: ChatSummaryWithId;
  picture: ChatAvatarPicture;
  onOpen: () => void;
}

export function ChatInboxRow({ accountId, chat, picture, onOpen }: ChatInboxRowProps) {
  const [manageOpen, setManageOpen] = useState(false);
  const avatarName = chat.role === "dm" ? chat.characterName : chat.otherName;
  const isUnread = chat.unreadCount > 0;
  const label = [
    `${chat.characterName}, ${chat.otherName}`,
    isUnread ? `${chat.unreadCount} unread` : null,
    chat.closed ? "closed" : null,
  ]
    .filter(Boolean)
    .join(", ");
  const time = chat.lastTimestamp ? formatChatListTime(chat.lastTimestamp.toDate()) : null;

  return (
    <>
      <DividedListRow className={isUnread ? `text-left ${uiSoftAmberGlowPulse}` : "text-left"}>
        <CardOverlayButton label={label} onClick={onOpen} />
        <div
          className={`pointer-events-none relative ${uiLayerLocal} ${uiSplitRow} min-w-0 flex-1 ${uiOverlayPeerHoverText}`}
        >
          <ChatAvatar name={avatarName} picture={picture} />
          <div className="min-w-0 flex-1">
            <div className={uiInlineRow}>
              <span className={`${uiOverlayItemNameHover} truncate`}>{chat.characterName}</span>
              <UnreadBadge count={chat.unreadCount} variant="dot" />
              {chat.closed && <Chip colour="slate">Closed</Chip>}
            </div>
            <p className={`${uiTextMeta} truncate`}>{chat.campaignName}</p>
          </div>
          <div
            className={`${uiInlineRow} relative ${uiLayerLocal} pointer-events-auto shrink-0 self-center`}
          >
            {time && <span className={uiTextNoticeLarge}>{time}</span>}
            <IconButton
              label={`Manage ${chat.characterName}`}
              aria-haspopup="dialog"
              aria-expanded={manageOpen}
              onClick={(event) => {
                event.preventDefault();
                setManageOpen(true);
              }}
              icon={<GearIcon className={uiIconSize.px18} />}
            />
          </div>
        </div>
      </DividedListRow>

      {manageOpen && (
        <ManageChatModal accountId={accountId} chat={chat} onClose={() => setManageOpen(false)} />
      )}
    </>
  );
}
