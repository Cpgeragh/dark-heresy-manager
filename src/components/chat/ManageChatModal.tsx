// src/components/chat/ManageChatModal.tsx
// The window opened by the gear on a chat row: export the chat, or delete it, which moves it to Recently deleted.

import { useState } from "react";
import { CHAT_LIMITS } from "shared-rules";
import { MANAGE_CHAT_JOBS } from "../../context/wakeJobs";
import { WakeServer } from "../../context/WakeServer";
import { clearChat, exportChat } from "../../services/chatService";
import type { ChatSummaryWithId } from "../../types/Firestore";
import { ExportButton } from "../../ui/buttons/ExportButton";
import { RemoveButton } from "../../ui/buttons/RemoveButton";
import { ConfirmModal } from "../../ui/modals/ConfirmModal";
import { ManageActionRow } from "../../ui/modals/ManageActionRow";
import { ManageModal } from "../../ui/modals/ManageModal";
import { downloadTextFile } from "../../utils/downloadTextFile";
import { useToast } from "../Toast";

interface ManageChatModalProps {
  accountId: string;
  chat: ChatSummaryWithId;
  onClose: () => void;
}

export function ManageChatModal({ accountId, chat, onClose }: ManageChatModalProps) {
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleExport = async () => {
    try {
      const file = await exportChat(chat.id);
      downloadTextFile(file.fileName, file.text);
      toast.success(`Chat exported with ${file.messageCount} messages.`);
    } catch (exportError) {
      console.error("Failed to export chat:", exportError);
      toast.error(
        exportError instanceof Error ? exportError.message : "Failed to export the chat."
      );
    }
  };

  // A refused delete leaves the question open so it can be tried again or cancelled.
  const handleDelete = async () => {
    try {
      await clearChat(accountId, chat.id);
    } catch (deleteError) {
      console.error("Failed to delete chat:", deleteError);
      toast.error("Failed to delete the chat. Please try again.");
      return;
    }
    toast.success(
      `Chat moved to Recently deleted. You can restore it for ${CHAT_LIMITS.binRetentionDays} days.`
    );
    setConfirmOpen(false);
    onClose();
  };

  return (
    <>
      <ManageModal
        title="Manage Chat"
        ariaLabel={`Manage ${chat.characterName}`}
        onClose={onClose}
        suspended={confirmOpen}
      >
        <WakeServer jobs={MANAGE_CHAT_JOBS} />
        <ManageActionRow label="Export Chat" info="Download this conversation as a text file.">
          <ExportButton label="Export Chat" onClick={handleExport} />
        </ManageActionRow>
        <ManageActionRow
          label="Delete Chat"
          info={`Take this chat out of your inbox. You can restore it from Recently deleted for ${CHAT_LIMITS.binRetentionDays} days.`}
        >
          <RemoveButton label="Delete Chat" onClick={() => setConfirmOpen(true)} />
        </ManageActionRow>
      </ManageModal>

      {confirmOpen && (
        <ConfirmModal
          title="Delete Chat"
          message="Delete this chat?"
          confirmLabel="Delete"
          loadingLabel="Deleting"
          onConfirm={handleDelete}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
