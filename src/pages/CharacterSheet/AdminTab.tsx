// src/pages/CharacterSheet/AdminTab.tsx

import { useState } from "react";
import type { Character } from "../../types/Character";
import { useClaimLogs } from "../../hooks/useClaimLogs";
import { formatDateTime } from "../../utils/formatDateTime";
import { Button } from "../../ui/buttons/Button";
import { Chip } from "../../ui/chips/Chip";
import { DividedList, DividedListRow } from "../../ui/DividedList";
import { ErrorState } from "../../ui/ErrorState";
import { PendingOverlay } from "../../ui/PendingOverlay";
import { SectionHeader } from "../../ui/SectionHeader";
import {
  uiTextMeta,
  uiTextBody,
  uiStackPage,
  uiStackField,
  uiScrollingList,
  uiSplitRow,
  uiButtonRow,
} from "../../ui/styles/editableStyles";
import { PlayerPicker } from "./PlayerPicker";
import { colourMetadataLabelText, colourTextPrimary } from "../../ui/styles/colourTokens";
import { DisclosureButton } from "../../ui/buttons/DisclosureButton";
import { useWakeServer } from "../../context/useServerWake";
import { DM_ADMIN_JOBS } from "../../context/wakeJobs";
import { uiTextSizeBody, uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { EmptyListMessage } from "../../ui/EmptyListMessage";
import { uiSpaceAbove, uiSpaceBelow } from "../../ui/styles/marginStyles";

interface AdminTabProps {
  campaignId: string;
  character: Character;
  /** Current owner's first name, derived from their account profile. */
  ownerName: string | null;
  onDMForceRelease: () => void;
  onDMForceAssign: (targetUid: string) => void;
  onDMToggleEdit: () => void;
  isDmForceReleasing?: boolean;
  isDmForceAssigning?: boolean;
  isDmTogglingEdit?: boolean;
  memberIds: string[];
}

export function AdminTab({
  campaignId,
  character,
  ownerName,
  onDMForceRelease,
  onDMForceAssign,
  onDMToggleEdit,
  isDmForceReleasing = false,
  isDmForceAssigning = false,
  isDmTogglingEdit = false,
  memberIds,
}: AdminTabProps) {
  useWakeServer(DM_ADMIN_JOBS);
  const [showPlayerPicker, setShowPlayerPicker] = useState(false);
  const [claimHistoryRequested, setClaimHistoryRequested] = useState(false);
  const {
    logs: claimLog,
    loading: claimLogLoading,
    error: claimLogError,
  } = useClaimLogs(campaignId, character.id, claimHistoryRequested);
  const showClaimHistory = claimHistoryRequested && !claimLogLoading;

  const latest = claimLog.length > 0 ? claimLog[0] : null;
  const eligibleMemberIds = memberIds.filter((uid) => uid !== character.userId);
  const canAssign = character.userId === null && eligibleMemberIds.length > 0;
  // Show the current owner's real name when the character is claimed; fall back
  // to the actor UID for unclaimed characters or events with no resolvable name.
  const latestActorLabel = (character.userId && ownerName) || latest?.actorUid;

  return (
    <div className={uiStackPage}>
      {/* CONTEXT NOTE */}
      <p className={uiTextMeta}>DM-only controls. Changes here immediately affect player access.</p>

      {/* LATEST EVENT: available only after the DM deliberately opens History. */}
      {showClaimHistory && latest && (
        <p className={uiTextMeta}>
          Last ownership event:{" "}
          <span className={`${uiTextBody}`}>
            {latest.action} by {latestActorLabel}
          </span>
        </p>
      )}

      {/* OWNERSHIP */}
      <section>
        <div className={`${uiSplitRow} ${uiSpaceBelow}`}>
          <SectionHeader as="h3">Ownership</SectionHeader>
          <Chip colour="slate">DM authority</Chip>
        </div>

        <div className={`${uiStackField} ${uiTextSizeBody}`}>
          <div>
            Current owner:{" "}
            <span className={colourTextPrimary}>
              {character.userId ? (ownerName ?? "Unknown player") : "None (unclaimed)"}
            </span>
          </div>

          {character.userId && (
            <div>
              Owner UID:{" "}
              <span className={`${colourTextPrimary} break-all`}>{character.userId}</span>
            </div>
          )}

          <div>
            Player editable:{" "}
            <span className={`${colourTextPrimary}`}>
              {character.isEditableByPlayer ? "true" : "false"}
            </span>
          </div>
        </div>

        {/* ACTIONS */}
        <div className={`${uiButtonRow} ${uiSpaceAbove}`}>
          <Button
            variant="danger"
            onClick={onDMForceRelease}
            loading={isDmForceReleasing}
            loadingLabel="Releasing"
          >
            Force Release Ownership
          </Button>

          <Button
            variant="warning"
            onClick={onDMToggleEdit}
            loading={isDmTogglingEdit}
            loadingLabel="Updating"
          >
            Toggle Player Edit Permission
          </Button>

          <Button
            variant="warning"
            onClick={() => setShowPlayerPicker(true)}
            disabled={!canAssign}
            loading={isDmForceAssigning}
            loadingLabel="Assigning"
          >
            Force Assign To…
          </Button>
        </div>
      </section>

      {showPlayerPicker && canAssign && (
        <PlayerPicker
          memberIds={eligibleMemberIds}
          onSelect={(uid) => {
            onDMForceAssign(uid);
            setShowPlayerPicker(false);
          }}
          onClose={() => setShowPlayerPicker(false)}
        />
      )}

      {/* CLAIM HISTORY */}
      <section className="relative">
        <div className={`${uiSplitRow} ${uiSpaceBelow}`}>
          <SectionHeader as="h3">Claim History</SectionHeader>
          <Chip colour="slate">Immutable</Chip>
        </div>

        <DisclosureButton
          expanded={showClaimHistory}
          onClick={() => setClaimHistoryRequested((requested) => !requested)}
        >
          {showClaimHistory ? "Close History" : "Open History"}
        </DisclosureButton>

        {showClaimHistory && (
          <div className={uiSpaceAbove}>
            {claimLogError ? (
              <ErrorState>Unable to load claim history.</ErrorState>
            ) : claimLog.length === 0 ? (
              <EmptyListMessage flush>No claim events recorded yet.</EmptyListMessage>
            ) : (
              <DividedList as="ul" followsHeading={false} className={uiScrollingList}>
                {claimLog.map((entry, index) => (
                  <DividedListRow as="li" key={entry.id ?? index} className={uiTextSizeSmall}>
                    <div className={`${colourTextPrimary}`}>
                      {entry.action} @
                      {entry.timestamp && "toDate" in entry.timestamp
                        ? ` ${formatDateTime(entry.timestamp.toDate())}`
                        : " Unknown time"}
                    </div>

                    <div className={colourMetadataLabelText}>
                      Actor: <span className={`break-all`}>{entry.actorUid}</span>
                    </div>
                  </DividedListRow>
                ))}
              </DividedList>
            )}
          </div>
        )}

        <PendingOverlay active={claimHistoryRequested && claimLogLoading} />
      </section>
    </div>
  );
}
