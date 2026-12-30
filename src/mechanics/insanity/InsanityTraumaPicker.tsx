import { useRef, useState } from "react";
import type { InsanityTraumaEntry } from "../../types/Character";
import type { CustomItemOrigin } from "../../constants/customItems";
import { CustomFormSection } from "../../ui/forms/CustomFormSection";
import { CustomFormShell } from "../../ui/forms/CustomFormShell";
import { OriginSelector } from "../../ui/forms/OriginSelector";
import { PickerCustomAction, PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { OptionPickerScreen } from "../../ui/pickers/OptionPickerScreen";
import { FormLabel } from "../../ui/forms/FormLabel";
import {
  editableInputClass,
  editableTextareaClass,
  uiUnderLabel,
} from "../../ui/styles/editableStyles";
import { TraumaRow } from "./InsanityEntryLists";
import { MENTAL_TRAUMAS, type MentalTraumaEntry } from "./insanityReference";
import { createLocalId } from "../../utils/createLocalId";

/** A card drawn in a picker has no Remove, so its handler does nothing. */
const noop = () => undefined;

export function InsanityTraumaPicker({
  existingReferenceIds,
  editable,
  onAdd,
  onClose,
}: {
  existingReferenceIds: Set<string>;
  editable: boolean;
  onAdd: (entry: InsanityTraumaEntry) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDetails, setCustomDetails] = useState("");
  const [customOrigin, setCustomOrigin] = useState<"" | CustomItemOrigin>("");
  const [selected, setSelected] = useState<MentalTraumaEntry | null>(null);
  const listScrollPositionRef = useRef(0);
  const customFormScrollPositionRef = useRef(0);

  const filtered = MENTAL_TRAUMAS.filter((ref) => {
    const searchable = `${ref.roll} ${ref.name} ${ref.effect}`.toLowerCase();
    return (
      (!editable || !existingReferenceIds.has(ref.roll)) &&
      searchable.includes(query.trim().toLowerCase())
    );
  }).sort((a, b) => a.name.localeCompare(b.name));
  const canAddCustom =
    Boolean(customName.trim()) && Boolean(customOrigin) && Boolean(customDetails.trim());

  function addReferenceTrauma(ref: MentalTraumaEntry, name: string) {
    onAdd({
      id: createLocalId("trauma"),
      referenceId: ref.roll,
      roll: ref.roll,
      name,
      effect: ref.effect,
    });
  }

  function handleSelect(ref: MentalTraumaEntry) {
    if (ref.options) {
      setSelected(ref);
      return;
    }
    addReferenceTrauma(ref, ref.name);
  }

  if (selected) {
    return (
      <OptionPickerScreen
        title={selected.name}
        options={selected.options!.map((option) => ({
          value: option.name,
          label: option.label,
        }))}
        onSelect={(name) => {
          addReferenceTrauma(selected, name);
          setSelected(null);
        }}
        onClose={() => setSelected(null)}
      />
    );
  }

  if (customMode) {
    return (
      <CustomFormShell
        title="Custom Trauma"
        scrollPositionRef={customFormScrollPositionRef}
        onClose={() => setCustomMode(false)}
        canSubmit={canAddCustom}
        submitLabel="Add Trauma"
        onSubmit={() => {
          if (!canAddCustom || !customOrigin) return;
          onAdd({
            id: createLocalId("trauma"),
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
            <FormLabel htmlFor="custom-trauma-name" required>
              Name
            </FormLabel>
            <input
              id="custom-trauma-name"
              type="text"
              required
              value={customName}
              onChange={(event) => setCustomName(event.target.value)}
              placeholder="Name the trauma..."
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </CustomFormSection>

        <CustomFormSection title="Origin">
          <OriginSelector
            name="custom-trauma-origin"
            value={customOrigin}
            onChange={setCustomOrigin}
          />
        </CustomFormSection>

        <CustomFormSection title="Rules">
          <div>
            <FormLabel htmlFor="custom-trauma-rules" required>
              Rules Text
            </FormLabel>
            <textarea
              id="custom-trauma-rules"
              required
              value={customDetails}
              onChange={(event) => setCustomDetails(event.target.value)}
              placeholder="What this trauma does..."
              rows={4}
              className={`${editableTextareaClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </CustomFormSection>
      </CustomFormShell>
    );
  }

  return (
    <PickerModal
      title={editable ? "Add Trauma" : "View Temporary Trauma"}
      placeholder="Search mental traumas..."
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
            Add Custom Trauma
          </PickerCustomAction>
        )
      }
    >
      <PickerList>
        {filtered.map((ref) => (
          <TraumaRow
            key={ref.roll}
            trauma={{
              id: `picker-${ref.roll}`,
              referenceId: ref.roll,
              roll: ref.roll,
              name: ref.name,
              effect: ref.effect,
            }}
            editable={false}
            onRemove={noop}
            preview
            onSelect={editable ? () => handleSelect(ref) : undefined}
          />
        ))}
      </PickerList>
    </PickerModal>
  );
}
