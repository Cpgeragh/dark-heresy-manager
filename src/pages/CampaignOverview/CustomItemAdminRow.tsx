// src/pages/CampaignOverview/CustomItemAdminRow.tsx

import { useWakeServer } from "../../context/useServerWake";
import { CUSTOM_ITEM_LIBRARY_JOBS } from "../../context/wakeJobs";
import { useState } from "react";
import type { CampaignCustomItem, CustomItemCategory } from "../../types/CustomItems";
import { Button } from "../../ui/buttons/Button";
import { Chip } from "../../ui/chips/Chip";
import {
  uiChipRow,
  uiTileSideActions,
  uiSection,
  uiSplitRowTop,
  uiTextError,
  uiTextErrorLine,
  uiUnderLabel,
} from "../../ui/styles/editableStyles";
import { ConfirmInline } from "../../ui/forms/ConfirmInline";
import { ArchiveCustomItemButton } from "../../ui/forms/ArchiveCustomItemButton";
import { DeleteConfirmModal } from "../../ui/modals/DeleteConfirmModal";
import { useToast } from "../../components/Toast";
import {
  permanentlyDeleteCustomItem,
  preflightPermanentCustomItemDeletion,
  restoreCustomItem,
  type CustomItemOperationPreflight,
} from "../../services/customItemService";
import { StatusBadge } from "../../ui/chips/StatusBadge";
import { PendingOverlay } from "../../ui/PendingOverlay";
import { useCustomItemLibraryActions } from "../../hooks/useCustomItemLibraryActions";
import { CUSTOM_ITEM_CATEGORY_LABELS } from "../../constants/customItems";
import { recordComponentRender } from "../../performance/performanceMetrics";
import { colourMetadataLabelText, colourTextPrimary } from "../../ui/styles/colourTokens";
import { uiTextSizeBody, uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiCapsLabel, uiWeightMedium } from "../../ui/styles/typographyStyles";

type ManagementBusyAction = "restore" | "delete";
type PreflightState = {
  loading: boolean;
  result?: CustomItemOperationPreflight;
  error?: string;
};

function impactDetails(state: PreflightState) {
  if (state.error) return <span className={uiTextErrorLine}>{state.error}</span>;
  if (!state.result) return null;
  return (
    <span
      className={
        state.result.safe
          ? `${uiTextSizeSmall} ${colourMetadataLabelText}`
          : `${uiTextSizeSmall} ${uiTextError}`
      }
    >
      {state.result.safe
        ? `Affects ${state.result.affectedDocuments} document${state.result.affectedDocuments === 1 ? "" : "s"}${state.result.affectedCopies ? ` (${state.result.affectedCopies} linked copies)` : ""}.`
        : (state.result.reason ?? "This operation is not safe to start.")}
    </span>
  );
}

export function CustomItemAdminRow({
  item,
  campaignId,
  userId,
}: {
  item: CampaignCustomItem;
  campaignId: string;
  userId: string;
}) {
  useWakeServer(CUSTOM_ITEM_LIBRARY_JOBS);
  recordComponentRender("CustomItemAdminRow");
  const [managementBusyAction, setManagementBusyAction] = useState<ManagementBusyAction | null>(
    null
  );
  const [deletePreflight, setDeletePreflight] = useState<PreflightState>({ loading: false });
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const toast = useToast();
  const { publishDefinition, archiveDefinition, updateAllCopies, getBusyAction } =
    useCustomItemLibraryActions<CustomItemCategory>({
      campaignId,
      userId,
      itemLabel: item.name,
      messageStyle: "namedItem",
    });
  const busyAction = getBusyAction(item.id) ?? managementBusyAction;
  const busy = busyAction !== null;

  const loadPreflight = async (
    setter: (state: PreflightState) => void,
    operation: () => Promise<CustomItemOperationPreflight>
  ) => {
    setter({ loading: true });
    try {
      setter({ loading: false, result: await operation() });
    } catch (error) {
      setter({
        loading: false,
        error: error instanceof Error ? error.message : "Unable to check this operation.",
      });
    }
  };

  const handleRestore = async () => {
    setManagementBusyAction("restore");
    try {
      await restoreCustomItem({ campaignId, customItemId: item.id, actorUserId: userId });
      toast.success(`${item.name} restored.`);
    } catch (err) {
      console.error("Failed to restore item:", err);
      toast.error("Failed to restore item.");
    } finally {
      setManagementBusyAction(null);
    }
  };

  const handleDelete = async (): Promise<boolean> => {
    setManagementBusyAction("delete");
    try {
      await permanentlyDeleteCustomItem({ campaignId, customItemId: item.id });
      toast.success(`${item.name} permanently deleted.`);
      setConfirmingDelete(false);
      return true;
    } catch (err) {
      console.error("Failed to delete item:", err);
      toast.error("Failed to delete item.");
      return false;
    } finally {
      setManagementBusyAction(null);
    }
  };

  // The count loads first, under the row's loading cover, and then the question opens with it.
  const openDelete = async () => {
    await loadPreflight(setDeletePreflight, () =>
      preflightPermanentCustomItemDeletion({ campaignId, customItemId: item.id })
    );
    setConfirmingDelete(true);
  };

  const closeDelete = () => {
    setConfirmingDelete(false);
    setDeletePreflight({ loading: false });
  };

  return (
    <div className={`${uiSection} relative`}>
      <div className={uiSplitRowTop}>
        <div className="min-w-0">
          <div className={`${uiChipRow} items-center`}>
            <span className={`${uiTextSizeBody} ${uiWeightMedium} ${colourTextPrimary}`}>
              {item.name}
            </span>
            <Chip colour="slate" className={uiCapsLabel}>
              {CUSTOM_ITEM_CATEGORY_LABELS[item.category]}
            </Chip>
            <StatusBadge status={item.status} />
          </div>
          <p className={`${uiTextSizeSmall} ${colourMetadataLabelText} ${uiUnderLabel}`}>
            {item.creator.characterName ?? "Unknown character"}
          </p>
        </div>
        <div className={`${uiTileSideActions} flex-wrap`}>
          {item.status === "draft" && (
            <Button
              size="xs"
              onClick={() => publishDefinition(item)}
              disabled={busy && busyAction !== "publish"}
              loading={busyAction === "publish"}
              loadingLabel="Publishing"
            >
              Publish
            </Button>
          )}
          {item.status !== "archived" && (
            <ArchiveCustomItemButton
              name={item.name}
              busy={busy}
              archiving={busyAction === "archive"}
              onArchive={() => archiveDefinition(item)}
            />
          )}
          {item.status === "published" && !!item.draftVersionId && (
            <ConfirmInline
              triggerLabel="Update All Copies"
              triggerLoading={busyAction === "updateAll"}
              triggerLoadingLabel="Updating"
              question="Publish and update copies?"
              confirmLabel="Update All Copies"
              cancelLabel="Cancel"
              variant="warning"
              size="xs"
              busy={busy}
              busyLabel="Updating"
              onConfirm={() => updateAllCopies(item)}
            />
          )}
          {item.status === "archived" && (
            <Button
              size="xs"
              onClick={handleRestore}
              disabled={busy && busyAction !== "restore"}
              loading={busyAction === "restore"}
              loadingLabel="Restoring"
            >
              Restore
            </Button>
          )}
          {item.status === "archived" && (
            <Button variant="danger" size="sm" onClick={openDelete}>
              Delete
            </Button>
          )}
        </div>
      </div>
      <PendingOverlay active={deletePreflight.loading} />
      {confirmingDelete && (
        <DeleteConfirmModal
          title="Delete Custom Item"
          message={`This permanently deletes the custom definition ${item.name}. This cannot be undone.`}
          typedLabel="Type DELETE to permanently delete this custom definition"
          details={impactDetails(deletePreflight)}
          ready={Boolean(deletePreflight.result?.safe)}
          deleting={busyAction === "delete"}
          onConfirm={handleDelete}
          onCancel={closeDelete}
        />
      )}
    </div>
  );
}
