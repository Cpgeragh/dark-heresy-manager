// src/components/chat/ChatInboxList.tsx

import type { ChatSummaryWithId } from "../../types/Firestore";
import { DividedList } from "../../ui/DividedList";
import { ErrorState } from "../../ui/ErrorState";
import { uiTextPlaceholder } from "../../ui/styles/editableStyles";
import { ChatInboxItem } from "./ChatInboxItem";
import { uiTextSizeBody } from "../../ui/styles/textSizeStyles";
import { uiMessageBlock } from "../../ui/styles/paddingStyles";

interface ChatInboxListProps {
  accountId: string;
  chats: ChatSummaryWithId[];
  loading: boolean;
  error: Error | null;
  scrollRoot?: Element | null;
  onOpenChat: (chat: ChatSummaryWithId) => void;
}

export function ChatInboxList({
  accountId,
  chats,
  loading,
  error,
  scrollRoot,
  onOpenChat,
}: ChatInboxListProps) {
  if (error) {
    return (
      <ErrorState className={`${uiMessageBlock} text-center`}>
        Unable to load your chats.
      </ErrorState>
    );
  }

  if (loading) return null;

  if (chats.length === 0) {
    return (
      <p className={`${uiTextSizeBody} ${uiTextPlaceholder} text-center ${uiMessageBlock}`}>
        You have no chats yet.
      </p>
    );
  }

  return (
    <DividedList followsHeading={false}>
      {chats.map((chat) => (
        <ChatInboxItem
          key={chat.id}
          accountId={accountId}
          chat={chat}
          scrollRoot={scrollRoot}
          onOpen={() => onOpenChat(chat)}
        />
      ))}
    </DividedList>
  );
}
