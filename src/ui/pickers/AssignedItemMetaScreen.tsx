import { useRef } from "react";
import { AssignedItemMetaFields, type AssignedItemMetaFieldsProps } from "./AssignedItemMetaFields";
import { OptionPickerScreen } from "./OptionPickerScreen";
import { EXTENDED_AVAILABILITY_OPTIONS } from "../../constants/availability";
import { CustomFormShell } from "../forms/CustomFormShell";

interface AssignedItemMetaScreenProps extends Omit<
  AssignedItemMetaFieldsProps,
  "onOpenRarityPicker"
> {
  title: string;
  confirmLabel: string;
  canConfirm: boolean;
  /** Returns to the list; the Close cross and the Cancel button both call it. */
  onBack: () => void;
  onConfirm: () => void | Promise<void>;
  showRarityPicker: boolean;
  setGmRarity: (value: string) => void;
  setShowRarityPicker: (show: boolean) => void;
  maxWidth?: string;
}

export function AssignedItemMetaScreen({
  title,
  confirmLabel,
  canConfirm,
  onBack,
  onConfirm,
  showRarityPicker,
  setGmRarity,
  setShowRarityPicker,
  maxWidth,
  ...fieldProps
}: AssignedItemMetaScreenProps) {
  const formScrollPositionRef = useRef(0);

  if (showRarityPicker) {
    return (
      <OptionPickerScreen
        title="Rarity"
        options={EXTENDED_AVAILABILITY_OPTIONS}
        selected={fieldProps.gmRarity}
        onSelect={(value) => {
          setGmRarity(value);
          setShowRarityPicker(false);
        }}
        onClose={() => setShowRarityPicker(false)}
      />
    );
  }

  return (
    <CustomFormShell
      title={title}
      onClose={onBack}
      maxWidth={maxWidth}
      scrollPositionRef={formScrollPositionRef}
      canSubmit={canConfirm}
      submitLabel={confirmLabel}
      onSubmit={onConfirm}
    >
      <AssignedItemMetaFields
        {...fieldProps}
        onOpenRarityPicker={() => setShowRarityPicker(true)}
      />
    </CustomFormShell>
  );
}
