// src/pages/CharacterSheet/AppearanceTraitPicker.tsx

import { useState } from "react";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { Button } from "../../ui/buttons/Button";
import { editableInputClass, uiButtonRow, uiUnderLabel } from "../../ui/styles/editableStyles";
import { PickerBody, PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { FormLabel } from "../../ui/forms/FormLabel";

function qualifierOf(base: string, value?: string): string {
  const prefix = `${base} (`;
  if (!value || !value.startsWith(prefix) || !value.endsWith(")")) return "";
  return value.slice(prefix.length, -1);
}

export function AppearanceTraitPicker({
  title,
  options,
  selected,
  onSelect,
  onClose,
}: {
  title: string;
  options: readonly string[];
  selected?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const [qualifying, setQualifying] = useState<string | null>(null);
  const [qualifier, setQualifier] = useState("");

  const sorted = [...options].sort((a, b) => a.localeCompare(b));

  if (qualifying) {
    const base = qualifying.replace(" (any)", "");
    return (
      <PickerModal
        title={base}
        query=""
        onQueryChange={() => undefined}
        onClose={() => setQualifying(null)}
        hideSearch
        isEmpty={false}
        footer={
          <div className={uiButtonRow}>
            <Button variant="neutral" size="sm" onClick={() => setQualifying(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              type="button"
              onClick={() =>
                onSelect(qualifier.trim() ? `${base} (${qualifier.trim()})` : qualifying)
              }
              className="flex-1"
            >
              Use This
            </Button>
          </div>
        }
      >
        <PickerBody>
          <div>
            <FormLabel htmlFor="appearance-qualifier">Colour</FormLabel>
            <input
              id="appearance-qualifier"
              type="text"
              autoFocus
              value={qualifier}
              onChange={(e) => setQualifier(e.target.value)}
              placeholder="e.g. Blue"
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
      title={title}
      query=""
      onQueryChange={() => undefined}
      onClose={onClose}
      hideSearch
      isEmpty={false}
    >
      <PickerList>
        {sorted.map((option) => {
          const isAny = option.endsWith("(any)");
          const base = option.replace(" (any)", "");
          const rowSelected = isAny
            ? selected === option || qualifierOf(base, selected) !== ""
            : selected === option;
          return (
            <PickerCard
              key={option}
              name={option}
              selected={rowSelected}
              onSelect={() => {
                if (!isAny) {
                  onSelect(option);
                  return;
                }
                setQualifier(qualifierOf(base, selected));
                setQualifying(option);
              }}
            />
          );
        })}
      </PickerList>
    </PickerModal>
  );
}
