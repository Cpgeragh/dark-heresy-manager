import { useWakeServer } from "../../../context/useServerWake";
import { CUSTOM_ITEM_FORM_JOBS } from "../../../context/wakeJobs";
import { useState } from "react";
import type { PsychicPower } from "../../../types/Character";
import {
  PSYCHIC_DISCIPLINES,
  type PsychicDiscipline,
} from "../../../data/reference/psychicReference";
import type { CustomItemOrigin } from "../../../constants/customItems";
import { Button } from "../../../ui/buttons/Button";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
import { Chip } from "../../../ui/chips/Chip";
import { OriginSelector } from "../../../ui/forms/OriginSelector";
import { FormLabel } from "../../../ui/forms/FormLabel";
import { ItemNotesField } from "../../../ui/forms/ItemNotesField";
import { PickerBody, PickerModal } from "../../../ui/pickers/PickerModal";
import {
  uiChipRow,
  uiInlineRow,
  uiTwoColumnGrid,
  uiOptionGrid,
  editableInputClass,
  editableTextareaClass,
  uiTextError,
  uiTextMeta,
  uiStackField,
  uiButtonRow,
} from "../../../ui/styles/editableStyles";
import { chipColours, colourToggleSelected } from "../../../ui/styles/colourTokens";
import { disciplineColours } from "./psychicStyles";
import { normalisePowerName } from "./psychicPowerHelpers";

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
    <PickerModal
      title={`${initialPower ? "Edit" : "Custom"} ${target === "minor" ? "Minor" : "Major"} Power`}
      query=""
      onQueryChange={() => undefined}
      onClose={initialPower ? onCancel : onBack}
      hideSearch
      isEmpty={false}
    >
      <PickerBody>
        <div className={uiStackField}>
          <FormLabel htmlFor="custom-power-name" required>
            Name
          </FormLabel>
          <input
            id="custom-power-name"
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Power name..."
            className={editableInputClass(true)}
            autoFocus
            autoComplete="off"
          />
          {nameExists && (
            <p className={`text-xs lg:text-sm ${uiTextError}`}>
              That power is already on this character.
            </p>
          )}
        </div>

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
                  selectedClassName={`${chipColours[disciplineColours[d] ?? disciplineColours.default]} font-semibold`}
                  className="text-xs lg:text-sm px-2.5 lg:px-3 py-1 lg:py-1.5"
                  onClick={() => setDiscipline(d)}
                >
                  {d}
                </ToggleButton>
              ))}
            </div>
          )}
        </fieldset>

        <div className={`${uiTwoColumnGrid}`}>
          <div className={uiStackField}>
            <FormLabel htmlFor="custom-power-pt" required>
              PT
            </FormLabel>
            <input
              id="custom-power-pt"
              required
              type="text"
              inputMode="numeric"
              value={threshold}
              onChange={(e) => handlePositiveIntegerChange(e.target.value, setThreshold)}
              placeholder="e.g. 8"
              className={editableInputClass(true) + " font-code"}
              autoComplete="off"
            />
          </div>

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
                  className="text-xs lg:text-sm px-2 lg:px-3 py-1 lg:py-1.5"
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
                className="text-xs lg:text-sm px-2 lg:px-3 py-1 lg:py-1.5"
                onClick={() => setRangeMode(mode as CustomRangeMode)}
              >
                {label}
              </ToggleButton>
            ))}
          </div>
          {(rangeMode === "meters" || rangeMode === "km-radius") && (
            <div className={`${uiInlineRow} pt-1`}>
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
                className={editableInputClass(true) + " font-code"}
                autoComplete="off"
              />
              <span className={uiTextMeta}>
                {rangeMode === "km-radius" ? "km radius" : "metres"}
              </span>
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
                  className="text-xs lg:text-sm px-2 lg:px-3 py-1 lg:py-1.5"
                  onClick={() => setSustained(value)}
                >
                  {value}
                </ToggleButton>
              ))}
            </div>
          </fieldset>

          <OriginSelector name="custom-power-origin" value={origin} onChange={setOrigin} />
        </div>

        <div className={uiStackField}>
          <FormLabel htmlFor="custom-power-description" supportingText="(optional)">
            Description
          </FormLabel>
          <textarea
            id="custom-power-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Rules text, notes, overbleed..."
            rows={4}
            className={editableTextareaClass(true)}
            autoComplete="off"
          />
        </div>

        <ItemNotesField
          idPrefix="custom-power"
          value={itemNotes}
          onChange={setItemNotes}
          className={uiStackField}
        />

        <div className={`${uiButtonRow} pt-1`}>
          <Button
            className="flex-1"
            onClick={handleAdd}
            disabled={!canAdd}
            loading={saving}
            loadingLabel="Saving"
          >
            {initialPower ? "Save Power" : "Add Power"}
          </Button>
          <Button variant="neutral" className="flex-1" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </PickerBody>
    </PickerModal>
  );
}
