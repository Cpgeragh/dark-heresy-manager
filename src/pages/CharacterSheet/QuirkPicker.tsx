// src/pages/CharacterSheet/QuirkPicker.tsx

import { useRef, useState } from "react";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { APPEARANCE_OTHER, QUIRK_OPTIONS } from "../../data/reference/appearanceData";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { AppearanceValueForm } from "./AppearanceValueForm";

export function QuirkPicker({
  existing,
  onSelect,
  onClose,
}: {
  existing: readonly string[];
  onSelect: (quirk: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [customName, setCustomName] = useState<string | null>(null);
  const scrollPositionRef = useRef(0);
  const existingNames = new Set(existing.map((quirk) => quirk.trim().toLowerCase()));

  if (customName !== null) {
    return (
      <AppearanceValueForm
        value={customName}
        onChange={setCustomName}
        validate={(name) =>
          existingNames.has(name.toLowerCase())
            ? "This quirk is already on this character."
            : undefined
        }
        onSelect={(quirk) => {
          onSelect(quirk);
          setCustomName(null);
        }}
        onClose={() => setCustomName(null)}
      />
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  const options = QUIRK_OPTIONS.filter(
    (quirk) =>
      !existingNames.has(quirk.toLowerCase()) && quirk.toLowerCase().includes(normalizedQuery)
  ).sort((a, b) => a.localeCompare(b));

  return (
    <PickerModal
      title="Add Quirk"
      placeholder="Search quirks…"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      isEmpty={options.length === 0}
      scrollPositionRef={scrollPositionRef}
    >
      <PickerList>
        {options.map((quirk) => (
          <PickerCard key={quirk} name={quirk} onSelect={() => onSelect(quirk)} />
        ))}
        <PickerCard name={APPEARANCE_OTHER} onSelect={() => setCustomName("")} />
      </PickerList>
    </PickerModal>
  );
}
