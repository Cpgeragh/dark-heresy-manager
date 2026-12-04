// src/pages/CharacterSheet/GenderPicker.tsx

import { useState } from "react";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { Button } from "../../ui/buttons/Button";
import { editableInputClass, uiButtonRow, uiUnderLabel } from "../../ui/styles/editableStyles";
import { PickerBody, PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { FormLabel } from "../../ui/forms/FormLabel";

const GENDER_OPTIONS = ["Male", "Female", "Other"] as const;

function isCustomGender(value?: string): value is string {
  return !!value && value !== "Male" && value !== "Female";
}

export function GenderPicker({
  selected,
  onSelect,
  onClose,
}: {
  selected?: string;
  onSelect: (gender: string) => void;
  onClose: () => void;
}) {
  const [naming, setNaming] = useState(false);
  const [customName, setCustomName] = useState(isCustomGender(selected) ? selected : "");

  if (naming) {
    return (
      <PickerModal
        title="Other"
        query=""
        onQueryChange={() => undefined}
        onClose={() => setNaming(false)}
        hideSearch
        isEmpty={false}
        footer={
          <div className={uiButtonRow}>
            <Button variant="neutral" size="sm" onClick={() => setNaming(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              type="button"
              onClick={() => onSelect(customName.trim() || "Other")}
              className="flex-1"
            >
              Use This
            </Button>
          </div>
        }
      >
        <PickerBody>
          <div>
            <FormLabel htmlFor="gender-custom-name">Rename</FormLabel>
            <input
              id="gender-custom-name"
              type="text"
              autoFocus
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Leave blank to use 'Other'"
              className={`${editableInputClass(true)} ${uiUnderLabel}`}
              autoComplete="off"
            />
          </div>
        </PickerBody>
      </PickerModal>
    );
  }

  return (
    <PickerModal
      title="Gender"
      query=""
      onQueryChange={() => undefined}
      onClose={onClose}
      hideSearch
      isEmpty={false}
    >
      <PickerList>
        {GENDER_OPTIONS.map((option) => {
          const rowSelected = option === "Other" ? isCustomGender(selected) : selected === option;
          return (
            <PickerCard
              key={option}
              name={option}
              selected={rowSelected}
              onSelect={() => (option === "Other" ? setNaming(true) : onSelect(option))}
            />
          );
        })}
      </PickerList>
    </PickerModal>
  );
}
