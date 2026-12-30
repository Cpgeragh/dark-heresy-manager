import { useState } from "react";
import type { CorruptionMalignancyEntry, CorruptionMutationEntry } from "../../types/Character";
import { EditButton } from "../../ui/buttons/EditButton";
import { Chip } from "../../ui/chips/Chip";
import { RollChip } from "../../ui/chips/RollChip";
import { OwnedEntryRow } from "../../ui/OwnedEntryRow";
import { entryNotesLine } from "../../ui/entryNotesLine";
import { sourceChipColour } from "../../ui/styles/sourceStyles";
import { getRollDisplayEntries } from "./characteristicModifiers";
import { MalignancyInfoContent, MutationInfoContent } from "./CorruptionReferenceModals";
import { getCorruptionMalignancyRef } from "./corruptionReference";
import { getMutationRef } from "./mutationsReference";
import { RollEditor } from "./RollEditor";

interface CorruptionEntryRowProps {
  kind: "Mutation" | "Malignancy";
  entry: CorruptionMutationEntry | CorruptionMalignancyEntry;
  editable: boolean;
  onRemove: () => unknown;
  onUpdateRolls: (rolledModifiers: Record<string, number>) => void;
  /** Drawn in a picker: a flat card that `onSelect` chooses, with no Remove, Edit Rolls or Notes line. */
  preview?: boolean;
  onSelect?: () => unknown;
}

/** One Mutation or Malignancy on the Corruption tab. */
export function CorruptionEntryRow({
  kind,
  entry,
  editable,
  onRemove,
  onUpdateRolls,
  preview = false,
  onSelect,
}: CorruptionEntryRowProps) {
  const [isEditingRolls, setIsEditingRolls] = useState(false);
  const ref =
    kind === "Mutation"
      ? getMutationRef(entry.referenceId)
      : getCorruptionMalignancyRef(entry.referenceId);
  const display = {
    roll: ref?.roll ?? entry.roll,
    name: ref?.name ?? entry.name,
    effect: ref?.effect ?? entry.effect,
  };
  const rollEntries = getRollDisplayEntries(ref?.modifiers, entry.rolledModifiers);

  return (
    <>
      <OwnedEntryRow
        name={display.name}
        editable={editable}
        preview={preview}
        onSelect={onSelect}
        information={
          kind === "Mutation" ? (
            <MutationInfoContent mutation={display} notes={entry.notes} />
          ) : (
            <MalignancyInfoContent malignancy={display} notes={entry.notes} />
          )
        }
        chips={
          <>
            {display.roll && <RollChip>{display.roll}</RollChip>}
            {entry.source && <Chip colour={sourceChipColour(entry.source)}>{entry.source}</Chip>}
            {rollEntries.map(({ characteristic, label, adjustment }) => {
              if (adjustment === undefined) return null;
              const sign = adjustment < 0 ? "−" : adjustment > 0 ? "+" : "";
              return (
                <Chip key={characteristic} colour="sky">
                  {`${label}: ${sign}${Math.abs(adjustment)}`}
                </Chip>
              );
            })}
          </>
        }
        lines={{
          notes: preview
            ? undefined
            : entryNotesLine(display.name, undefined, {
                collection: kind === "Mutation" ? "mutations" : "malignancies",
                id: entry.id,
                notes: entry.personalNotes,
                editable,
              }),
        }}
        actions={
          editable && rollEntries.length > 0 ? (
            <EditButton
              label="Edit Rolls"
              title="Edit Rolls"
              size="sm"
              onClick={() => setIsEditingRolls(true)}
            />
          ) : undefined
        }
        actionsBeforeRemove
        removal={{ kind, onRemove }}
      />
      {isEditingRolls && (
        <RollEditor
          title={display.name}
          modifiers={ref?.modifiers ?? []}
          initialRolledModifiers={entry.rolledModifiers}
          onSave={(rolledModifiers) => {
            onUpdateRolls(rolledModifiers);
            setIsEditingRolls(false);
          }}
          onCancel={() => setIsEditingRolls(false)}
        />
      )}
    </>
  );
}
