import { ScreenAddButton } from "../../ui/ScreenAction";
import { useState } from "react";
import { FormField } from "../../components/FormField";
import { InfoModal } from "../../components/InfoModal";
import type {
  InsanityDisorderEntry,
  InsanityDisorderSeverity,
  InsanityTraumaEntry,
} from "../../types/Character";
import { EntryActionButton } from "../../ui/buttons/EntryActionButton";
import { OwnedEntryRow } from "../../ui/OwnedEntryRow";
import { entryNotesLine } from "../../ui/entryNotesLine";
import { Chip } from "../../ui/chips/Chip";
import { RollChip } from "../../ui/chips/RollChip";
import { SectionHeader } from "../../ui/SectionHeader";
import {
  uiSplitRow,
  uiInfoModalWrapper,
  uiTextDescription,
  uiStackList,
} from "../../ui/styles/editableStyles";
import { sourceChipColour } from "../../ui/styles/sourceStyles";
import { DisorderInfoContent } from "./InsanityReferenceModals";
import {
  getInsanityDisorderRef,
  getMentalTraumaRef,
  getNextDisorderSeverity,
  INSANITY_RULE_TEXT,
  INSANITY_SEVERITIES,
} from "./insanityReference";
import { disorderTypeChipColour, severityChipColour } from "./insanityUi";
import { ConfirmModal } from "../../ui/modals/ConfirmModal";
import { EmptyListMessage } from "../../ui/EmptyListMessage";
import { uiGapPair } from "../../ui/styles/gapStyles";

function severityDescription(severity: InsanityDisorderSeverity): string {
  return INSANITY_SEVERITIES.find((entry) => entry.severity === severity)?.description ?? "";
}

export function DisorderRow({
  disorder,
  editable,
  onRemove,
  onEscalate,
  preview = false,
  onSelect,
}: {
  disorder: InsanityDisorderEntry;
  editable: boolean;
  onRemove: () => unknown;
  onEscalate: (severity: InsanityDisorderSeverity) => void | Promise<boolean | void>;
  /** Drawn in a picker: a flat card that `onSelect` chooses, with no severity chip until one is chosen. */
  preview?: boolean;
  onSelect?: () => unknown;
}) {
  const [escalateArmed, setEscalateArmed] = useState(false);
  const ref = getInsanityDisorderRef(disorder.referenceId);
  const nextSeverity = getNextDisorderSeverity(disorder);

  return (
    <>
      <OwnedEntryRow
        name={disorder.name}
        editable={editable}
        preview={preview}
        onSelect={onSelect}
        information={
          <DisorderInfoContent
            type={ref?.type ?? disorder.type}
            name={ref?.name ?? disorder.name}
            description={ref?.description ?? disorder.notes ?? "Custom disorder."}
            typeDescription={ref?.typeDescription}
            notes={disorder.notes}
          />
        }
        chips={
          <>
            <Chip colour={disorderTypeChipColour(disorder.type)}>{disorder.type}</Chip>
            {!preview && (
              <span className={`inline-flex items-center ${uiGapPair}`}>
                <Chip colour={severityChipColour[disorder.severity]}>{disorder.severity}</Chip>
                <span className={uiInfoModalWrapper}>
                  <InfoModal
                    title={disorder.severity}
                    content={
                      <p className={uiTextDescription}>{severityDescription(disorder.severity)}</p>
                    }
                  />
                </span>
              </span>
            )}
            {disorder.source && (
              <Chip colour={sourceChipColour(disorder.source)}>{disorder.source}</Chip>
            )}
          </>
        }
        lines={{
          notes: preview
            ? undefined
            : entryNotesLine(disorder.name, undefined, {
                collection: "disorders",
                id: disorder.id,
                notes: disorder.personalNotes,
                editable,
              }),
        }}
        actions={
          editable && nextSeverity ? (
            <EntryActionButton onClick={() => setEscalateArmed(true)}>
              Escalate to {nextSeverity}
            </EntryActionButton>
          ) : undefined
        }
        actionsBeforeRemove
        removal={{ kind: "Disorder", onRemove }}
      />
      {escalateArmed && nextSeverity && (
        <ConfirmModal
          title={`Escalate to ${nextSeverity}`}
          message={`Escalate ${disorder.name} to ${nextSeverity}?`}
          confirmLabel="Escalate"
          onConfirm={async () => {
            const saved = await onEscalate(nextSeverity);
            if (saved !== false) setEscalateArmed(false);
          }}
          onCancel={() => setEscalateArmed(false)}
        />
      )}
    </>
  );
}

function traumaDisplayName(trauma: InsanityTraumaEntry): string {
  return trauma.name ?? getMentalTraumaRef(trauma.referenceId)?.name ?? trauma.roll ?? "";
}

export function TraumaRow({
  trauma,
  editable,
  onRemove,
  preview = false,
  onSelect,
}: {
  trauma: InsanityTraumaEntry;
  editable: boolean;
  onRemove: () => unknown;
  /** Drawn in a picker: a flat card that `onSelect` chooses, with no Notes line. */
  preview?: boolean;
  onSelect?: () => unknown;
}) {
  const ref = getMentalTraumaRef(trauma.referenceId);
  const name = trauma.name ?? ref?.name ?? "Custom Trauma";
  const roll = ref?.roll ?? trauma.roll;
  const effect = ref?.effect ?? trauma.effect ?? trauma.notes ?? "Custom trauma.";

  return (
    <OwnedEntryRow
      name={name}
      editable={editable}
      preview={preview}
      onSelect={onSelect}
      information={<p className={uiTextDescription}>{effect}</p>}
      chips={
        roll || trauma.source ? (
          <>
            {roll && <RollChip>{roll}</RollChip>}
            {trauma.source && <Chip colour={sourceChipColour(trauma.source)}>{trauma.source}</Chip>}
          </>
        ) : undefined
      }
      lines={{
        notes: preview
          ? undefined
          : entryNotesLine(name, undefined, {
              collection: "trauma",
              id: trauma.id,
              notes: trauma.personalNotes,
              editable,
            }),
      }}
      removal={{ kind: "Trauma", onRemove }}
    />
  );
}

interface EntryHeaderProps {
  editable: boolean;
  showHeading?: boolean;
  onAdd: () => void;
}

export function TraumaHeader({ editable, showHeading = true, onAdd }: EntryHeaderProps) {
  const action = (
    <ScreenAddButton
      editable={editable}
      add="Add Trauma"
      view="View Temporary Trauma"
      onClick={onAdd}
    />
  );

  return showHeading ? (
    <div className={uiSplitRow}>
      <span className={`inline-flex items-center ${uiGapPair}`}>
        <SectionHeader>Temporary Trauma</SectionHeader>
        <span className={uiInfoModalWrapper}>
          <InfoModal
            title="Mental Trauma"
            content={<p className={uiTextDescription}>{INSANITY_RULE_TEXT.trauma}</p>}
          />
        </span>
      </span>
      {action}
    </div>
  ) : (
    action
  );
}

export function TraumaList({
  trauma,
  editable,
  onRemove,
}: {
  trauma: InsanityTraumaEntry[];
  editable: boolean;
  onRemove: (id: string) => unknown;
}) {
  if (trauma.length === 0) {
    return <EmptyListMessage flush>No temporary trauma recorded.</EmptyListMessage>;
  }
  return (
    <div className={uiStackList}>
      {[...trauma]
        .sort((a, b) => traumaDisplayName(a).localeCompare(traumaDisplayName(b)))
        .map((entry) => (
          <TraumaRow
            key={entry.id}
            trauma={entry}
            editable={editable}
            onRemove={() => onRemove(entry.id)}
          />
        ))}
    </div>
  );
}

export function DisordersHeader({ editable, showHeading = true, onAdd }: EntryHeaderProps) {
  const action = (
    <ScreenAddButton editable={editable} add="Add Disorder" view="View Disorders" onClick={onAdd} />
  );

  return showHeading ? (
    <div className={uiSplitRow}>
      <SectionHeader>Disorders</SectionHeader>
      {action}
    </div>
  ) : (
    action
  );
}

export function DisordersList({
  disorders,
  legacyDisorders,
  editable,
  onRemove,
  onEscalate,
  onLegacyChange,
}: {
  disorders: InsanityDisorderEntry[];
  legacyDisorders: string;
  editable: boolean;
  onRemove: (id: string) => unknown;
  onEscalate: (id: string, severity: InsanityDisorderSeverity) => void | Promise<boolean | void>;
  onLegacyChange: (notes: string) => void;
}) {
  if (disorders.length > 0) {
    return (
      <div className={uiStackList}>
        {[...disorders]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((disorder) => (
            <DisorderRow
              key={disorder.id}
              disorder={disorder}
              editable={editable}
              onRemove={() => onRemove(disorder.id)}
              onEscalate={(severity) => onEscalate(disorder.id, severity)}
            />
          ))}
        {legacyDisorders.trim() && (
          <FormField
            label="Disorder Notes"
            value={legacyDisorders}
            onChange={onLegacyChange}
            editable={editable}
            type="textarea"
            rows={2}
            placeholder="Additional disorder notes..."
          />
        )}
      </div>
    );
  }

  if (legacyDisorders.trim()) {
    return (
      <FormField
        label="Legacy Disorder Notes"
        value={legacyDisorders}
        onChange={onLegacyChange}
        editable={editable}
        type="textarea"
        rows={2}
        placeholder="List any disorders..."
      />
    );
  }

  return <EmptyListMessage flush>No disorders recorded.</EmptyListMessage>;
}
