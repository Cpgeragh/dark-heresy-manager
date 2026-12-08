// src/context/ChatsContext.tsx
//
// One real-time listener on the signed-in account's own chats, most recent first.
// It feeds the inbox list and the count of unread character chats in the header.

import { useMemo } from "react";
import { limit, orderBy, query } from "firebase/firestore";
import { FIRESTORE_QUERY_LIMITS } from "../constants/firestoreLimits";
import { chatsCollectionRef } from "../firebase/converters";
import { useQuerySubscription } from "../hooks/useFirestoreSubscription";
import type { ChatSummaryWithId } from "../types/Firestore";
import { isChatBinned } from "../utils/chatBin";
import { ChatsContext } from "./useChatsContext";

export function ChatsProvider({
  accountId,
  children,
}: {
  accountId: string;
  children: React.ReactNode;
}) {
  const {
    data: chats,
    loading,
    error,
  } = useQuerySubscription(
    accountId
      ? query(
          chatsCollectionRef(accountId),
          orderBy("lastTimestamp", "desc"),
          limit(FIRESTORE_QUERY_LIMITS.chatsPerAccount)
        )
      : null,
    accountId ? `chats:${accountId}` : null,
    (snapshot) => snapshot.docs.map((chatDocument) => chatDocument.data())
  );

  const { activeChats, clearedChats, unreadChatCount } = useMemo(() => {
    const active: ChatSummaryWithId[] = [];
    const cleared: ChatSummaryWithId[] = [];
    let unreadChatCount = 0;
    for (const chat of chats) {
      if (!isChatBinned(chat)) {
        active.push(chat);
        if (chat.unreadCount > 0) unreadChatCount += 1;
      }
      if (chat.clearedAt) cleared.push(chat);
    }
    return { activeChats: active, clearedChats: cleared, unreadChatCount };
  }, [chats]);

  return (
    <ChatsContext.Provider
      value={{ chats, activeChats, clearedChats, loading, error, unreadChatCount }}
    >
      {children}
    </ChatsContext.Provider>
  );
}
