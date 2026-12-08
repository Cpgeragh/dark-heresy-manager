// src/components/chat/ChatMessageList.tsx

import { useEffect, useRef } from "react";
import type { ChatMessage } from "../../types/Firestore";
import { buildChatListItems } from "../../utils/chatDayGroups";
import { isPendingMessage } from "../../utils/chatPending";
import { recordComponentRender } from "../../performance/performanceMetrics";
import { LoadingDots } from "../../ui/LoadingDots";
import {
  uiDividerTop,
  uiInactiveItem,
  uiInlineRow,
  uiTextError,
  uiTextMeta,
  uiTextPlaceholder,
  uiUnderLabel,
  uiStackList,
} from "../../ui/styles/editableStyles";
import {
  colourAmberFill,
  colourAmberPlain,
  colourFillRaised,
  colourMetadataLabelText,
  colourOnAmberDim,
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

  return (
    <div className={`flex flex-col ${uiStackList} ${uiInsetY} pr-1`}>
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
      {buildChatListItems(messages).map((item) => {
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
        return (
          <div
            key={item.key}
            aria-busy={isPending || undefined}
            className={`flex ${isOwn ? "justify-end" : "justify-start"} ${isPending ? uiInactiveItem : ""}`}
          >
            <div
              className={`${uiWidthChatBubble} ${uiFieldPaddingLarge} ${uiCorner} ${uiTextSizeBody} ${
                isOwn ? colourAmberFill : `${colourFillRaised} ${colourTextPrimary}`
              }`}
            >
              <p className="break-words">{message.text}</p>
              {message.timestamp && !isPending && (
                <p
                  className={`${uiTextSizeSmall} ${uiUnderLabel} ${isOwn ? colourOnAmberDim : colourMetadataLabelText}`}
                >
                  {message.timestamp.toDate().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              )}
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
