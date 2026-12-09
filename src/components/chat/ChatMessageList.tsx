// src/components/chat/ChatMessageList.tsx

import { useEffect, useRef } from "react";
import type { ChatMessage } from "../../types/Firestore";
import { buildChatListItems } from "../../utils/chatDayGroups";
import { isPendingMessage } from "../../utils/chatPending";
import { formatChatMessageTime } from "../../utils/formatChatListTime";
import { recordComponentRender } from "../../performance/performanceMetrics";
import { LoadingDots } from "../../ui/LoadingDots";
import {
  uiDividerTop,
  uiInactiveItem,
  uiInlineRow,
  uiTextError,
  uiTextMeta,
  uiTextNoticeLarge,
  uiTextPlaceholder,
  uiUnderLabel,
  uiStackList,
} from "../../ui/styles/editableStyles";
import {
  colourAmberPlain,
  colourFillRaised,
  colourFillSky,
  colourTextOnFill,
  colourTextPrimary,
} from "../../ui/styles/colourTokens";
import { uiFocusRing, uiOpacityHover, uiPressFeedback } from "../../ui/styles/buttonStyles";
import { uiCorner } from "../../ui/styles/shapeStyles";
import { uiWidthChatBubble } from "../../ui/styles/widthStyles";
import { uiTextSizeBody, uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiMessageBlock, uiFieldPaddingLarge, uiInsetY } from "../../ui/styles/paddingStyles";

interface ChatMessageListProps {
  messages: ChatMessage[];
  currentAccountId: string;
  onLoadOlder: () => void;
  loadingOlder: boolean;
  hasOlderMessages: boolean;
  olderError: Error | null;
}

export function ChatMessageList({
  messages,
  currentAccountId,
  onLoadOlder,
  loadingOlder,
  hasOlderMessages,
  olderError,
}: ChatMessageListProps) {
  recordComponentRender("ChatMessageList");
  const bottomRef = useRef<HTMLDivElement>(null);
  const newestMessageId = messages.at(-1)?.id;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [newestMessageId]);

  if (messages.length === 0) {
    return (
      <p className={`${uiTextSizeSmall} ${uiTextPlaceholder} ${uiMessageBlock} text-center`}>
        No messages yet.
      </p>
    );
  }

  const now = new Date();
  return (
    <div className={`flex flex-col ${uiStackList} ${uiInsetY}`}>
      {hasOlderMessages && (
        <button
          type="button"
          className={`self-center ${uiTextSizeSmall} ${colourAmberPlain} transition ${
            loadingOlder ? "cursor-wait" : uiOpacityHover
          } ${uiPressFeedback(!loadingOlder)} ${uiFocusRing}`}
          onClick={onLoadOlder}
          disabled={loadingOlder}
        >
          {loadingOlder ? (
            <span>
              Loading older messages
              <LoadingDots />
            </span>
          ) : (
            "Load older messages"
          )}
        </button>
      )}
      {olderError && (
        <p className={`${uiTextSizeSmall} ${uiTextError} text-center`}>
          Older messages could not be loaded. Try again.
        </p>
      )}
      {buildChatListItems(messages, now).map((item) => {
        if (item.kind === "divider") {
          return (
            <div key={item.key} className={`${uiInlineRow} ${uiInsetY}`}>
              <span aria-hidden="true" className={`flex-1 ${uiDividerTop}`} />
              <span className={uiTextMeta}>{item.label}</span>
              <span aria-hidden="true" className={`flex-1 ${uiDividerTop}`} />
            </div>
          );
        }

        const { message } = item;
        const isOwn = message.fromAccountId === currentAccountId;
        const isPending = isPendingMessage(message);
        const timestamp = isPending ? null : message.timestamp?.toDate();
        return (
          <div
            key={item.key}
            aria-busy={isPending || undefined}
            className={isPending ? uiInactiveItem : undefined}
          >
            <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
              <div
                className={`${uiWidthChatBubble} ${uiFieldPaddingLarge} ${uiCorner} ${uiTextSizeBody} ${
                  isOwn ? `${colourFillSky} ${colourTextOnFill}` : `${colourFillRaised} ${colourTextPrimary}`
                }`}
              >
                <p className="break-words">{message.text}</p>
              </div>
            </div>
            {timestamp && (
              <time
                dateTime={timestamp.toISOString()}
                className={`block text-center ${uiTextNoticeLarge} ${uiUnderLabel}`}
              >
                {formatChatMessageTime(timestamp, now)}
              </time>
            )}
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
