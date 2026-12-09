// src/components/chat/ChatBinList.tsx

import { CHAT_LIMITS } from "shared-rules";
import type { ChatSummaryWithId } from "../../types/Firestore";
import { DividedList } from "../../ui/DividedList";
import { uiStackBody, uiTextNotice, uiTextPlaceholder } from "../../ui/styles/editableStyles";
import { ChatBinRow } from "./ChatBinRow";
import { uiTextSizeBody } from "../../ui/styles/textSizeStyles";
import { uiMessageBlock } from "../../ui/styles/paddingStyles";

interface ChatBinListProps {
  chats: ChatSummaryWithId[];
  onRestore: (chat: ChatSummaryWithId) => Promise<void> | void;
}

export function ChatBinList({ chats, onRestore }: ChatBinListProps) {
  const newestFirst = [...chats].sort(
    (a, b) => (b.clearedAt?.toMillis() ?? 0) - (a.clearedAt?.toMillis() ?? 0)
  );

  return (
    <div className={uiStackBody}>
      <p className={`${uiTextNotice} text-center`}>
        Deleted chats stay here for {CHAT_LIMITS.binRetentionDays} days, then they are removed for
        good.
      </p>
      {newestFirst.length === 0 ? (
        <p className={`${uiTextSizeBody} ${uiTextPlaceholder} text-center ${uiMessageBlock}`}>
          Nothing has been deleted.
        </p>
      ) : (
        <DividedList followsHeading={false}>
          {newestFirst.map((chat) => (
            <ChatBinRow key={chat.id} chat={chat} onRestore={() => onRestore(chat)} />
          ))}
        </DividedList>
      )}
    </div>
  );
}
