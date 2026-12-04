import type { ReactNode } from "react";
import {
  editableInputClass,
  uiSplitRow,
  uiTextPlaceholder,
  uiUnderLabel,
} from "../styles/editableStyles";
import { ArrowRight } from "../icons/PickerArrows";
import { FormLabel } from "../forms/FormLabel";
import { uiFieldButtonFeedback, uiFocusRing } from "../styles/buttonStyles";

interface SharedPickerFieldProps {
  id: string;
  value?: string;
  placeholder: string;
  onClick: () => void;
  required?: boolean;
  supportingText?: ReactNode;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
}

type PickerFieldProps = SharedPickerFieldProps &
  (
    | {
        label: ReactNode;
        ariaLabel?: never;
      }
    | {
        label?: never;
        ariaLabel: string;
      }
  );

/** Field-like button that opens an OptionPickerScreen. */
export function PickerField({
  id,
  label,
  ariaLabel,
  value = "",
  placeholder,
  onClick,
  required = false,
  supportingText,
  disabled = false,
  className = "",
  buttonClassName = "",
}: PickerFieldProps) {
  return (
    <div className={className}>
      {label && (
        <FormLabel htmlFor={id} required={required} supportingText={supportingText}>
          {label}
        </FormLabel>
      )}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={label ? undefined : ariaLabel}
        aria-haspopup="dialog"
        aria-required={required || undefined}
        onClick={onClick}
        className={`${editableInputClass(!disabled)} ${
          label ? uiUnderLabel : ""
        } appearance-none text-left ${uiSplitRow} ${uiFieldButtonFeedback(!disabled)} ${uiFocusRing} ${buttonClassName}`.trim()}
      >
        <span className={value ? "" : uiTextPlaceholder}>{value || placeholder}</span>
        <ArrowRight />
      </button>
    </div>
  );
}
