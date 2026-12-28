// src/pages/CharacterSheet/GenderPicker.tsx

import { AppearanceTraitPicker } from "./AppearanceTraitPicker";

const GENDER_OPTIONS = ["Male", "Female"] as const;

export function GenderPicker({
  selected,
  onSelect,
  onClose,
}: {
  selected?: string;
  onSelect: (gender: string) => void;
  onClose: () => void;
}) {
  return (
    <AppearanceTraitPicker
      title="Gender"
      options={GENDER_OPTIONS}
      alphabetical={false}
      selected={selected}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}
