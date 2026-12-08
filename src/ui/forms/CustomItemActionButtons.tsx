// src/ui/forms/CustomItemActionButtons.tsx

import type { CampaignCustomItem } from "../../types/CustomItems";
import type {
  CustomItemLibraryAction,
  CustomItemLibraryActionCallbacks,
} from "../../types/CustomItemActions";
import { Button } from "../buttons/Button";
import { ArchiveCustomItemButton } from "./ArchiveCustomItemButton";
import { ConfirmInline } from "./ConfirmInline";
import { uiSpaceAbove } from "../styles/marginStyles";
import { uiButtonRow } from "../styles/editableStyles";

interface Props extends CustomItemLibraryActionCallbacks {
  libraryItem: CampaignCustomItem;
  isDM: boolean;
  canEditDefinition: boolean;
  busyAction?: CustomItemLibraryAction | null;
  className?: string;
}

export function CustomItemActionButtons({
  libraryItem,
  isDM,
  canEditDefinition,
  busyAction = null,
  className = `${uiSpaceAbove} ${uiButtonRow}`,
  onEditDefinition,
  onPublish,
  onArchive,
  onUpdateAllCopies,
}: Props) {
  if (!canEditDefinition && !isDM) return null;
  const busy = busyAction !== null;

  return (
    <div className={className}>
      {canEditDefinition && libraryItem.status !== "archived" && (
        <Button size="xs" onClick={onEditDefinition} disabled={busy}>
          Edit Definition
        </Button>
      )}
      {isDM && !libraryItem.publishedVersionId && libraryItem.status === "draft" && (
        <Button
          size="xs"
          onClick={onPublish}
          disabled={busy && busyAction !== "publish"}
          loading={busyAction === "publish"}
          loadingLabel="Publishing"
        >
          Publish
        </Button>
      )}
      {isDM && libraryItem.status !== "archived" && (
        <ArchiveCustomItemButton
          name={libraryItem.name}
          busy={busy}
          archiving={busyAction === "archive"}
          onArchive={() => onArchive?.()}
        />
      )}
      {isDM && !!libraryItem.publishedVersionId && !!libraryItem.draftVersionId && (
        <ConfirmInline
          triggerLabel="Update All Copies"
          triggerLoading={busyAction === "updateAll"}
          triggerLoadingLabel="Updating"
          size="xs"
          variant="warning"
          question="Publish and update copies?"
          confirmLabel="Update All Copies"
          cancelLabel="Cancel"
          busy={busy}
          busyLabel="Updating"
          onConfirm={() => onUpdateAllCopies?.()}
        />
      )}
    </div>
  );
}
