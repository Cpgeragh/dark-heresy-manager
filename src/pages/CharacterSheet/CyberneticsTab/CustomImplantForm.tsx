// src/pages/CharacterSheet/CyberneticsTab/CustomImplantForm.tsx

import { useWakeServer } from "../../../context/useServerWake";
import { CUSTOM_ITEM_FORM_JOBS } from "../../../context/wakeJobs";
import { useRef, useState } from "react";
import type {
  ArmourLocationKey,
  CyberneticCraftsmanship,
  CyberneticItem,
} from "../../../types/Character";
import {
  editableInputClass,
  uiOptionGrid,
  uiTwoColumnGrid,
  uiUnderLabel,
} from "../../../ui/styles/editableStyles";
import { formatMoneyInput, sanitizeMoneyInput } from "../../../ui/format/moneyFormat";
import {
  formatWeightInput,
  readWeightKg,
  sanitizeWeightInput,
} from "../../../ui/format/weightFormat";
import { OptionPickerScreen } from "../../../ui/pickers/OptionPickerScreen";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
import {
  CRAFTSMANSHIP_STYLE,
  CYBERNETIC_CRAFTSMANSHIP_OPTIONS,
} from "../../../ui/styles/craftsmanship";
import { CustomFormSection } from "../../../ui/forms/CustomFormSection";
import { DescriptionAndRulesFields } from "../../../ui/forms/DescriptionAndRulesFields";
import { CustomFormShell } from "../../../ui/forms/CustomFormShell";
import { OriginSelector } from "../../../ui/forms/OriginSelector";
import type { CustomItemOrigin } from "../../../constants/customItems";
import { PickerField } from "../../../ui/pickers/PickerField";
import { FormLabel } from "../../../ui/forms/FormLabel";
import { EXTENDED_AVAILABILITY_OPTIONS } from "../../../constants/availability";

interface Props {
  initialItem?: Partial<CyberneticItem>;
  title?: string;
  submitLabel?: string;
  includeLocation?: boolean;
  onAdd: (item: CyberneticItem) => void | Promise<void>;
  onCancel: () => void;
}

const LOCATION_OPTIONS: Array<{ label: string; value?: ArmourLocationKey[] }> = [
  { label: "Not specified" },
  { label: "Head", value: ["head"] },
  { label: "Body", value: ["body"] },
  { label: "Left Arm", value: ["leftArm"] },
  { label: "Right Arm", value: ["rightArm"] },
  { label: "Both Arms", value: ["leftArm", "rightArm"] },
  { label: "Left Leg", value: ["leftLeg"] },
  { label: "Right Leg", value: ["rightLeg"] },
  { label: "Both Legs", value: ["leftLeg", "rightLeg"] },
];

export function CustomImplantForm({
  initialItem,
  title = "Custom Cybernetic",
  submitLabel = "Add",
  includeLocation = true,
  onAdd,
  onCancel,
}: Props) {
  useWakeServer(CUSTOM_ITEM_FORM_JOBS);
  const formScrollPositionRef = useRef(0);
  const [name, setName] = useState(initialItem?.name ?? "");
  const [craftsmanship, setCraftsmanship] = useState<CyberneticCraftsmanship | "">(
    initialItem?.craftsmanship ?? ""
  );
  const [origin, setOrigin] = useState<"" | CustomItemOrigin>(
    initialItem?.source === "Custom" || initialItem?.source === "2nd Ed" ? initialItem.source : ""
  );
  const [availability, setAvailability] = useState(initialItem?.availability ?? "");
  const [value, setValue] = useState(initialItem?.value ?? "");
  const [weight, setWeight] = useState(() => {
    const storedKg = readWeightKg(initialItem?.weight);
    return storedKg === null ? "" : String(storedKg);
  });
  const [locationIndex, setLocationIndex] = useState(
    String(findLocationOptionIndex(initialItem?.bodyLocation))
  );
  const [notes, setNotes] = useState(initialItem?.notes ?? "");
  const [rules, setRules] = useState(initialItem?.rules ?? "");
  const [itemNotes, setItemNotes] = useState(initialItem?.itemNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [showAvailabilityPicker, setShowAvailabilityPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const selectedLocation = LOCATION_OPTIONS[Number(locationIndex)]?.value;
  const canAdd =
    Boolean(name.trim()) &&
    Boolean(craftsmanship) &&
    Boolean(origin) &&
    Boolean(availability) &&
    Boolean(value);

  const addImplant = async () => {
    if (!canAdd || !craftsmanship || !origin) return;
    setSaving(true);
    try {
      await onAdd({
        id: initialItem?.id ?? crypto.randomUUID(),
        name: name.trim(),
        craftsmanship,
        value: formatMoneyInput(value),
        weight: formatWeightInput(weight),
        availability,
        source: origin,
        notes: notes.trim() || undefined,
        rules: rules.trim() || undefined,
        itemNotes: itemNotes.trim() || undefined,
        customLibraryId: initialItem?.customLibraryId,
        customLibraryVersionId: initialItem?.customLibraryVersionId,
        ...(includeLocation && selectedLocation ? { bodyLocation: selectedLocation } : {}),
      });
    } finally {
      setSaving(false);
    }
  };

  if (showAvailabilityPicker) {
    return (
      <OptionPickerScreen
        title="Availability"
        options={EXTENDED_AVAILABILITY_OPTIONS}
        selected={availability}
        onSelect={(value) => {
          setAvailability(value);
          setShowAvailabilityPicker(false);
        }}
        onClose={() => setShowAvailabilityPicker(false)}
      />
    );
  }

  if (showLocationPicker) {
    return (
      <OptionPickerScreen
        title="Installation"
        options={LOCATION_OPTIONS.map((option, index) => ({
          value: String(index),
          label: option.label,
        }))}
        selected={locationIndex}
        onSelect={(value) => {
          setLocationIndex(value);
          setShowLocationPicker(false);
        }}
        onClose={() => setShowLocationPicker(false)}
      />
    );
  }

  return (
    <CustomFormShell
      title={title}
      scrollPositionRef={formScrollPositionRef}
      onClose={onCancel}
      canSubmit={canAdd}
      submitLabel={submitLabel}
      onSubmit={addImplant}
      saving={saving}
    >
      <CustomFormSection title="Identity">
        <div className={uiTwoColumnGrid}>
          <div className="col-span-2">
            <FormLabel htmlFor="custom-cybernetic-name" required>
              Name
            </FormLabel>
            <input
              id="custom-cybernetic-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Cybernetic name..."
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <fieldset aria-required="true" className="col-span-2">
            <FormLabel as="legend" required>
              Craftsmanship
            </FormLabel>
            <div className={`${uiUnderLabel} ${uiOptionGrid} grid-cols-3`}>
              {CYBERNETIC_CRAFTSMANSHIP_OPTIONS.map((option) => (
                <ToggleButton
                  key={option}
                  selected={craftsmanship === option}
                  selectedClassName={CRAFTSMANSHIP_STYLE[option]}
                  className="text-xs lg:text-sm px-2 lg:px-3 py-1 lg:py-1.5"
                  onClick={() => setCraftsmanship(option)}
                >
                  {option}
                </ToggleButton>
              ))}
            </div>
          </fieldset>
        </div>
      </CustomFormSection>

      <CustomFormSection title="Origin">
        <OriginSelector
          name="custom-cybernetic-origin"
          value={origin}
          onChange={setOrigin}
          hideLabel
        />
      </CustomFormSection>

      <CustomFormSection title="Details">
        <div className={uiTwoColumnGrid}>
          <div>
            <FormLabel htmlFor="custom-cybernetic-cost" required>
              Cost
            </FormLabel>
            <input
              id="custom-cybernetic-cost"
              required
              type="text"
              inputMode="numeric"
              value={value}
              onChange={(event) => setValue(sanitizeMoneyInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <PickerField
            id="custom-cybernetic-availability"
            label="Availability"
            value={availability}
            placeholder="Choose availability"
            required
            onClick={() => setShowAvailabilityPicker(true)}
          />
          <div>
            <FormLabel htmlFor="custom-cybernetic-weight">Weight</FormLabel>
            <input
              id="custom-cybernetic-weight"
              type="text"
              inputMode="decimal"
              value={weight}
              onChange={(event) => setWeight(sanitizeWeightInput(event.target.value))}
              placeholder="e.g. 2"
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          {includeLocation && (
            <PickerField
              id="custom-cybernetic-installation"
              label="Installation"
              value={LOCATION_OPTIONS[Number(locationIndex)]?.label}
              placeholder="Not specified"
              onClick={() => setShowLocationPicker(true)}
            />
          )}
        </div>
      </CustomFormSection>

      <CustomFormSection title="Description & Rules">
        <div className={uiTwoColumnGrid}>
          <DescriptionAndRulesFields
            idPrefix="custom-cybernetic"
            description={notes}
            onDescriptionChange={setNotes}
            rules={rules}
            onRulesChange={setRules}
            itemNotes={itemNotes}
            onItemNotesChange={setItemNotes}
            rulesPlaceholder="Implant rules, effects, drawbacks..."
          />
        </div>
      </CustomFormSection>
    </CustomFormShell>
  );
}

function findLocationOptionIndex(location?: ArmourLocationKey[]) {
  if (!location?.length) return 0;
  return Math.max(
    0,
    LOCATION_OPTIONS.findIndex(
      (option) =>
        option.value?.length === location.length &&
        option.value.every((value, index) => value === location[index])
    )
  );
}
