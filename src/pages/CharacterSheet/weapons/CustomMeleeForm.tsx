// src/pages/CharacterSheet/weapons/CustomMeleeForm.tsx

import { useWakeServer } from "../../../context/useServerWake";
import { CUSTOM_ITEM_FORM_JOBS } from "../../../context/wakeJobs";
import { useRef, useState } from "react";
import type { MeleeWeapon, WeaponCraftsmanship } from "../../../types/Character";
import {
  editableInputClass,
  uiTwoColumnGrid,
  uiInputRowGrid,
  uiOptionGrid,
  uiStackField,
  uiUnderLabel,
} from "../../../ui/styles/editableStyles";
import { OptionPickerScreen } from "../../../ui/pickers/OptionPickerScreen";
import { formatWeightInput, sanitizeWeightInput } from "../../../ui/format/weightFormat";
import { formatMoneyInput, sanitizeMoneyInput } from "../../../ui/format/moneyFormat";
import { CRAFTSMANSHIP_OPTIONS, CRAFTSMANSHIP_STYLE } from "../../../ui/styles/craftsmanship";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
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
import {
  DAMAGE_TYPE_OPTIONS,
  formatDamageInput,
  isValidDiceInput,
  parseWeaponDamage,
  splitWeaponQualities,
} from "./weaponDamageFormatting";
import { useWeaponQualityPicker } from "./useWeaponQualityPicker";
import { WEAPON_TYPES, type WeaponType } from "../../../data/reference/weaponClassification";

const CUSTOM_MELEE_CLASS_OPTIONS = ["Melee", "Melee (Two-Handed)", "Melee / Thrown"] as const;

export function CustomMeleeForm({
  onAdd,
  onCancel,
  title = "Custom Melee Weapon",
  submitLabel = "Add",
  integrated = false,
  initialWeapon,
}: {
  onAdd: (w: MeleeWeapon) => void | Promise<void>;
  onCancel: () => void;
  title?: string;
  submitLabel?: string;
  integrated?: boolean;
  initialWeapon?: Partial<MeleeWeapon>;
}) {
  useWakeServer(CUSTOM_ITEM_FORM_JOBS);
  const formScrollPositionRef = useRef(0);
  const parsedDamage = parseWeaponDamage(initialWeapon?.damage, "R");
  const [name, setName] = useState(initialWeapon?.name ?? "");
  const [weaponClass, setWeaponClass] = useState(initialWeapon?.class ?? "");
  const [weaponType, setWeaponType] = useState<"" | WeaponType>(initialWeapon?.type ?? "");
  const [craftsmanship, setCraftsmanship] = useState<"" | WeaponCraftsmanship>(
    initialWeapon?.craftsmanship ?? ""
  );
  const [origin, setOrigin] = useState<"" | CustomItemOrigin>(
    initialWeapon?.source === "Custom" || initialWeapon?.source === "2nd Ed"
      ? initialWeapon.source
      : ""
  );
  const [damageBase, setDamageBase] = useState(parsedDamage.base);
  const [damagePlus, setDamagePlus] = useState(parsedDamage.plus);
  const [damageType, setDamageType] = useState<(typeof DAMAGE_TYPE_OPTIONS)[number]["value"]>(
    parsedDamage.type
  );
  const [pen, setPen] = useState(initialWeapon?.pen ?? "");
  const [weight, setWeight] = useState(initialWeapon?.weight ?? "");
  const [value, setValue] = useState(initialWeapon?.value ?? "");
  const [availability, setAvailability] = useState(initialWeapon?.availability ?? "");
  const [selectedQualities, setSelectedQualities] = useState<string[]>(
    splitWeaponQualities(initialWeapon?.specialRules)
  );
  const [description, setDescription] = useState(initialWeapon?.description ?? "");
  const [rules, setRules] = useState(initialWeapon?.rules ?? "");
  const [itemNotes, setItemNotes] = useState(initialWeapon?.itemNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showDamageTypePicker, setShowDamageTypePicker] = useState(false);
  const [showAvailabilityPicker, setShowAvailabilityPicker] = useState(false);
  const qualityPicker = useWeaponQualityPicker(selectedQualities, setSelectedQualities);

  const canAdd =
    Boolean(name.trim()) &&
    Boolean(weaponClass) &&
    Boolean(weaponType) &&
    Boolean(craftsmanship) &&
    Boolean(origin) &&
    isValidDiceInput(damageBase) &&
    Boolean(damagePlus) &&
    Boolean(pen) &&
    Boolean(weight.trim()) &&
    Boolean(value) &&
    Boolean(availability);

  const addWeapon = async () => {
    if (!canAdd || !craftsmanship || !origin) return;
    setSaving(true);
    try {
      await onAdd({
        id: initialWeapon?.id ?? crypto.randomUUID(),
        custom: true,
        name: name.trim(),
        class: weaponClass,
        type: weaponType || undefined,
        craftsmanship,
        source: origin,
        damage: formatDamageInput(damageBase, damagePlus, damageType),
        pen,
        weight: formatWeightInput(weight),
        value: formatMoneyInput(value),
        availability,
        specialRules: selectedQualities.length > 0 ? selectedQualities.join(", ") : undefined,
        description: description.trim() || undefined,
        rules: rules.trim() || undefined,
        itemNotes: itemNotes.trim() || undefined,
        integrated: initialWeapon?.integrated ?? integrated,
        quantity:
          initialWeapon?.quantity ?? (weaponClass.toLowerCase().includes("thrown") ? 1 : undefined),
        customLibraryId: initialWeapon?.customLibraryId,
        customLibraryVersionId: initialWeapon?.customLibraryVersionId,
        equipped: initialWeapon?.equipped,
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
  if (showClassPicker) {
    return (
      <OptionPickerScreen
        title="Class"
        options={CUSTOM_MELEE_CLASS_OPTIONS}
        selected={weaponClass}
        onSelect={(value) => {
          setWeaponClass(value);
          setShowClassPicker(false);
        }}
        onClose={() => setShowClassPicker(false)}
      />
    );
  }
  if (showTypePicker) {
    return (
      <OptionPickerScreen
        title="Weapon Type"
        options={WEAPON_TYPES}
        selected={weaponType}
        onSelect={(value) => {
          setWeaponType(value as WeaponType);
          setShowTypePicker(false);
        }}
        onClose={() => setShowTypePicker(false)}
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
      onSubmit={addWeapon}
      saving={saving}
    >
      <CustomFormSection title="Identity">
        <div className={uiTwoColumnGrid}>
          <div className="col-span-2">
            <FormLabel htmlFor="custom-melee-name" required>
              Name
            </FormLabel>
            <input
              id="custom-melee-name"
              required
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>

          <PickerField
            id="custom-melee-class"
            label="Class"
            value={weaponClass}
            placeholder="Choose class"
            required
            onClick={() => setShowClassPicker(true)}
          />
          <PickerField
            id="custom-melee-type"
            label="Type"
            value={weaponType}
            placeholder="Choose type"
            required
            onClick={() => setShowTypePicker(true)}
          />
        </div>
      </CustomFormSection>

      <CustomFormSection title="Craftsmanship & Origin">
        <fieldset aria-required="true" className={uiStackField}>
          <FormLabel as="legend" required>
            Craftsmanship
          </FormLabel>
          <div className={`${uiOptionGrid} grid-cols-4`}>
            {CRAFTSMANSHIP_OPTIONS.map((option) => (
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
        <OriginSelector name="custom-melee-origin" value={origin} onChange={setOrigin} />
      </CustomFormSection>

      <CustomFormSection title="Combat">
        <div className={uiTwoColumnGrid}>
          <fieldset aria-required="true" className="col-span-2">
            <FormLabel as="legend" required>
              Damage
            </FormLabel>
            <div className={`${uiInputRowGrid} ${uiUnderLabel}`}>
              <input
                aria-label="Damage dice"
                required
                type="text"
                value={damageBase}
                onChange={(event) => setDamageBase(sanitizeDiceInput(event.target.value))}
                placeholder="1d10"
                className={editableInputClass(true)}
                autoComplete="off"
              />
              <input
                aria-label="Damage bonus"
                required
                type="text"
                inputMode="numeric"
                value={damagePlus}
                onChange={(event) =>
                  setDamagePlus(sanitizeNonNegativeIntegerInput(event.target.value))
                }
                placeholder="Plus"
                className={editableInputClass(true)}
                autoComplete="off"
              />
              <PickerField
                id="custom-melee-damage-type"
                ariaLabel="Damage type"
                value={DAMAGE_TYPE_OPTIONS.find((o) => o.value === damageType)?.label ?? damageType}
                placeholder="Choose damage type"
                required
                onClick={() => setShowDamageTypePicker(true)}
              />
            </div>
          </fieldset>

          <div className="col-span-2">
            <FormLabel htmlFor="custom-melee-pen" required>
              Pen
            </FormLabel>
            <input
              id="custom-melee-pen"
              required
              type="text"
              inputMode="numeric"
              value={pen}
              onChange={(event) => setPen(sanitizeNonNegativeIntegerInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </div>
      </CustomFormSection>

      <CustomFormSection title="Details">
        <div className={uiTwoColumnGrid}>
          <div>
            <FormLabel htmlFor="custom-melee-weight" required>
              Weight
            </FormLabel>
            <input
              id="custom-melee-weight"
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
            <FormLabel htmlFor="custom-melee-cost" required>
              Cost
            </FormLabel>
            <input
              id="custom-melee-cost"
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
            id="custom-melee-availability"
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
            idPrefix="custom-melee"
            description={description}
            onDescriptionChange={setDescription}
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
