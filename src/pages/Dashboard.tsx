// src/pages/Dashboard.tsx
//
// Unified dashboard. Shows both sections on one screen:
//   • DM section  (create / manage campaigns, QR codes)
//   • Player section (campaigns you play in, claim character)

import { RuledHeading } from "../ui/RuledHeading";
import { DividedList, DividedListRow } from "../ui/DividedList";
import { EmptyListMessage } from "../ui/EmptyListMessage";
import { WakeServer } from "../context/WakeServer";
import {
  CLAIM_CHARACTER_JOBS,
  CREATE_CAMPAIGN_JOBS,
  DELETE_CAMPAIGN_JOBS,
  MANAGE_CAMPAIGN_JOBS,
} from "../context/wakeJobs";
import { useState, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import type { User } from "firebase/auth";
import { useCampaignsContext } from "../context/useCampaignsContext";
import { useHeaderExtensionSetters } from "../context/useHeaderExtension";
import { useRouteActive } from "../context/useRouteReady";
import { useStartupStatus } from "../context/useStartupStatus";
import { useToast } from "../components/Toast";
import { RecoveryBackupBanner } from "../components/RecoveryBackupBanner";
import {
  validateCampaignName,
  validateInquisitorName,
  validateRecoveryCode,
} from "../utils/validation";
import { buildRoute } from "../constants/routes";
import { PRODUCT_LIMITS } from "../constants/productLimits";
import { FIRESTORE_QUERY_LIMITS } from "../constants/firestoreLimits";
import {
  archiveCampaign,
  createCampaign,
  deleteCampaign,
  preflightCampaignDeletion,
  restoreCampaign,
  updateCampaignDetails,
} from "../services/campaignService";
import type { CampaignWithId } from "../types/Firestore";
import {
  uiInlineRow,
  uiSectionColumns,
  uiDesktopColumnDivider,
  uiDesktopColumnsPageHeight,
  uiBelowTabsGap,
  uiCampaignRowMeta,
  uiCampaignRowName,
  uiCampaignRowNameText,
  uiCampaignRowTitle,
  uiRowMinHeight,
  uiTouchTarget,
  uiInactiveItem,
  uiStackSection,
  uiStackPage,
  uiSplitRow,
  uiTextNotice,
} from "../ui/styles/editableStyles";
import { AddButton } from "../ui/buttons/AddButton";
import { Button } from "../ui/buttons/Button";
import { EditButton } from "../ui/buttons/EditButton";
import { ArchiveButton } from "../ui/buttons/ArchiveButton";
import { RemoveButton } from "../ui/buttons/RemoveButton";
import { FloatingAction } from "../ui/FloatingAction";
import { uiLayerLocal } from "../ui/styles/layerStyles";
import { uiFloatingActionRoom } from "../ui/styles/floatingStyles";
import { GearIcon } from "../ui/icons/GearIcon";
import { uiFocusRingInset } from "../ui/styles/buttonStyles";
import { IconButton } from "../ui/buttons/IconButton";
import { DisclosureButton } from "../ui/buttons/DisclosureButton";
import { PageShell } from "../ui/PageShell";
import { FormField } from "../components/FormField";
import { useDeletionChatChoice } from "../components/chat/useDeletionChatChoice";
import { DeleteConfirmModal } from "../ui/modals/DeleteConfirmModal";
import { ManageActionRow } from "../ui/modals/ManageActionRow";
import { ManageModal } from "../ui/modals/ManageModal";
import { ErrorState } from "../ui/ErrorState";
import { PendingOverlay } from "../ui/PendingOverlay";
import { ClaimPreview } from "./ClaimCharacter/ClaimPreview";
import { useRecoveryLookup } from "../hooks/useRecoveryLookup";
import { claimCharacter } from "../services/characterService";
import { CustomFormShell } from "../ui/forms/CustomFormShell";
import { CustomFormSection } from "../ui/forms/CustomFormSection";
import { RecoveryCodeInput } from "../ui/forms/RecoveryCodeInput";
import { formatRecoveryCodeInput } from "../utils/recoveryCode";
import { colourTextMuted } from "../ui/styles/colourTokens";
import { DESKTOP_LAYOUT_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { useSwipeableTabs } from "../hooks/useSwipeableTabs";
import { SegmentedTabs, type SegmentedTabOption } from "../ui/SegmentedTabs";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiSwipeableTabPanel,
} from "../ui/styles/segmentedTabStyles";
import { createLocalId } from "../utils/createLocalId";
import { uiCorner } from "../ui/styles/shapeStyles";
import { ConfirmModal } from "../ui/modals/ConfirmModal";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiWidthSmall, uiWidthMedium } from "../ui/styles/widthStyles";
import {} from "../ui/styles/textSizeStyles";
import { uiSpaceAbove } from "../ui/styles/marginStyles";

interface Props {
  user: User;
  effectiveUserId: string;
  firstName: string | null;
}

type CampaignGroup = "yours" | "playing";
const CAMPAIGN_GROUPS = ["yours", "playing"] as const satisfies readonly CampaignGroup[];
const CAMPAIGN_GROUP_TABS = [
  {
    value: "yours",
    label: "Your Campaigns",
    tone: "sky",
  },
  {
    value: "playing",
    label: "Playing In",
    tone: "rose",
  },
] as const satisfies readonly SegmentedTabOption<CampaignGroup>[];
const CAMPAIGN_GROUP_TABS_ID = "dashboard-campaign-groups";
const campaignDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const DELETE_PREFLIGHT_CACHE_MS = 60 * 60 * 1000;

interface DeletePreflightState {
  loading: boolean;
  result?: { jobId: string; totalCount: number };
  error?: string;
}

function campaignCreationErrorMessage(error: unknown): string {
  const details =
    typeof error === "object" && error !== null && "details" in error
      ? (error as { details?: unknown }).details
      : undefined;
  const reason =
    typeof details === "object" && details !== null && "reason" in details
      ? (details as { reason?: unknown }).reason
      : undefined;

  if (reason === "campaign-daily-limit") {
    return `You can create up to ${PRODUCT_LIMITS.campaignCreationsPerWindow} campaigns in 24 hours. Try again later.`;
  }
  if (reason === "campaign-account-limit") {
    return `This account already has ${PRODUCT_LIMITS.campaignsPerAccount} campaigns. Permanently delete one before creating another.`;
  }
  return "Failed to create campaign. Please try again.";
}

function CampaignListLimitNotice() {
  return (
    <p className={uiTextNotice}>
      Showing the first {FIRESTORE_QUERY_LIMITS.activeCampaignsPerRole} campaigns.
    </p>
  );
}

function CampaignRowTitle({
  campaign,
  className = "",
}: {
  campaign: CampaignWithId;
  className?: string;
}) {
  const inquisitorName = campaign.inquisitorName?.trim();
  const { createdAt } = campaign;
  const createdDate =
    createdAt instanceof Date
      ? createdAt
      : createdAt && typeof createdAt === "object" && "toDate" in createdAt
        ? createdAt.toDate()
        : null;
  const createdOn = createdDate && Number.isFinite(createdDate.getTime()) ? createdDate : null;
  return (
    <span className={`${uiCampaignRowTitle} ${className}`.trim()}>
      <span className={uiCampaignRowName}>{campaign.name}</span>
      {(inquisitorName || createdOn) && (
        <span className={uiCampaignRowMeta}>
          {inquisitorName && <span className="block">Inquisitor {inquisitorName}</span>}
          {createdOn && (
            <span className="block">
              Created{" "}
              <time dateTime={createdOn.toISOString()}>{campaignDateFormat.format(createdOn)}</time>
            </span>
          )}
        </span>
      )}
    </span>
  );
}

function PlayerCampaignRow({ campaign }: { campaign: CampaignWithId }) {
  return (
    <DividedListRow
      to={buildRoute.campaignOverview(campaign.id)}
      className={`${uiInlineRow} ${uiRowMinHeight}`}
    >
      <CampaignRowTitle campaign={campaign} />
    </DividedListRow>
  );
}

// ─── DM campaign list (create / edit / archive / delete) ─────────────────────

function DmCampaignList({
  campaigns,
  error,
  accountId,
  floatingSpot,
}: {
  campaigns: CampaignWithId[];
  error: Error | null;
  accountId: string;
  floatingSpot: HTMLElement | null;
}) {
  const isWide = useMediaQuery(DESKTOP_LAYOUT_QUERY);
  const { archivedCampaigns, archivedError } = useCampaignsContext();
  const { ask: askAboutChats, modals: deletionChatModals } = useDeletionChatChoice({
    accountId,
    about: "campaign",
  });
  const [newCampaignName, setNewCampaignName] = useState("");
  const [newInquisitorName, setNewInquisitorName] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const createFormScrollPositionRef = useRef(0);
  const createOperationIdRef = useRef<string | null>(null);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editInquisitorName, setEditInquisitorName] = useState("");
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePreflights, setDeletePreflights] = useState<Record<string, DeletePreflightState>>(
    {}
  );
  const deletePreflightCacheRef = useRef(
    new Map<string, { result: NonNullable<DeletePreflightState["result"]>; cachedAt: number }>()
  );
  const pendingDeletePreflightsRef = useRef(new Set<string>());
  const [archiving, setArchiving] = useState(false);
  const [pendingCampaignAction, setPendingCampaignAction] = useState<{
    campaignId: string;
    campaignName: string;
    kind: "archive" | "delete";
  } | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const restoring = restoringId !== null;
  const [showArchived, setShowArchived] = useState(false);
  const [openActionsId, setOpenActionsId] = useState<string | null>(null);
  const toast = useToast();

  const handleCreate = useCallback(async () => {
    if (creatingRef.current) return;
    const name = newCampaignName.trim();
    const validation = validateCampaignName(name);
    if (!validation.isValid) {
      toast.warning(validation.error ?? "Invalid campaign name");
      return;
    }
    const inquisitorName = newInquisitorName.trim();
    if (inquisitorName) {
      const inquisitorValidation = validateInquisitorName(inquisitorName);
      if (!inquisitorValidation.isValid) {
        toast.warning(inquisitorValidation.error ?? "Invalid Inquisitor name");
        return;
      }
    }
    creatingRef.current = true;
    setCreating(true);
    try {
      const operationId = createOperationIdRef.current ?? createLocalId("create-campaign");
      createOperationIdRef.current = operationId;
      await createCampaign(name, inquisitorName || undefined, operationId);
      createOperationIdRef.current = null;
      setNewCampaignName("");
      setNewInquisitorName("");
      setShowCreateForm(false);
      toast.success("Campaign created successfully");
    } catch (error) {
      console.error("Failed to create campaign:", error);
      toast.error(campaignCreationErrorMessage(error));
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }, [newCampaignName, newInquisitorName, toast]);

  const closeCreateForm = useCallback(() => {
    if (creatingRef.current) return;
    setShowCreateForm(false);
    createOperationIdRef.current = null;
    setNewCampaignName("");
    setNewInquisitorName("");
  }, []);

  const campaignNameValid = validateCampaignName(newCampaignName.trim()).isValid;
  const inquisitorNameValid =
    !newInquisitorName.trim() || validateInquisitorName(newInquisitorName.trim()).isValid;

  const handleEditSave = useCallback(async () => {
    if (!editingId || editingRef.current) return;
    const name = editName.trim();
    const validation = validateCampaignName(name);
    if (!validation.isValid) {
      toast.warning(validation.error ?? "Invalid campaign name");
      return;
    }
    const inquisitorName = editInquisitorName.trim();
    if (inquisitorName) {
      const inquisitorValidation = validateInquisitorName(inquisitorName);
      if (!inquisitorValidation.isValid) {
        toast.warning(inquisitorValidation.error ?? "Invalid Inquisitor name");
        return;
      }
    }
    editingRef.current = true;
    setEditing(true);
    try {
      await updateCampaignDetails(editingId, name, inquisitorName);
      setEditingId(null);
      setOpenActionsId(null);
      setEditName("");
      setEditInquisitorName("");
    } catch (err) {
      console.error("Failed to update campaign:", err);
      toast.error("Failed to update campaign");
    } finally {
      editingRef.current = false;
      setEditing(false);
    }
  }, [editingId, editName, editInquisitorName, toast]);

  const closeEditForm = () => {
    if (editing) return;
    setEditingId(null);
    setEditName("");
    setEditInquisitorName("");
  };

  const handleArchive = useCallback(
    async (campaignId: string) => {
      setArchiving(true);
      try {
        await archiveCampaign(campaignId);
        toast.success("Campaign archived.");
        return true;
      } catch (err) {
        console.error("Failed to archive campaign:", err);
        toast.error("Failed to archive campaign. Please try again.");
        return false;
      } finally {
        setArchiving(false);
      }
    },
    [toast]
  );

  const handleRestore = useCallback(
    async (campaignId: string) => {
      setRestoringId(campaignId);
      try {
        await restoreCampaign(campaignId);
        toast.success("Campaign restored.");
      } catch (err) {
        console.error("Failed to restore campaign:", err);
        toast.error("Failed to restore campaign. Please try again.");
      } finally {
        setRestoringId(null);
      }
    },
    [toast]
  );

  const handleDeleteConfirm = useCallback(
    async (campaignId: string) => {
      const jobId = deletePreflights[campaignId]?.result?.jobId;
      if (!jobId) return;
      setDeleting(true);
      try {
        await deleteCampaign(jobId);
        toast.success("Campaign deleted.");
        return true;
      } catch (err) {
        console.error("Failed to delete campaign:", err);
        toast.error(
          err instanceof Error ? err.message : "Failed to delete campaign. Please try again."
        );
        return false;
      } finally {
        setDeleting(false);
      }
    },
    [deletePreflights, toast]
  );

  const loadDeletePreflight = useCallback(async (campaignId: string) => {
    const cached = deletePreflightCacheRef.current.get(campaignId);
    if (cached && Date.now() - cached.cachedAt < DELETE_PREFLIGHT_CACHE_MS) {
      setDeletePreflights((current) => ({
        ...current,
        [campaignId]: { loading: false, result: cached.result },
      }));
      return;
    }
    if (pendingDeletePreflightsRef.current.has(campaignId)) return;
    pendingDeletePreflightsRef.current.add(campaignId);
    setDeletePreflights((current) => ({
      ...current,
      [campaignId]: { loading: true },
    }));
    try {
      const result = await preflightCampaignDeletion(campaignId);
      deletePreflightCacheRef.current.set(campaignId, { result, cachedAt: Date.now() });
      setDeletePreflights((current) => ({
        ...current,
        [campaignId]: { loading: false, result },
      }));
    } catch (error) {
      setDeletePreflights((current) => ({
        ...current,
        [campaignId]: {
          loading: false,
          error: error instanceof Error ? error.message : "Unable to check this deletion.",
        },
      }));
    } finally {
      pendingDeletePreflightsRef.current.delete(campaignId);
    }
  }, []);

  const actionsCampaign = campaigns.find((campaign) => campaign.id === openActionsId);
  const editNameValid = validateCampaignName(editName.trim()).isValid;
  const editInquisitorNameValid =
    !editInquisitorName.trim() || validateInquisitorName(editInquisitorName.trim()).isValid;

  return (
    <section className={uiStackSection}>
      {/* Active campaigns */}
      <RuledHeading
        action={
          isWide && (
            <AddButton label="Create Campaign" primary onClick={() => setShowCreateForm(true)} />
          )
        }
      >
        Your Campaigns
      </RuledHeading>

      {error ? (
        <ErrorState>Unable to load campaigns. Please refresh the page.</ErrorState>
      ) : campaigns.length === 0 ? (
        <EmptyListMessage>You have not created any campaigns yet.</EmptyListMessage>
      ) : (
        <DividedList>
          {campaigns.map((campaign) => (
            <DividedListRow
              key={campaign.id}
              className={`${uiSplitRow} ${uiRowMinHeight}`}
              overlayLink
            >
              <Link
                to={buildRoute.campaignOverview(campaign.id)}
                aria-label={campaign.name}
                className={`absolute inset-0 ${uiCorner} ${uiFocusRingInset}`}
              />
              <CampaignRowTitle campaign={campaign} className="pointer-events-none" />

              <div className={`relative ${uiLayerLocal} shrink-0`}>
                <IconButton
                  label={`Manage ${campaign.name}`}
                  borderless
                  className={uiTouchTarget}
                  aria-haspopup="dialog"
                  aria-expanded={openActionsId === campaign.id}
                  onClick={() => setOpenActionsId(campaign.id)}
                  icon={<GearIcon className={uiIconSize.px18} />}
                />
              </div>
            </DividedListRow>
          ))}
        </DividedList>
      )}

      {!error && campaigns.length === FIRESTORE_QUERY_LIMITS.activeCampaignsPerRole && (
        <CampaignListLimitNotice />
      )}

      {!isWide && (
        <FloatingAction
          spot={floatingSpot}
          label="Create Campaign"
          onClick={() => setShowCreateForm(true)}
        />
      )}

      {showCreateForm && <WakeServer jobs={CREATE_CAMPAIGN_JOBS} />}
      {showCreateForm && (
        <CustomFormShell
          title="Create Campaign"
          scrollPositionRef={createFormScrollPositionRef}
          canSubmit={campaignNameValid && inquisitorNameValid}
          submitLabel="Create Campaign"
          savingLabel="Creating"
          saving={creating}
          onSubmit={handleCreate}
          onClose={closeCreateForm}
          onCancel={closeCreateForm}
          maxWidth={uiWidthMedium}
        >
          <CustomFormSection title="Campaign Details">
            <FormField
              label="Campaign Name"
              value={newCampaignName}
              onChange={(value) => {
                createOperationIdRef.current = null;
                setNewCampaignName(value);
              }}
              placeholder="Campaign name…"
              maxLength={PRODUCT_LIMITS.campaignNameCharacters}
              required
              autoFocus
            />

            <FormField
              label="Inquisitor Name"
              value={newInquisitorName}
              onChange={(value) => {
                createOperationIdRef.current = null;
                setNewInquisitorName(value);
              }}
              placeholder="Inquisitor name…"
              maxLength={PRODUCT_LIMITS.inquisitorNameCharacters}
            />
          </CustomFormSection>
        </CustomFormShell>
      )}

      {/* Archived */}
      {archivedError ? (
        <ErrorState>Unable to load archived campaigns.</ErrorState>
      ) : archivedCampaigns.length > 0 ? (
        <div>
          <DisclosureButton expanded={showArchived} onClick={() => setShowArchived((v) => !v)}>
            Archived ({archivedCampaigns.length})
          </DisclosureButton>

          {showArchived && (
            <DividedList followsHeading={false} className={uiSpaceAbove}>
              {archivedCampaigns.map((campaign) => (
                <DividedListRow key={campaign.id}>
                  <div className={`${uiSplitRow} ${uiInactiveItem}`}>
                    <span className={`flex-1 ${uiCampaignRowNameText} ${colourTextMuted}`}>
                      {campaign.name}
                    </span>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleRestore(campaign.id)}
                      disabled={restoring && restoringId !== campaign.id}
                      loading={restoringId === campaign.id}
                      loadingLabel="Restoring"
                    >
                      Restore
                    </Button>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={async () => {
                        await loadDeletePreflight(campaign.id);
                        setPendingCampaignAction({
                          campaignId: campaign.id,
                          campaignName: campaign.name,
                          kind: "delete",
                        });
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                  <PendingOverlay active={Boolean(deletePreflights[campaign.id]?.loading)} />
                </DividedListRow>
              ))}
              {archivedCampaigns.length === FIRESTORE_QUERY_LIMITS.archivedCampaigns && (
                <CampaignListLimitNotice />
              )}
            </DividedList>
          )}
        </div>
      ) : null}

      {actionsCampaign && <WakeServer jobs={MANAGE_CAMPAIGN_JOBS} />}
      {actionsCampaign && (
        <ManageModal
          title="Manage Campaign"
          ariaLabel={`Manage ${actionsCampaign.name}`}
          onClose={() => !pendingCampaignAction && !editingId && setOpenActionsId(null)}
          suspended={Boolean(pendingCampaignAction || editingId === actionsCampaign.id)}
          pending={Boolean(deletePreflights[actionsCampaign.id]?.loading)}
        >
          <ManageActionRow
            label="Edit Campaign Details"
            info="Change this campaign's name and Inquisitor name."
          >
            <EditButton
              label="Edit Campaign"
              onClick={() => {
                setEditingId(actionsCampaign.id);
                setEditName(actionsCampaign.name);
                setEditInquisitorName(actionsCampaign.inquisitorName ?? "");
              }}
            />
          </ManageActionRow>
          <ManageActionRow
            label="Archive Campaign"
            info="Remove this campaign from the active list. You can restore it later."
          >
            <ArchiveButton
              label="Archive Campaign"
              onClick={() =>
                setPendingCampaignAction({
                  campaignId: actionsCampaign.id,
                  campaignName: actionsCampaign.name,
                  kind: "archive",
                })
              }
            />
          </ManageActionRow>
          <ManageActionRow
            label="Delete Campaign"
            info="Permanently delete this campaign and its data. This cannot be undone."
          >
            <RemoveButton
              label="Delete Campaign"
              onClick={async () => {
                await loadDeletePreflight(actionsCampaign.id);
                setPendingCampaignAction({
                  campaignId: actionsCampaign.id,
                  campaignName: actionsCampaign.name,
                  kind: "delete",
                });
              }}
            />
          </ManageActionRow>
        </ManageModal>
      )}

      {editingId && (
        <CustomFormShell
          title="Edit Campaign"
          canSubmit={editNameValid && editInquisitorNameValid}
          submitLabel="Save"
          saving={editing}
          onSubmit={handleEditSave}
          onClose={closeEditForm}
          maxWidth={uiWidthSmall}
        >
          <FormField
            label="Campaign Name"
            value={editName}
            onChange={setEditName}
            editable={!editing}
            maxLength={PRODUCT_LIMITS.campaignNameCharacters}
            required
            autoFocus
          />
          <FormField
            label="Inquisitor Name"
            value={editInquisitorName}
            onChange={setEditInquisitorName}
            editable={!editing}
            maxLength={PRODUCT_LIMITS.inquisitorNameCharacters}
            placeholder="Inquisitor Name"
          />
        </CustomFormShell>
      )}

      {pendingCampaignAction?.kind === "archive" && (
        <ConfirmModal
          title="Archive Campaign"
          message={`This archives this campaign: ${pendingCampaignAction.campaignName}. You can restore it later.`}
          confirmLabel="Archive"
          busy={archiving}
          loadingLabel="Archiving"
          onConfirm={async () => {
            const succeeded = await handleArchive(pendingCampaignAction.campaignId);
            if (succeeded) {
              setPendingCampaignAction(null);
              setOpenActionsId(null);
            }
          }}
          onCancel={() => setPendingCampaignAction(null)}
        />
      )}

      {pendingCampaignAction?.kind === "delete" && <WakeServer jobs={DELETE_CAMPAIGN_JOBS} />}
      {pendingCampaignAction?.kind === "delete" && (
        <DeleteConfirmModal
          title="Delete Campaign"
          message={`This permanently deletes this campaign: ${pendingCampaignAction.campaignName}. This cannot be undone.`}
          typedLabel="Type DELETE to permanently delete this campaign"
          error={deletePreflights[pendingCampaignAction.campaignId]?.error}
          ready={
            !deletePreflights[pendingCampaignAction.campaignId]?.loading &&
            Boolean(deletePreflights[pendingCampaignAction.campaignId]?.result)
          }
          deleting={deleting}
          onCancel={() => setPendingCampaignAction(null)}
          onConfirm={async () => {
            const deletedCampaignId = pendingCampaignAction.campaignId;
            const succeeded = await handleDeleteConfirm(deletedCampaignId);
            if (succeeded) {
              setPendingCampaignAction(null);
              setOpenActionsId(null);
              await askAboutChats({ campaignId: deletedCampaignId });
            }
          }}
        />
      )}

      {deletionChatModals}
    </section>
  );
}

// ─── Claim a character (inline) ───────────────────────────────────────────────

function ClaimCharacterSection({ floatingSpot }: { floatingSpot: HTMLElement | null }) {
  const isWide = useMediaQuery(DESKTOP_LAYOUT_QUERY);
  const [code, setCode] = useState("");
  const [open, setOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const formScrollPositionRef = useRef(0);

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const showErrorToast = toast.error;
  const showWarningToast = toast.warning;
  const handledUrlCodeRef = useRef<string | null>(null);

  const { loading, error, data, lookup, reset: resetLookup } = useRecoveryLookup();

  useEffect(() => {
    if (open && error) {
      showErrorToast(error);
    }
  }, [error, open, showErrorToast]);

  useEffect(() => {
    const codeParam = searchParams.get("code");
    if (!codeParam) {
      handledUrlCodeRef.current = null;
      return;
    }
    if (handledUrlCodeRef.current === codeParam) return;
    handledUrlCodeRef.current = codeParam;
    const normalizedCode = formatRecoveryCodeInput(codeParam);
    setCode(normalizedCode);
    setOpen(true);
    if (validateRecoveryCode(normalizedCode).isValid) {
      lookup(normalizedCode);
    } else {
      showWarningToast("This recovery-code link is invalid.");
    }
  }, [lookup, searchParams, showWarningToast]);

  const handleLookup = useCallback(() => {
    lookup(formatRecoveryCodeInput(code));
  }, [lookup, code]);

  const closeForm = useCallback(() => {
    if (claiming) return;
    resetLookup();
    setOpen(false);
    setCode("");
    const nextSearchParams = new URLSearchParams(searchParams);
    if (nextSearchParams.has("code")) {
      nextSearchParams.delete("code");
      setSearchParams(nextSearchParams, { replace: true });
    }
    handledUrlCodeRef.current = null;
  }, [claiming, resetLookup, searchParams, setSearchParams]);

  const normalizedCode = formatRecoveryCodeInput(code);
  const codeValid = validateRecoveryCode(normalizedCode).isValid;

  const handleClaim = useCallback(async () => {
    if (!data || claiming) return;
    if (data.ownership !== "unclaimed") {
      toast.warning("This character cannot be claimed.");
      return;
    }
    try {
      setClaiming(true);
      const result = await claimCharacter(normalizedCode);
      navigate(buildRoute.characterSheet(result.campaignId, result.characterId));
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to claim character. It may have been claimed already.";
      toast.error(message);
    } finally {
      setClaiming(false);
    }
  }, [data, claiming, navigate, toast, normalizedCode]);

  return (
    <>
      {isWide ? (
        <AddButton label="Claim a Character" primary onClick={() => setOpen(true)} />
      ) : (
        <FloatingAction
          spot={floatingSpot}
          label="Claim a Character"
          onClick={() => setOpen(true)}
        />
      )}

      {open && <WakeServer jobs={CLAIM_CHARACTER_JOBS} />}
      {open && (
        <CustomFormShell
          title="Claim a Character"
          scrollPositionRef={formScrollPositionRef}
          canSubmit={codeValid && !loading}
          submitLabel="Find Character"
          savingLabel="Checking"
          saving={loading}
          onSubmit={handleLookup}
          onClose={closeForm}
          onCancel={closeForm}
          maxWidth={uiWidthMedium}
        >
          <CustomFormSection title="Character Code">
            <RecoveryCodeInput
              value={code}
              onValueChange={setCode}
              disabled={loading || claiming}
              required
            />
          </CustomFormSection>

          {data && (
            <ClaimPreview
              characterName={data.characterName}
              campaignName={data.campaignName}
              ownership={data.ownership}
              onClaim={handleClaim}
            />
          )}
        </CustomFormShell>
      )}
    </>
  );
}

function PlayerCampaignSection({
  campaigns,
  error,
  floatingSpot,
}: {
  campaigns: CampaignWithId[];
  error: Error | null;
  floatingSpot: HTMLElement | null;
}) {
  return (
    <section className={uiStackSection}>
      <RuledHeading action={<ClaimCharacterSection floatingSpot={floatingSpot} />}>
        Campaigns You Play In
      </RuledHeading>

      {error ? <ErrorState>Unable to load campaigns. Please refresh the page.</ErrorState> : null}

      {!error && campaigns.length === 0 && (
        <EmptyListMessage>You are not part of any campaigns yet.</EmptyListMessage>
      )}

      {!error && campaigns.length > 0 && (
        <DividedList>
          {campaigns.map((campaign) => (
            <PlayerCampaignRow key={campaign.id} campaign={campaign} />
          ))}
        </DividedList>
      )}
      {!error && campaigns.length === FIRESTORE_QUERY_LIMITS.activeCampaignsPerRole && (
        <CampaignListLimitNotice />
      )}
    </section>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function Dashboard({ user, effectiveUserId, firstName }: Props) {
  const { dmCampaigns, playerCampaigns, dmError, playerError } = useCampaignsContext();
  const { needsRecoveryBackup } = useStartupStatus();
  const routeActive = useRouteActive();
  const { setHeaderTitle, clearHeaderTitle } = useHeaderExtensionSetters();

  useLayoutEffect(() => {
    if (!routeActive) return;
    setHeaderTitle(firstName ? `${firstName}'s Dashboard` : "Dashboard");
    return () => clearHeaderTitle();
  }, [routeActive, firstName, setHeaderTitle, clearHeaderTitle]);

  const isDesktopLayout = useMediaQuery(DESKTOP_LAYOUT_QUERY);
  const [activeCampaignGroup, setActiveCampaignGroup] = useState<CampaignGroup>("yours");
  // The phone's floating buttons are drawn here, outside the sliding list, so a swipe cannot move them.
  const [floatingSpot, setFloatingSpot] = useState<HTMLDivElement | null>(null);
  const {
    containerRef,
    transitionClass,
    switchTo: switchCampaignGroup,
  } = useSwipeableTabs(CAMPAIGN_GROUPS, activeCampaignGroup, setActiveCampaignGroup);

  const yourCampaignsSection = (
    <div className={`min-w-0 ${uiStackPage}`}>
      <DmCampaignList
        campaigns={dmCampaigns}
        error={dmError}
        accountId={effectiveUserId}
        floatingSpot={floatingSpot}
      />
    </div>
  );
  const playingCampaignsSection = (
    <PlayerCampaignSection
      campaigns={playerCampaigns}
      error={playerError}
      floatingSpot={floatingSpot}
    />
  );

  return (
    <PageShell>
      <RecoveryBackupBanner
        ownUid={user.uid}
        effectiveUserId={effectiveUserId}
        needsBackup={needsRecoveryBackup}
      />

      {isDesktopLayout ? (
        <div className={`${uiSectionColumns} ${uiDesktopColumnsPageHeight} grid grid-cols-2`}>
          <div className="min-w-0">{yourCampaignsSection}</div>
          <div className={`min-w-0 ${uiDesktopColumnDivider}`}>{playingCampaignsSection}</div>
        </div>
      ) : (
        <div ref={containerRef}>
          <SegmentedTabs
            id={CAMPAIGN_GROUP_TABS_ID}
            ariaLabel="Campaign groups"
            options={CAMPAIGN_GROUP_TABS}
            value={activeCampaignGroup}
            onChange={switchCampaignGroup}
          />

          <div
            key={activeCampaignGroup}
            id={segmentedTabPanelId(CAMPAIGN_GROUP_TABS_ID, activeCampaignGroup)}
            aria-labelledby={segmentedTabId(CAMPAIGN_GROUP_TABS_ID, activeCampaignGroup)}
            className={`${uiBelowTabsGap} ${uiSwipeableTabPanel} ${uiFloatingActionRoom} ${transitionClass}`}
            role="tabpanel"
          >
            {activeCampaignGroup === "yours" ? yourCampaignsSection : playingCampaignsSection}
          </div>
          <div ref={setFloatingSpot} />
        </div>
      )}
    </PageShell>
  );
}
