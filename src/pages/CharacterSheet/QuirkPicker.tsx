// src/pages/CharacterSheet/QuirkPicker.tsx

import { useState } from "react";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { QUIRK_OPTIONS } from "../../data/reference/appearanceData";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";

export function QuirkPicker({
  existing,
  onSelect,
  onClose,
}: {
  existing: string[];
  onSelect: (quirk: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const options = QUIRK_OPTIONS.filter(
    (quirk) => !existing.includes(quirk) && quirk.toLowerCase().includes(normalizedQuery)
  ).sort((a, b) => a.localeCompare(b));

  return (
    <PickerModal
      title="Add Quirk"
      placeholder="Search quirks…"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      isEmpty={options.length === 0}
    >
      <PickerList>
        {options.map((quirk) => (
          <PickerCard key={quirk} name={quirk} onSelect={() => onSelect(quirk)} />
        ))}
      </PickerList>
    </PickerModal>
  );
}
