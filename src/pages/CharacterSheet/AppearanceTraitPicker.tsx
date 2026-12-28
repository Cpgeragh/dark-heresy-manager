// src/pages/CharacterSheet/AppearanceTraitPicker.tsx

import { useState } from "react";
import { APPEARANCE_OTHER } from "../../data/reference/appearanceData";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { AppearanceValueForm } from "./AppearanceValueForm";

const ANY_SUFFIX = " (any)";

function qualifierOf(base: string, value?: string): string {
  const prefix = `${base} (`;
  if (!value || !value.startsWith(prefix) || !value.endsWith(")")) return "";
  return value.slice(prefix.length, -1);
}

export function AppearanceTraitPicker({
  title,
  options,
  alphabetical = true,
  selected,
  onSelect,
  onClose,
}: {
  title: string;
  options: readonly string[];
  alphabetical?: boolean;
  selected?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const selectedPreset = options.find(
    (option) =>
      option === selected ||
      (option.endsWith(ANY_SUFFIX) && qualifierOf(option.slice(0, -ANY_SUFFIX.length), selected))
  );
  const selectedOption = selectedPreset ?? (selected ? APPEARANCE_OTHER : undefined);
  const [editing, setEditing] = useState<string | null>(null);
  const [customName, setCustomName] = useState(
    selectedOption === APPEARANCE_OTHER ? (selected ?? "") : ""
  );
  const [qualifier, setQualifier] = useState("");

  if (editing) {
    const isOther = editing === APPEARANCE_OTHER;
    return (
      <AppearanceValueForm
        qualifierFor={isOther ? undefined : editing.slice(0, -ANY_SUFFIX.length)}
        value={isOther ? customName : qualifier}
        onChange={isOther ? setCustomName : setQualifier}
        onSelect={onSelect}
        onClose={() => setEditing(null)}
      />
    );
  }

  const presets = alphabetical ? [...options].sort((a, b) => a.localeCompare(b)) : options;

  return (
    <PickerModal
      title={title}
      query=""
      onQueryChange={() => undefined}
      onClose={onClose}
      hideSearch
      isEmpty={false}
    >
      <PickerList>
        {presets.map((option) => (
          <PickerCard
            key={option}
            name={option}
            selected={selectedOption === option}
            onSelect={() => {
              if (!option.endsWith(ANY_SUFFIX)) {
                onSelect(option);
                return;
              }
              setQualifier(qualifierOf(option.slice(0, -ANY_SUFFIX.length), selected));
              setEditing(option);
            }}
          />
        ))}
        <PickerCard
          name={APPEARANCE_OTHER}
          selected={selectedOption === APPEARANCE_OTHER}
          onSelect={() => setEditing(APPEARANCE_OTHER)}
        />
      </PickerList>
    </PickerModal>
  );
}
