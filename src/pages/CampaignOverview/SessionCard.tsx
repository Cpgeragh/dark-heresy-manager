// src/pages/CampaignOverview/SessionCard.tsx

import { WakeServer } from "../../context/WakeServer";
import { DELETE_SESSION_JOBS } from "../../context/wakeJobs";
import { useState, useCallback, useRef } from "react";
import { recordComponentRender } from "../../performance/performanceMetrics";
import type { SessionListDocument } from "../../types/Firestore";
import {
  getSessionXpAffectedDocumentCount,
  type CloseSessionData,
  type SessionUpdateData,
} from "../../services/sessionService";
import { useToast } from "../../components/Toast";
import { Button } from "../../ui/buttons/Button";
import { CardOverlayButton } from "../../ui/buttons/CardOverlayButton";
import { RemoveButton } from "../../ui/buttons/RemoveButton";
import { Chip } from "../../ui/chips/Chip";
import { CheckboxRow } from "../../ui/forms/CheckboxRow";
import { CheckIcon } from "../../ui/icons/CheckIcon";
import { uiLayerLocal } from "../../ui/styles/layerStyles";
import { DeleteConfirmModal } from "../../ui/modals/DeleteConfirmModal";
import { uiCardTapHeader } from "../../ui/styles/buttonStyles";
import {
  uiDividerSection,
  uiInlineRow,
  uiSection,
  uiSplitRow,
  uiSplitRowTop,
  uiStackList,
  uiTextBody,
  uiTextLabel,
  uiTextMeta,
  uiTextNotice,
  uiTextErrorLine,
  uiTileSideActions,
} from "../../ui/styles/editableStyles";
import { toSessionDate } from "../../utils/sessionDate";
import { isSessionOpen } from "../../utils/sessionStatus";
import { CloseSessionConfirmModal } from "./CloseSessionConfirmModal";
import { SessionForm } from "./SessionForm";
import { uiIconSize } from "../../ui/styles/iconStyles";
import { uiTextSizeBody, uiTextSizeLarge, uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiWeightStrong } from "../../ui/styles/typographyStyles";
import { uiGapPair } from "../../ui/styles/gapStyles";

interface Character {
  id: string;
  characterName: string;
}

type SessionWithId = SessionListDocument & { id: string };

interface Props {
  session: SessionWithId;
  characters: Character[];
  isDM: boolean;
  onDelete?: (reverseXp: boolean) => Promise<void>;
  onSave?: (data: SessionUpdateData) => Promise<void>;
  onApplyXp?: () => Promise<void>;
  onCloseSession?: (data: CloseSessionData) => Promise<void>;
}

export function SessionCard({
  session,
  characters,
  isDM,
  onDelete,
  onSave,
  onApplyXp,
  onCloseSession,
}: Props) {
  recordComponentRender("SessionCard");
  const toast = useToast();
  const [view, setView] = useState<"none" | "notes" | "close" | "edit">("none");
  const [pendingClose, setPendingClose] = useState<CloseSessionData | null>(null);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [reverseXp, setReverseXp] = useState(false);
  const [applyingXp, setApplyingXp] = useState(false);
  const applyingXpRef = useRef(false);

  const isOpen = isSessionOpen(session);
  const tappable = isDM && isOpen && Boolean(onSave);
  const nameById = Object.fromEntries(characters.map((c) => [c.id, c.characterName]));
  const attendeeNames = session.attendees
    .map((id) => nameById[id] ?? id)
    .sort((a, b) => a.localeCompare(b));
  const hasSavedSummary = Boolean(session.summary.trim());
  const dateStr = toSessionDate(session.date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const xpAffectedDocuments = getSessionXpAffectedDocumentCount(session.attendees.length);

  const closeDelete = useCallback(() => {
    if (deletingRef.current) return;
    setConfirmingDelete(false);
    setReverseXp(false);
  }, []);

  const handleDelete = useCallback(async () => {
    if (!onDelete || deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    try {
      await onDelete(reverseXp);
      setConfirmingDelete(false);
      setReverseXp(false);
    } catch (err) {
      console.error("Failed to delete session:", err);
      toast.error("Failed to delete session. Please try again.");
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }, [onDelete, reverseXp, toast]);

  const handleApplyXp = useCallback(async () => {
    if (!onApplyXp || applyingXpRef.current) return;
    applyingXpRef.current = true;
    setApplyingXp(true);
    try {
      await onApplyXp();
      toast.success(
        `+${session.xpAwarded} XP applied to ${session.attendees.length} character(s).`
      );
    } catch (err) {
      console.error("Failed to apply XP:", err);
      toast.error("Failed to apply XP. Please try again.");
    } finally {
      applyingXpRef.current = false;
      setApplyingXp(false);
    }
  }, [onApplyXp, session.xpAwarded, session.attendees.length, toast]);

  const handleConfirmClose = useCallback(async () => {
    if (!pendingClose || !onCloseSession || closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    try {
      await onCloseSession(pendingClose);
      toast.success("Session closed");
      setPendingClose(null);
      setView("none");
    } catch (err) {
      console.error("Failed to close session:", err);
      toast.error(err instanceof Error && err.message ? err.message : "Failed to close session");
      setPendingClose(null);
    } finally {
      closingRef.current = false;
      setClosing(false);
    }
  }, [pendingClose, onCloseSession, toast]);

  return (
    <div className={`${uiSection} ${uiStackList}${tappable ? ` ${uiCardTapHeader} relative` : ""}`}>
      {tappable && (
        <CardOverlayButton label={`Open session of ${dateStr}`} onClick={() => setView("notes")} />
      )}
      <div
        className={`${uiSplitRowTop}${tappable ? ` pointer-events-none relative ${uiLayerLocal}` : ""}`}
      >
        <div className={`min-w-0 flex-1 ${uiStackList}`}>
          <div className={uiSplitRow}>
            <span className={`${uiWeightStrong} ${uiTextSizeLarge}`}>{dateStr}</span>
            <div
              className={`${uiInlineRow}${tappable ? ` pointer-events-auto relative ${uiLayerLocal}` : ""}`}
            >
              {isOpen && <Chip colour="sky">In progress</Chip>}
              {!isOpen && session.xpAwarded > 0 && (
                <Chip colour="amber">+{session.xpAwarded} XP</Chip>
              )}
              {isDM &&
                !isOpen &&
                session.xpAwarded > 0 &&
                session.attendees.length > 0 &&
                session.xpApplied !== undefined &&
                (session.xpApplied === true ? (
                  <Chip colour="green">
                    <span>XP Applied</span>
                    <CheckIcon className={uiIconSize.inline} />
                  </Chip>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleApplyXp}
                    loading={applyingXp}
                    loadingLabel="Applying"
                  >
                    Apply XP
                  </Button>
                ))}
              {isDM && !isOpen && onSave && (
                <Button variant="secondary" size="sm" onClick={() => setView("edit")}>
                  Edit
                </Button>
              )}
              {tappable && onCloseSession && (
                <Button size="sm" disabled={!hasSavedSummary} onClick={() => setView("close")}>
                  Close Session
                </Button>
              )}
            </div>
          </div>

          {attendeeNames.length > 0 && (
            <div className={`flex items-center ${uiGapPair}`}>
              <span className={uiTextLabel}>Attendees</span>
              <span className={`${uiTextSizeSmall} ${uiTextBody}`}>{attendeeNames.join(", ")}</span>
            </div>
          )}
          {tappable && onCloseSession && !hasSavedSummary && (
            <p className={uiTextNotice}>Save the session notes before closing.</p>
          )}

          {session.summary && (
            <p className={`${uiTextSizeBody} ${uiTextBody}`}>{session.summary}</p>
          )}

          {isDM && session.dmNotes && (
            <p className={`${uiTextMeta} ${uiDividerSection}`}>DM: {session.dmNotes}</p>
          )}
        </div>
        {isDM && onDelete && (
          <div className={`${uiTileSideActions}${tappable ? " pointer-events-auto" : ""}`}>
            <RemoveButton label="Delete Session" onClick={() => setConfirmingDelete(true)} />
          </div>
        )}
      </div>

      {view === "notes" && onSave && (
        <SessionForm
          mode="open"
          characters={characters}
          session={session}
          onSave={onSave}
          onClose={() => setView("none")}
        />
      )}

      {view === "close" && onCloseSession && (
        <SessionForm
          mode="close"
          characters={characters}
          session={session}
          onRequestCloseSession={setPendingClose}
          onClose={() => setView("none")}
        />
      )}

      {pendingClose && (
        <CloseSessionConfirmModal
          xpAwarded={pendingClose.xpAwarded}
          attendeeNames={pendingClose.attendees.map((id) => nameById[id] ?? id)}
          busy={closing}
          onConfirm={() => void handleConfirmClose()}
          onCancel={() => setPendingClose(null)}
        />
      )}

      {view === "edit" && onSave && (
        <SessionForm
          mode="edit"
          characters={characters}
          session={session}
          onSave={onSave}
          onClose={() => setView("none")}
        />
      )}

      {confirmingDelete && <WakeServer jobs={DELETE_SESSION_JOBS} />}
      {confirmingDelete && (
        <DeleteConfirmModal
          title="Delete Session"
          message={`This permanently deletes the session on ${dateStr}. This cannot be undone.`}
          typedLabel="Type DELETE to permanently delete this session"
          ready
          deleting={deleting}
          onConfirm={handleDelete}
          onCancel={closeDelete}
          details={
            session.xpApplied === true ? (
              <>
                <p className={uiTextErrorLine}>
                  This session's XP was already applied. Deleting it won't remove that XP unless
                  checked below.
                </p>
                <CheckboxRow checked={reverseXp} onChange={setReverseXp} disabled={deleting}>
                  Also remove {session.xpAwarded} XP from attendees
                </CheckboxRow>
                <p className={uiTextMeta}>
                  This will affect {reverseXp ? xpAffectedDocuments : 2} documents.
                </p>
              </>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
