// src/components/chat/KeepOrDeleteChatModal.tsx

import { CHAT_LIMITS } from "shared-rules";
import { Button } from "../../ui/buttons/Button";
import { ConfirmModal } from "../../ui/modals/ConfirmModal";
import { uiTwoColumnGrid } from "../../ui/styles/editableStyles";

interface KeepOrDeleteChatModalProps {
  busy: boolean;
  count?: number;
  about?: "character" | "campaign";
  onKeep: () => void;
  onDelete: () => void;
}

export function KeepOrDeleteChatModal({
  busy,
  count = 1,
  about = "character",
  onKeep,
  onDelete,
}: KeepOrDeleteChatModalProps) {
  const many = count > 1;
  const title = many ? "Keep Your Chats?" : "Keep Your Chat?";
  const days = CHAT_LIMITS.binRetentionDays;
  const message = many
    ? `You have ${count} chats about this ${about}. You can keep them, or delete them. Deleted chats stay in Recently deleted for ${days} days, where you can restore them.`
    : `You have a chat about this ${about}. You can keep it, or delete it. A deleted chat stays in Recently deleted for ${days} days, where you can restore it.`;

  return (
    <ConfirmModal
      title={title}
      message={message}
      dismissible={false}
      onCancel={() => undefined}
      actions={
        <div className={uiTwoColumnGrid}>
          <Button variant="neutral" onClick={onKeep} disabled={busy}>
            {many ? "Keep My Chats" : "Keep My Chat"}
          </Button>
          <Button variant="primary" onClick={onDelete} loading={busy} loadingLabel="Deleting">
            {many ? "Delete My Chats" : "Delete My Chat"}
          </Button>
        </div>
      }
    />
  );
}
