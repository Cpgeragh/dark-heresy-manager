import { Button, type ButtonVariant } from "../buttons/Button";
import { colourRequiredText } from "../styles/colourTokens";
import { RequiredMark } from "./RequiredMark";
import { uiTwoColumnGrid, uiStackBody } from "../styles/editableStyles";
import { uiTextSizeSmall } from "../styles/textSizeStyles";

/** Shared footer key for forms that mark mandatory controls with a red asterisk. */
export function RequiredFieldsNote() {
  return (
    <p className={`${uiTextSizeSmall} ${colourRequiredText}`}>
      <RequiredMark /> Required
    </p>
  );
}

interface CustomFormFooterProps {
  canSubmit: boolean;
  submitLabel: string;
  submitVariant?: ButtonVariant;
  cancelLabel?: string;
  onSubmit: () => unknown;
  onCancel: () => void;
  saving?: boolean;
  savingLabel?: string;
  className?: string;
  formId?: string;
  /** Switch off for a form where nothing typed is required. */
  showRequiredNote?: boolean;
}

/** Shared validation note and actions for custom-item forms. */
export function CustomFormFooter({
  canSubmit,
  submitLabel,
  submitVariant = "primary",
  cancelLabel = "Cancel",
  onSubmit,
  onCancel,
  saving = false,
  savingLabel = "Saving",
  className = "",
  formId,
  showRequiredNote = true,
}: CustomFormFooterProps) {
  return (
    <div className={`${uiStackBody} ${className}`.trim()}>
      {showRequiredNote && <RequiredFieldsNote />}
      <div className={uiTwoColumnGrid}>
        <Button
          type={formId ? "submit" : "button"}
          variant={submitVariant}
          form={formId}
          fullWidth
          onClick={formId ? undefined : onSubmit}
          disabled={!canSubmit}
          loading={saving}
          loadingLabel={savingLabel}
        >
          {submitLabel}
        </Button>
        <Button type="button" variant="neutral" fullWidth onClick={onCancel} disabled={saving}>
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
}
