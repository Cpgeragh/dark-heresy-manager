import { FormField } from "../../components/FormField";
import { APPEARANCE_OTHER } from "../../data/reference/appearanceData";
import { CustomFormShell } from "../../ui/forms/CustomFormShell";
import { uiWidthSmall } from "../../ui/styles/widthStyles";

interface AppearanceValueFormProps {
  qualifierFor?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (value: string) => void;
  onClose: () => void;
  validate?: (value: string) => string | undefined;
}

/** The shared form for a custom Appearance name or a preset's colour. */
export function AppearanceValueForm({
  qualifierFor,
  value,
  onChange,
  onSelect,
  onClose,
  validate,
}: AppearanceValueFormProps) {
  const isOther = qualifierFor === undefined;
  const trimmed = value.trim();
  const selection = isOther ? trimmed || APPEARANCE_OTHER : `${qualifierFor} (${trimmed || "any"})`;
  const error = validate?.(selection);

  return (
    <CustomFormShell
      title={qualifierFor ?? APPEARANCE_OTHER}
      onClose={onClose}
      canSubmit={!error}
      submitLabel="Save"
      onSubmit={() => onSelect(selection)}
      showRequiredNote={false}
      maxWidth={uiWidthSmall}
    >
      <FormField
        id={isOther ? "appearance-custom-name" : "appearance-qualifier"}
        label={isOther ? "Rename" : "Colour"}
        autoFocus
        value={value}
        onChange={onChange}
        placeholder={isOther ? "Leave blank to use 'Other'" : "e.g. Blue"}
        error={error}
      />
    </CustomFormShell>
  );
}
