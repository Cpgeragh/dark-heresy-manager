// src/pages/CharacterSheet/weapons/CustomRangedForm.tsx

import { useWakeServer } from "../../../context/useServerWake";
import { CUSTOM_ITEM_FORM_JOBS } from "../../../context/wakeJobs";
import { useRef, useState } from "react";
import type { RangedWeapon, WeaponCraftsmanship } from "../../../types/Character";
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
import { colourToggleSelected } from "../../../ui/styles/colourTokens";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
import { CustomFormSection } from "../../../ui/forms/CustomFormSection";
import { DescriptionAndRulesFields } from "../../../ui/forms/DescriptionAndRulesFields";
import { CustomFormShell } from "../../../ui/forms/CustomFormShell";
import { OriginSelector } from "../../../ui/forms/OriginSelector";
import type { CustomItemOrigin } from "../../../constants/customItems";
import { PickerField } from "../../../ui/pickers/PickerField";
import { FormLabel } from "../../../ui/forms/FormLabel";
import { STANDARD_AVAILABILITY_OPTIONS } from "../../../constants/availability";
import {
  sanitizeDiceInput,
  sanitizeNonNegativeIntegerInput,
  sanitizePositiveIntegerInput,
} from "../../../utils/formInput";
import { WeaponQualitySelector } from "./weaponShared";
import {
  DAMAGE_TYPE_OPTIONS,
  formatDamageInput,
  isValidDiceInput,
  parseWeaponDamage,
  splitWeaponQualities,
} from "./weaponDamageFormatting";
import { useWeaponQualityPicker } from "./useWeaponQualityPicker";
import { CUSTOM_AMMO_FAMILY_OPTIONS, type AmmoTrackingMode } from "./weaponHelpers";
import { WEAPON_TYPES, type WeaponType } from "../../../data/reference/weaponClassification";

const CUSTOM_RANGED_CLASS_OPTIONS = ["Pistol", "Basic", "Heavy", "Thrown"] as const;
const RELOAD_TYPE_OPTIONS = ["Half", "Full", "Round", "Special", "—"] as const;

function stripMeters(value?: string): string {
  return value?.replace(/\s*m$/i, "").trim() ?? "";
}

function parseRofInput(value?: string) {
  const [single = "S", semi = "", full = ""] = (value ?? "S/-/-").split("/");
  return {
    singleShot: single.trim().toUpperCase() === "S",
    semiAuto: semi.trim().replace(/[^\d]/g, ""),
    fullAuto: full.trim().replace(/[^\d]/g, ""),
  };
}

function parseReloadInput(value?: string) {
  if (!value) return { amount: "", type: "" };
  if (value === "Special" || value === "-") {
    return { amount: "", type: value === "-" ? "—" : value };
  }

  const match = value.match(/^(\d+)\s+(.+)$/);
  return {
    amount: match?.[1] ?? "",
    type: match?.[2] ?? value,
  };
}

export function CustomRangedForm({
  onAdd,
  onCancel,
  title = "Custom Ranged Weapon",
  submitLabel = "Add",
  integrated = false,
  initialWeapon,
}: {
  onAdd: (w: RangedWeapon) => void | Promise<void>;
  onCancel: () => void;
  title?: string;
  submitLabel?: string;
  integrated?: boolean;
  initialWeapon?: Partial<RangedWeapon>;
}) {
  useWakeServer(CUSTOM_ITEM_FORM_JOBS);
  const formScrollPositionRef = useRef(0);
  const parsedDamage = parseWeaponDamage(initialWeapon?.damage, "I");
  const parsedReload = parseReloadInput(initialWeapon?.rld);
  const parsedRof = parseRofInput(initialWeapon?.rof);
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
  const [rangeMeters, setRangeMeters] = useState(stripMeters(initialWeapon?.range));
  const [ammoType, setAmmoType] = useState(initialWeapon?.ammoType ?? "");
  const [singleShot, setSingleShot] = useState(parsedRof.singleShot);
  const [semiAuto, setSemiAuto] = useState(parsedRof.semiAuto);
  const [fullAuto, setFullAuto] = useState(parsedRof.fullAuto);
  const [damageBase, setDamageBase] = useState(parsedDamage.base);
  const [damagePlus, setDamagePlus] = useState(parsedDamage.plus);
  const [damageType, setDamageType] = useState<(typeof DAMAGE_TYPE_OPTIONS)[number]["value"]>(
    parsedDamage.type
  );
  const [pen, setPen] = useState(initialWeapon?.pen ?? "");
  const [clip, setClip] = useState(initialWeapon?.clip ?? "");
  const [reloadAmount, setReloadAmount] = useState(parsedReload.amount);
  const [reloadType, setReloadType] = useState(parsedReload.type);
  const [ammoTracking, setAmmoTracking] = useState<"" | AmmoTrackingMode>(
    initialWeapon?.ammoTracking ?? ""
  );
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
  const [showAmmoFamilyPicker, setShowAmmoFamilyPicker] = useState(false);
  const [showDamageTypePicker, setShowDamageTypePicker] = useState(false);
  const [showReloadTypePicker, setShowReloadTypePicker] = useState(false);
  const [showAmmoTrackingPicker, setShowAmmoTrackingPicker] = useState(false);
  const [showAvailabilityPicker, setShowAvailabilityPicker] = useState(false);
  const qualityPicker = useWeaponQualityPicker(selectedQualities, setSelectedQualities);

  const rof = `${singleShot ? "S" : "–"}/${semiAuto || "–"}/${fullAuto || "–"}`;
  const rld =
    reloadType === "Special" || reloadType === "—"
      ? reloadType
      : reloadAmount
        ? `${reloadAmount} ${reloadType}`
        : reloadType;
  const canAdd =
    Boolean(name.trim()) &&
    Boolean(weaponClass) &&
    Boolean(weaponType) &&
    Boolean(craftsmanship) &&
    Boolean(origin) &&
    Boolean(rangeMeters) &&
    Boolean(ammoType) &&
    (singleShot || Boolean(semiAuto) || Boolean(fullAuto)) &&
    isValidDiceInput(damageBase) &&
    Boolean(damagePlus) &&
    Boolean(pen) &&
    Boolean(clip) &&
    Boolean(reloadType) &&
    Boolean(ammoTracking) &&
    Boolean(weight.trim()) &&
    Boolean(value) &&
    Boolean(availability);

  const addWeapon = async () => {
    if (!canAdd || !ammoTracking || !craftsmanship || !origin) return;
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
        range: `${rangeMeters}m`,
        ammoType,
        rof,
        damage: formatDamageInput(damageBase, damagePlus, damageType),
        pen,
        clip,
        rld,
        ammoTracking,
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
        options={CUSTOM_RANGED_CLASS_OPTIONS}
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
  if (showAmmoFamilyPicker) {
    return (
      <OptionPickerScreen
        title="Ammo Family"
        options={CUSTOM_AMMO_FAMILY_OPTIONS.map((option) => ({
          value: option.ammoType,
          label: option.label,
        }))}
        selected={ammoType}
        onSelect={(value) => {
          setAmmoType(value);
          setShowAmmoFamilyPicker(false);
        }}
        onClose={() => setShowAmmoFamilyPicker(false)}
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
  if (showReloadTypePicker) {
    return (
      <OptionPickerScreen
        title="Reload"
        options={RELOAD_TYPE_OPTIONS}
        selected={reloadType}
        onSelect={(value) => {
          setReloadType(value);
          if (value === "Special" || value === "—") {
            setReloadAmount("");
          }
          setShowReloadTypePicker(false);
        }}
        onClose={() => setShowReloadTypePicker(false)}
      />
    );
  }
  if (showAmmoTrackingPicker) {
    return (
      <OptionPickerScreen
        title="Ammo Tracking"
        options={[
          { value: "clip", label: "Clips + rounds" },
          { value: "loose", label: "Rounds only" },
        ]}
        selected={ammoTracking}
        onSelect={(value) => {
          setAmmoTracking(value as AmmoTrackingMode);
          setShowAmmoTrackingPicker(false);
        }}
        onClose={() => setShowAmmoTrackingPicker(false)}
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
            <FormLabel htmlFor="custom-ranged-name" required>
              Name
            </FormLabel>
            <input
              id="custom-ranged-name"
              required
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
          <PickerField
            id="custom-ranged-class"
            label="Class"
            value={weaponClass}
            placeholder="Choose class"
            required
            onClick={() => setShowClassPicker(true)}
          />
          <PickerField
            id="custom-ranged-type"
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
        <OriginSelector name="custom-ranged-origin" value={origin} onChange={setOrigin} />
      </CustomFormSection>

      <CustomFormSection title="Combat">
        <div className={uiTwoColumnGrid}>
          <div>
            <FormLabel htmlFor="custom-ranged-range" required>
              Range (m)
            </FormLabel>
            <input
              id="custom-ranged-range"
              required
              type="text"
              inputMode="numeric"
              value={rangeMeters}
              onChange={(event) => setRangeMeters(sanitizePositiveIntegerInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>

          <PickerField
            id="custom-ranged-ammo-family"
            label="Ammo Family"
            value={CUSTOM_AMMO_FAMILY_OPTIONS.find((o) => o.ammoType === ammoType)?.label}
            placeholder="Choose ammo family"
            required
            onClick={() => setShowAmmoFamilyPicker(true)}
          />

          <fieldset aria-required="true" className="col-span-2">
            <FormLabel as="legend" required>
              Rate of Fire
            </FormLabel>
            <div className={`${uiOptionGrid} grid-cols-3 ${uiUnderLabel}`}>
              <ToggleButton
                selected={singleShot}
                selectedClassName={colourToggleSelected.slate}
                className="px-2 py-1 text-sm lg:text-base font-medium"
                onClick={() => setSingleShot((value) => !value)}
              >
                Single
              </ToggleButton>
              <input
                aria-label="Semi-auto rate"
                type="text"
                inputMode="numeric"
                value={semiAuto}
                onChange={(event) => setSemiAuto(sanitizePositiveIntegerInput(event.target.value))}
                placeholder="Semi"
                className={editableInputClass(true)}
                autoComplete="off"
              />
              <input
                aria-label="Full-auto rate"
                type="text"
                inputMode="numeric"
                value={fullAuto}
                onChange={(event) => setFullAuto(sanitizePositiveIntegerInput(event.target.value))}
                placeholder="Full"
                className={editableInputClass(true)}
                autoComplete="off"
              />
            </div>
          </fieldset>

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
                id="custom-ranged-damage-type"
                ariaLabel="Damage type"
                value={DAMAGE_TYPE_OPTIONS.find((o) => o.value === damageType)?.label ?? damageType}
                placeholder="Choose damage type"
                required
                onClick={() => setShowDamageTypePicker(true)}
              />
            </div>
          </fieldset>

          <div>
            <FormLabel htmlFor="custom-ranged-pen" required>
              Pen
            </FormLabel>
            <input
              id="custom-ranged-pen"
              required
              type="text"
              inputMode="numeric"
              value={pen}
              onChange={(event) => setPen(sanitizeNonNegativeIntegerInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>

          <div>
            <FormLabel htmlFor="custom-ranged-clip" required>
              Clip
            </FormLabel>
            <input
              id="custom-ranged-clip"
              required
              type="text"
              inputMode="numeric"
              value={clip}
              onChange={(event) => setClip(sanitizeNonNegativeIntegerInput(event.target.value))}
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>

          <fieldset aria-required="true" className="col-span-2">
            <FormLabel as="legend" required>
              Reload
            </FormLabel>
            <div className={`${uiTwoColumnGrid} ${uiUnderLabel}`}>
              <input
                aria-label="Reload amount"
                type="text"
                inputMode="numeric"
                value={reloadAmount}
                onChange={(event) =>
                  setReloadAmount(sanitizePositiveIntegerInput(event.target.value))
                }
                placeholder="Amount"
                disabled={reloadType === "Special" || reloadType === "—"}
                className={editableInputClass(reloadType !== "Special" && reloadType !== "—")}
                autoComplete="off"
              />
              <PickerField
                id="custom-ranged-reload-type"
                ariaLabel="Reload type"
                value={reloadType}
                placeholder="Choose reload"
                required
                onClick={() => setShowReloadTypePicker(true)}
              />
            </div>
          </fieldset>

          <PickerField
            id="custom-ranged-ammo-tracking"
            label="Ammo Tracking"
            value={
              ammoTracking === "clip"
                ? "Clips + rounds"
                : ammoTracking === "loose"
                  ? "Rounds only"
                  : ""
            }
            placeholder="Choose tracking"
            required
            onClick={() => setShowAmmoTrackingPicker(true)}
            className="col-span-2"
          />
        </div>
      </CustomFormSection>

      <CustomFormSection title="Details">
        <div className={uiTwoColumnGrid}>
          <div>
            <FormLabel htmlFor="custom-ranged-weight" required>
              Weight
            </FormLabel>
            <input
              id="custom-ranged-weight"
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
            <FormLabel htmlFor="custom-ranged-cost" required>
              Cost
            </FormLabel>
            <input
              id="custom-ranged-cost"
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
            id="custom-ranged-availability"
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
            idPrefix="custom-ranged"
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
