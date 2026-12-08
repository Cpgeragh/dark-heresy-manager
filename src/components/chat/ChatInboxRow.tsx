// src/components/chat/ChatInboxRow.tsx

import type { ChatSummaryWithId } from "../../types/Firestore";
import { DividedListRow } from "../../ui/DividedList";
import { CardOverlayButton } from "../../ui/buttons/CardOverlayButton";
import { Chip } from "../../ui/chips/Chip";
import {
  uiInlineRow,
  uiOverlayItemNameHover,
  uiOverlayPeerHoverText,
  uiTextMeta,
  uiTextNotice,
  uiSplitRow,
} from "../../ui/styles/editableStyles";
import { uiSoftAmberGlowPulse } from "../../ui/styles/glowPulseStyles";
import { formatChatListTime } from "../../utils/formatChatListTime";
import { ChatAvatar, type ChatAvatarPicture } from "./ChatAvatar";
import { uiLayerLocal } from "../../ui/styles/layerStyles";
import { UnreadBadge } from "./UnreadBadge";

interface ChatInboxRowProps {
  chat: ChatSummaryWithId;
  picture: ChatAvatarPicture;
  onOpen: () => void;
}

export function ChatInboxRow({ chat, picture, onOpen }: ChatInboxRowProps) {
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
        {time && <span className={`${uiTextNotice} shrink-0 self-start`}>{time}</span>}
      </div>
    </DividedListRow>
  );
}
