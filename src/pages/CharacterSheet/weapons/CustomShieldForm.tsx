// src/pages/CharacterSheet/weapons/CustomShieldForm.tsx

import { useWakeServer } from "../../../context/useServerWake";
import { CUSTOM_ITEM_FORM_JOBS } from "../../../context/wakeJobs";
import { useRef, useState } from "react";
import type { ShieldItem } from "../../../types/Character";
import {
  editableInputClass,
  uiTwoColumnGrid,
  uiInputRowGrid,
  uiUnderLabel,
} from "../../../ui/styles/editableStyles";
import { OptionPickerScreen } from "../../../ui/pickers/OptionPickerScreen";
import { formatWeightInput, sanitizeWeightInput } from "../../../ui/format/weightFormat";
import { formatMoneyInput, sanitizeMoneyInput } from "../../../ui/format/moneyFormat";
import { CustomFormSection } from "../../../ui/forms/CustomFormSection";
import { DescriptionAndRulesFields } from "../../../ui/forms/DescriptionAndRulesFields";
import { CustomFormShell } from "../../../ui/forms/CustomFormShell";
import { OriginSelector } from "../../../ui/forms/OriginSelector";
import type { CustomItemOrigin } from "../../../constants/customItems";
import { PickerField } from "../../../ui/pickers/PickerField";
import { FormLabel } from "../../../ui/forms/FormLabel";
import { STANDARD_AVAILABILITY_OPTIONS } from "../../../constants/availability";
import { sanitizeDiceInput, sanitizeNonNegativeIntegerInput } from "../../../utils/formInput";
import { WeaponQualitySelector } from "./weaponShared";
import { DAMAGE_TYPE_OPTIONS, formatDamageInput, isValidDiceInput } from "./weaponDamageFormatting";
import { useWeaponQualityPicker } from "./useWeaponQualityPicker";

function parseInitialShieldDamage(damage: string | undefined): {
  base: string;
  plus: string;
  type: (typeof DAMAGE_TYPE_OPTIONS)[number]["value"];
} {
  const match = damage?.trim().match(/^(\d+d\d+)(?:\+(\d+))?\s+([IREX])$/i);
  if (!match) return { base: "1d10", plus: "0", type: "I" };

  return {
    base: match[1],
    plus: match[2] ?? "0",
    type: match[3].toUpperCase() as (typeof DAMAGE_TYPE_OPTIONS)[number]["value"],
  };
}

export function CustomShieldForm({
  title = "Custom Shield",
  submitLabel = "Add",
  initialShield,
  onAdd,
  onCancel,
}: {
  title?: string;
  submitLabel?: string;
  initialShield?: ShieldItem;
  onAdd: (item: ShieldItem) => void | Promise<void>;
  onCancel: () => void;
}) {
  useWakeServer(CUSTOM_ITEM_FORM_JOBS);
  const formScrollPositionRef = useRef(0);
  const [saving, setSaving] = useState(false);
  const initialDamage = parseInitialShieldDamage(initialShield?.damage);
  const [name, setName] = useState(initialShield?.name ?? "");
  const [origin, setOrigin] = useState<"" | CustomItemOrigin>(
    initialShield?.source === "Custom" || initialShield?.source === "2nd Ed"
      ? initialShield.source
      : ""
  );
  const [availability, setAvailability] = useState(initialShield?.availability ?? "");
  const [ap, setAp] = useState(initialShield?.ap !== undefined ? String(initialShield.ap) : "");
  const [locations, setLocations] = useState(initialShield?.locations ?? "");
  const [damageBase, setDamageBase] = useState(initialDamage.base);
  const [damagePlus, setDamagePlus] = useState(initialDamage.plus);
  const [damageType, setDamageType] = useState<(typeof DAMAGE_TYPE_OPTIONS)[number]["value"]>(
    initialDamage.type
  );
  const [pen, setPen] = useState(initialShield?.pen ?? "0");
  const [weight, setWeight] = useState(initialShield?.weight ?? "");
  const [value, setValue] = useState(initialShield?.value ?? "");
  const [selectedQualities, setSelectedQualities] = useState<string[]>(
    initialShield?.specialRules && initialShield.specialRules !== "—"
      ? initialShield.specialRules
          .split(",")
          .map((rule) => rule.trim())
          .filter(Boolean)
      : []
  );
  const [notes, setNotes] = useState(initialShield?.notes ?? "");
  const [rules, setRules] = useState(initialShield?.rules ?? "");
  const [itemNotes, setItemNotes] = useState(initialShield?.itemNotes ?? "");
  const [showDamageTypePicker, setShowDamageTypePicker] = useState(false);
  const [showAvailabilityPicker, setShowAvailabilityPicker] = useState(false);
  const qualityPicker = useWeaponQualityPicker(selectedQualities, setSelectedQualities);

  const canAdd =
    Boolean(name.trim()) &&
    Boolean(origin) &&
    Boolean(availability) &&
    Boolean(ap) &&
    Boolean(locations.trim()) &&
    isValidDiceInput(damageBase) &&
    Boolean(damagePlus) &&
    Boolean(pen) &&
    Boolean(weight.trim()) &&
    Boolean(value);

  const addShield = async () => {
    if (!canAdd || !origin) return;
    setSaving(true);
    try {
      await onAdd({
        id: initialShield?.id ?? crypto.randomUUID(),
        custom: true,
        name: name.trim(),
        ap: Number(ap),
        locations: locations.trim(),
        damage: formatDamageInput(damageBase, damagePlus, damageType),
        pen,
        specialRules: selectedQualities.length > 0 ? selectedQualities.join(", ") : undefined,
        notes: notes.trim() || undefined,
        rules: rules.trim() || undefined,
        itemNotes: itemNotes.trim() || undefined,
        weight: formatWeightInput(weight),
        value: formatMoneyInput(value),
        availability,
        source: origin,
        equipped: initialShield?.equipped,
        customLibraryId: initialShield?.customLibraryId,
        customLibraryVersionId: initialShield?.customLibraryVersionId,
      });
    } finally {
      setSaving(false);
    }
  };

  if (qualityPicker.showPicker) {
    return (
      <OptionPickerScreen
        title="Add Quality"
        options={qualityPicker.available}
        onSelect={qualityPicker.pickQuality}
        onClose={qualityPicker.closePicker}
      />
    );
  }
  if (showDamageTypePicker) {
    return (
      <OptionPickerScreen
        title="Damage Type"
        options={DAMAGE_TYPE_OPTIONS}
        selected={damageType}
        onSelect={(value) => {
          setDamageType(value as (typeof DAMAGE_TYPE_OPTIONS)[number]["value"]);
          setShowDamageTypePicker(false);
        }}
        onClose={() => setShowDamageTypePicker(false)}
      />
    );
  }
  if (showAvailabilityPicker) {
    return (
      <OptionPickerScreen
        title="Availability"
        options={STANDARD_AVAILABILITY_OPTIONS}
        selected={availability}
        onSelect={(value) => {
          setAvailability(value);
          setShowAvailabilityPicker(false);
        }}
        onClose={() => setShowAvailabilityPicker(false)}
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
      onSubmit={addShield}
      saving={saving}
    >
      <CustomFormSection title="Identity">
        <div className={uiTwoColumnGrid}>
          <div className="col-span-2">
            <FormLabel htmlFor="custom-shield-name" required>
              Name
            </FormLabel>
            <input
              id="custom-shield-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <div className="col-span-2">
            <FormLabel htmlFor="custom-shield-locations" required>
              Locations
            </FormLabel>
            <input
              id="custom-shield-locations"
              required
              value={locations}
              onChange={(event) => setLocations(event.target.value)}
              placeholder="Arm & Body"
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </div>
      </CustomFormSection>

      <CustomFormSection title="Origin">
        <OriginSelector name="custom-shield-origin" value={origin} onChange={setOrigin} hideLabel />
      </CustomFormSection>

      <CustomFormSection title="Combat">
        <div className={uiTwoColumnGrid}>
          <div>
            <FormLabel htmlFor="custom-shield-ap" required>
              AP
            </FormLabel>
            <input
              id="custom-shield-ap"
              required
              type="text"
              inputMode="numeric"
              value={ap}
              onChange={(event) => setAp(sanitizeNonNegativeIntegerInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <div>
            <FormLabel htmlFor="custom-shield-pen" required>
              Pen
            </FormLabel>
            <input
              id="custom-shield-pen"
              required
              type="text"
              inputMode="numeric"
              value={pen}
              onChange={(event) => setPen(sanitizeNonNegativeIntegerInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <fieldset aria-required="true" className="col-span-2">
            <FormLabel as="legend" required>
              Bash Damage
            </FormLabel>
            <div className={`${uiInputRowGrid} ${uiUnderLabel}`}>
              <input
                aria-label="Bash damage dice"
                required
                value={damageBase}
                onChange={(event) => setDamageBase(sanitizeDiceInput(event.target.value))}
                className={editableInputClass(true)}
                autoComplete="off"
              />
              <input
                aria-label="Bash damage bonus"
                required
                type="text"
                inputMode="numeric"
                value={damagePlus}
                onChange={(event) =>
                  setDamagePlus(sanitizeNonNegativeIntegerInput(event.target.value))
                }
                className={editableInputClass(true)}
                autoComplete="off"
              />
              <PickerField
                id="custom-shield-damage-type"
                ariaLabel="Bash damage type"
                value={DAMAGE_TYPE_OPTIONS.find((o) => o.value === damageType)?.label ?? damageType}
                placeholder="Choose damage type"
                required
                onClick={() => setShowDamageTypePicker(true)}
              />
            </div>
          </fieldset>
        </div>
      </CustomFormSection>

      <CustomFormSection title="Details">
        <div className={uiTwoColumnGrid}>
          <div>
            <FormLabel htmlFor="custom-shield-weight" required>
              Weight
            </FormLabel>
            <input
              id="custom-shield-weight"
              required
              type="text"
              inputMode="decimal"
              value={weight}
              onChange={(event) => setWeight(sanitizeWeightInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <div>
            <FormLabel htmlFor="custom-shield-cost" required>
              Cost
            </FormLabel>
            <input
              id="custom-shield-cost"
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
            id="custom-shield-availability"
            label="Availability"
            value={availability}
            placeholder="Choose availability"
            required
            onClick={() => setShowAvailabilityPicker(true)}
            className="col-span-2"
          />
        </div>
      </CustomFormSection>

      <CustomFormSection title="Description, Rules, & Qualities">
        <div className={uiTwoColumnGrid}>
          <WeaponQualitySelector
            selected={selectedQualities}
            pendingQuality={qualityPicker.pendingQuality}
            needsParameter={qualityPicker.needsParameter}
            parameterValue={qualityPicker.parameterValue}
            canConfirm={qualityPicker.canConfirm}
            onParameterValueChange={qualityPicker.setParameterValue}
            onOpenPicker={qualityPicker.openPicker}
            onConfirmPending={qualityPicker.confirmPending}
            onRemove={(q) => setSelectedQualities(selectedQualities.filter((s) => s !== q))}
          />
          <DescriptionAndRulesFields
            idPrefix="custom-shield"
            description={notes}
            onDescriptionChange={setNotes}
            rules={rules}
            onRulesChange={setRules}
            itemNotes={itemNotes}
            onItemNotesChange={setItemNotes}
          />
        </div>
      </CustomFormSection>
    </CustomFormShell>
  );
}
