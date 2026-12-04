import { useRef, useState } from "react";
import type { CorruptionMutationEntry } from "../../types/Character";
import type { CustomItemOrigin } from "../../constants/customItems";
import { Button } from "../../ui/buttons/Button";
import { CustomFormSection } from "../../ui/forms/CustomFormSection";
import { CustomFormShell } from "../../ui/forms/CustomFormShell";
import { OriginSelector } from "../../ui/forms/OriginSelector";
import {
  PickerBody,
  PickerCustomAction,
  PickerList,
  PickerModal,
} from "../../ui/pickers/PickerModal";
import { FormLabel } from "../../ui/forms/FormLabel";
import {
  editableInputClass,
  editableTextareaClass,
  uiUnderLabel,
} from "../../ui/styles/editableStyles";
import { CorruptionEntryRow } from "./CorruptionEntryRow";
import { MAJOR_MUTATIONS, MINOR_MUTATIONS, type MutationRef } from "./mutationsReference";
import { createLocalId } from "../../utils/createLocalId";
import { RollModifierFields } from "./RollModifierFields";
import { areRollModifierValuesValid, getRoll1d10Modifiers } from "./rollModifierValues";

export type MutationTier = "minor" | "major";

/** A card drawn in a picker has no Remove or Edit Rolls, so those handlers do nothing. */
const noop = () => undefined;

export function MutationPicker({
  tier,
  existingReferenceIds,
  editable,
  onAdd,
  onClose,
}: {
  tier: MutationTier;
  existingReferenceIds: Set<string>;
  editable: boolean;
  onAdd: (entry: CorruptionMutationEntry) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDetails, setCustomDetails] = useState("");
  const [customOrigin, setCustomOrigin] = useState<"" | CustomItemOrigin>("");
  const [selected, setSelected] = useState<MutationRef | null>(null);
  const [rolls, setRolls] = useState<Record<string, string>>({});
  const listScrollPositionRef = useRef(0);
  const customFormScrollPositionRef = useRef(0);

  const title = tier === "minor" ? "Minor Mutation" : "Major Mutation";
  const source = tier === "minor" ? MINOR_MUTATIONS : MAJOR_MUTATIONS;

  const filtered = source
    .filter((ref) => {
      if (ref.id === "roll-major") return false;
      const searchable = `${ref.roll} ${ref.name} ${ref.effect}`.toLowerCase();
      return !existingReferenceIds.has(ref.id) && searchable.includes(query.trim().toLowerCase());
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const canAddCustom =
    Boolean(customName.trim()) && Boolean(customDetails.trim()) && Boolean(customOrigin);

  function addReferenceMutation(ref: MutationRef) {
    onAdd({
      id: createLocalId("mutation"),
      referenceId: ref.id,
      roll: ref.roll,
      name: ref.name,
      effect: ref.effect,
    });
  }

  if (customMode) {
    return (
      <CustomFormShell
        title={`Custom ${title}`}
        scrollPositionRef={customFormScrollPositionRef}
        onClose={() => setCustomMode(false)}
        canSubmit={canAddCustom}
        submitLabel={`Add ${title}`}
        onSubmit={() => {
          if (!canAddCustom || !customOrigin) return;
          onAdd({
            id: createLocalId("mutation"),
            name: customName.trim(),
            effect: customDetails.trim(),
            source: customOrigin,
            custom: true,
          });
          setCustomName("");
          setCustomDetails("");
          setCustomOrigin("");
          setCustomMode(false);
        }}
      >
        <CustomFormSection title="Identity">
          <div>
            <FormLabel htmlFor="custom-mutation-name" required>
              Name
            </FormLabel>
            <input
              id="custom-mutation-name"
              required
              value={customName}
              onChange={(event) => setCustomName(event.target.value)}
              placeholder="Name the mutation..."
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </CustomFormSection>

        <CustomFormSection title="Origin">
          <OriginSelector
            name="custom-mutation-origin"
            value={customOrigin}
            onChange={setCustomOrigin}
          />
        </CustomFormSection>

        <CustomFormSection title="Rules">
          <div>
            <FormLabel htmlFor="custom-mutation-rules" required>
              Rules Text
            </FormLabel>
            <textarea
              id="custom-mutation-rules"
              required
              value={customDetails}
              onChange={(event) => setCustomDetails(event.target.value)}
              placeholder="What this mutation does..."
              rows={4}
              className={`${editableTextareaClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </CustomFormSection>
      </CustomFormShell>
    );
  }

  if (selected) {
    const rollModifiers = getRoll1d10Modifiers(selected.modifiers);
    const canAdd = areRollModifierValuesValid(rollModifiers, rolls);

    return (
      <PickerModal
        title={selected.name}
        query=""
        onQueryChange={() => undefined}
        onClose={() => setSelected(null)}
        hideSearch
        isEmpty={false}
        footer={
          <Button
            fullWidth
            disabled={!canAdd}
            onClick={() => {
              onAdd({
                id: createLocalId("mutation"),
                referenceId: selected.id,
                roll: selected.roll,
                name: selected.name,
                effect: selected.effect,
                rolledModifiers: Object.fromEntries(
                  rollModifiers.map((modifier) => [
                    modifier.characteristic,
                    Number(rolls[modifier.characteristic]),
                  ])
                ),
              });
              setSelected(null);
            }}
          >
            Add {title}
          </Button>
        }
      >
        <PickerBody>
          <RollModifierFields
            modifiers={rollModifiers}
            rolls={rolls}
            onRollChange={(characteristic, value) =>
              setRolls((previous) => ({ ...previous, [characteristic]: value }))
            }
            idPrefix="mutation-roll"
          />
        </PickerBody>
      </PickerModal>
    );
  }

  return (
    <PickerModal
      title={editable ? `Add ${title}` : `View ${title}s`}
      placeholder={`Search ${title.toLowerCase()}s...`}
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      scrollPositionRef={listScrollPositionRef}
      isEmpty={filtered.length === 0}
      footer={
        editable && (
          <PickerCustomAction
            onClick={() => {
              setCustomMode(true);
              setCustomName("");
              setCustomDetails("");
              setCustomOrigin("");
            }}
          >
            Add Custom {title}
          </PickerCustomAction>
        )
      }
    >
      <PickerList>
        {filtered.map((ref) => (
          <CorruptionEntryRow
            key={ref.id}
            kind="Mutation"
            entry={{
              id: `picker-${ref.id}`,
              referenceId: ref.id,
              roll: ref.roll,
              name: ref.name,
              effect: ref.effect,
            }}
            editable={false}
            onRemove={noop}
            onUpdateRolls={noop}
            preview
            onSelect={
              editable
                ? () => {
                    if (getRoll1d10Modifiers(ref.modifiers).length === 0) {
                      addReferenceMutation(ref);
                    } else {
                      setRolls({});
                      setSelected(ref);
                    }
                  }
                : undefined
            }
          />
        ))}
      </PickerList>
    </PickerModal>
  );
}
