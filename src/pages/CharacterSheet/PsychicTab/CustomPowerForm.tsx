import { useWakeServer } from "../../../context/useServerWake";
import { CUSTOM_ITEM_FORM_JOBS } from "../../../context/wakeJobs";
import { useState } from "react";
import type { PsychicPower } from "../../../types/Character";
import {
  PSYCHIC_DISCIPLINES,
  type PsychicDiscipline,
} from "../../../data/reference/psychicReference";
import type { CustomItemOrigin } from "../../../constants/customItems";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
import { Chip } from "../../../ui/chips/Chip";
import { OriginSelector } from "../../../ui/forms/OriginSelector";
import { FormLabel } from "../../../ui/forms/FormLabel";
import { ItemNotesField } from "../../../ui/forms/ItemNotesField";
import { CustomFormShell } from "../../../ui/forms/CustomFormShell";
import { FormField } from "../../../components/FormField";
import {
  uiChipRow,
  uiInlineRow,
  uiTwoColumnGrid,
  uiOptionGrid,
  editableInputClass,
  uiTextMeta,
  uiStackField,
} from "../../../ui/styles/editableStyles";
import { chipColours, colourToggleSelected } from "../../../ui/styles/colourTokens";
import { disciplineColours } from "./psychicStyles";
import { normalisePowerName } from "./psychicPowerHelpers";
import {} from "../../../ui/styles/textSizeStyles";
import { uiWeightStrong } from "../../../ui/styles/typographyStyles";
import { uiRowBelowFields } from "../../../ui/styles/paddingStyles";

type PowerGroup = "minor" | "major";
type CustomRangeMode = "meters" | "km-radius" | "you" | "unlimited";

function rangeToFormValue(range?: string): { mode: CustomRangeMode; value: string } {
  if (range === "You") return { mode: "you", value: "" };
  if (range === "Unlimited") return { mode: "unlimited", value: "" };

  const kmMatch = range?.match(/^([1-9]\d*(?:\.\d)?) km radius$/);
  if (kmMatch) return { mode: "km-radius", value: kmMatch[1] };

  const metresMatch = range?.match(/^([1-9]\d*)m$/);
  if (metresMatch) return { mode: "meters", value: metresMatch[1] };

  return { mode: "meters", value: "" };
}

export function CustomPowerForm({
  target,
  existingNames,
  initialPower,
  onAdd,
  onBack,
  onCancel,
  requiredDiscipline,
}: {
  target: PowerGroup;
  existingNames: Set<string>;
  initialPower?: PsychicPower;
  onAdd: (power: PsychicPower) => void | Promise<void>;
  onBack: () => void;
  onCancel: () => void;
  requiredDiscipline?: string;
}) {
  useWakeServer(CUSTOM_ITEM_FORM_JOBS);
  const majorDisciplines = PSYCHIC_DISCIPLINES.filter((d) => d !== "Minor");
  const initialRange = rangeToFormValue(initialPower?.range);
  const [name, setName] = useState(initialPower?.name ?? "");
  const [description, setDescription] = useState(initialPower?.description ?? "");
  const [itemNotes, setItemNotes] = useState(initialPower?.itemNotes ?? "");
  const [discipline, setDiscipline] = useState<PsychicDiscipline | "">(
    target === "minor"
      ? "Minor"
      : ((requiredDiscipline as PsychicDiscipline | undefined) ??
          (initialPower?.discipline as PsychicDiscipline | undefined) ??
          "")
  );
  const [threshold, setThreshold] = useState(initialPower?.threshold ?? "");
  const [focusTime, setFocusTime] = useState<"" | "Half Action" | "Full Action">(
    initialPower?.focusTime === "Half Action" || initialPower?.focusTime === "Full Action"
      ? initialPower.focusTime
      : ""
  );
  const [rangeMode, setRangeMode] = useState<CustomRangeMode>(initialRange.mode);
  const [rangeValue, setRangeValue] = useState(initialRange.value);
  const [sustained, setSustained] = useState<"" | "Yes" | "No">(
    initialPower?.sustained === "Yes" || initialPower?.sustained === "No"
      ? initialPower.sustained
      : ""
  );
  const [origin, setOrigin] = useState<"" | CustomItemOrigin>(
    initialPower?.origin === "2nd Ed" ? "2nd Ed" : initialPower ? "Custom" : ""
  );
  const [saving, setSaving] = useState(false);

  const trimmedName = name.trim();
  const initialName = initialPower?.name.trim() ?? "";
  const nameKey = normalisePowerName(trimmedName);
  const initialNameKey = normalisePowerName(initialName);
  const nameExists = nameKey !== initialNameKey && existingNames.has(nameKey);
  const thresholdIsValid = /^[1-9]\d*$/.test(threshold);
  const metresRangeIsValid = /^[1-9]\d*$/.test(rangeValue);
  const kmRangeIsValid = /^[1-9]\d*(?:\.\d)?$/.test(rangeValue);
  const rangeValueIsValid =
    rangeMode === "you" ||
    rangeMode === "unlimited" ||
    (rangeMode === "km-radius" ? kmRangeIsValid : metresRangeIsValid);
  const canAdd =
    !!trimmedName &&
    !nameExists &&
    !!discipline &&
    thresholdIsValid &&
    !!focusTime &&
    rangeValueIsValid &&
    !!sustained &&
    !!origin;

  function handlePositiveIntegerChange(value: string, setter: (next: string) => void) {
    if (value === "" || /^[1-9]\d*$/.test(value)) setter(value);
  }

  function handlePositiveKmChange(value: string) {
    if (value === "" || /^[1-9]\d*(?:\.\d?)?$/.test(value)) setRangeValue(value);
  }

  function formatRange() {
    if (rangeMode === "you") return "You";
    if (rangeMode === "unlimited") return "Unlimited";
    if (rangeMode === "km-radius") return `${rangeValue} km radius`;
    return `${rangeValue}m`;
  }

  async function handleAdd() {
    if (!canAdd || saving) return;
    setSaving(true);
    try {
      await onAdd({
        id: initialPower?.id ?? crypto.randomUUID(),
        name: trimmedName,
        discipline,
        threshold,
        focusTime,
        range: formatRange(),
        sustained,
        origin: origin as CustomItemOrigin,
        description: description.trim() || undefined,
        itemNotes: itemNotes.trim() || undefined,
        isMinor: target === "minor",
        custom: true,
        known: initialPower?.known ?? true,
        talentEntryUid: initialPower?.talentEntryUid,
        psyRatingTalentEntryUid: initialPower?.psyRatingTalentEntryUid,
        customLibraryId: initialPower?.customLibraryId,
        customLibraryVersionId: initialPower?.customLibraryVersionId,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <CustomFormShell
      title={`${initialPower ? "Edit" : "Custom"} ${target === "minor" ? "Minor" : "Major"} Power`}
      onClose={initialPower ? onCancel : onBack}
      onCancel={onCancel}
      canSubmit={canAdd}
      submitLabel={initialPower ? "Save Power" : "Add Power"}
      onSubmit={handleAdd}
      saving={saving}
    >
      <FormField
        id="custom-power-name"
        label="Name"
        required
        value={name}
        onChange={setName}
        placeholder="Power name..."
        autoFocus
        error={nameExists ? "That power is already on this character." : undefined}
      />

      <fieldset aria-required="true" className={uiStackField}>
        <FormLabel as="legend" required>
          Discipline
        </FormLabel>
        {target === "minor" || requiredDiscipline ? (
          <Chip
            colour={
              disciplineColours[target === "minor" ? "Minor" : (requiredDiscipline ?? "")] ??
              disciplineColours.default
            }
            className="w-fit"
          >
            {target === "minor" ? "Minor" : requiredDiscipline}
          </Chip>
        ) : (
          <div className={`${uiChipRow}`}>
            {majorDisciplines.map((d) => (
              <ToggleButton
                key={d}
                selected={discipline === d}
                selectedClassName={`${chipColours[disciplineColours[d] ?? disciplineColours.default]} ${uiWeightStrong}`}
                size="sm"
                onClick={() => setDiscipline(d)}
              >
                {d}
              </ToggleButton>
            ))}
          </div>
        )}
      </fieldset>

      <div className={`${uiTwoColumnGrid}`}>
        <FormField
          id="custom-power-pt"
          label="PT"
          inputMode="numeric"
          required
          value={threshold}
          onChange={(value) => handlePositiveIntegerChange(value, setThreshold)}
          placeholder="e.g. 8"
        />

        <fieldset aria-required="true" className={uiStackField}>
          <FormLabel as="legend" required>
            Action
          </FormLabel>
          <div className={`${uiOptionGrid} grid-cols-2`}>
            {(["Half Action", "Full Action"] as const).map((action) => (
              <ToggleButton
                key={action}
                selected={focusTime === action}
                selectedClassName={colourToggleSelected.red}
                size="sm"
                onClick={() => setFocusTime(action)}
              >
                {action.replace(" Action", "")}
              </ToggleButton>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset aria-required="true" className={uiStackField}>
        <FormLabel as="legend" required>
          Range
        </FormLabel>
        <div className={`${uiOptionGrid} grid-cols-2 sm:grid-cols-4`}>
          {[
            ["meters", "Metres"],
            ["km-radius", "km radius"],
            ["you", "You"],
            ["unlimited", "Unlimited"],
          ].map(([mode, label]) => (
            <ToggleButton
              key={mode}
              selected={rangeMode === mode}
              selectedClassName={colourToggleSelected.red}
              size="sm"
              onClick={() => setRangeMode(mode as CustomRangeMode)}
            >
              {label}
            </ToggleButton>
          ))}
        </div>
        {(rangeMode === "meters" || rangeMode === "km-radius") && (
          <div className={`${uiInlineRow} ${uiRowBelowFields}`}>
            <input
              type="text"
              inputMode={rangeMode === "km-radius" ? "decimal" : "numeric"}
              value={rangeValue}
              onChange={(e) =>
                rangeMode === "km-radius"
                  ? handlePositiveKmChange(e.target.value)
                  : handlePositiveIntegerChange(e.target.value, setRangeValue)
              }
              placeholder={rangeMode === "km-radius" ? "e.g. 1.5" : "e.g. 10"}
              className={editableInputClass(true)}
              autoComplete="off"
            />
            <span className={uiTextMeta}>{rangeMode === "km-radius" ? "km radius" : "metres"}</span>
          </div>
        )}
      </fieldset>

      <div className={`${uiTwoColumnGrid}`}>
        <fieldset aria-required="true" className={uiStackField}>
          <FormLabel as="legend" required>
            Sustained
          </FormLabel>
          <div className={`${uiOptionGrid} grid-cols-2`}>
            {(["Yes", "No"] as const).map((value) => (
              <ToggleButton
                key={value}
                selected={sustained === value}
                selectedClassName={colourToggleSelected.red}
                size="sm"
                onClick={() => setSustained(value)}
              >
                {value}
              </ToggleButton>
            ))}
          </div>
        </fieldset>

        <OriginSelector name="custom-power-origin" value={origin} onChange={setOrigin} />
      </div>

      <FormField
        id="custom-power-description"
        label="Description"
        supportingText="(optional)"
        type="textarea"
        rows={4}
        value={description}
        onChange={setDescription}
        placeholder="Rules text, notes, overbleed..."
      />

      <ItemNotesField
        idPrefix="custom-power"
        value={itemNotes}
        onChange={setItemNotes}
        className={uiStackField}
      />
    </CustomFormShell>
  );
}
