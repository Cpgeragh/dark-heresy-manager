import { useId, type ReactNode } from "react";
import {
  uiChipRow,
  uiItemName,
  uiRoundedDividedEntry,
  uiSplitRow,
  uiStackField,
  uiTextPlaceholder,
} from "../styles/editableStyles";
import { ChevronUpIcon } from "../icons/ChevronUpIcon";
import { FormLabel } from "../forms/FormLabel";
import { uiDisabledLook, uiFieldButtonFeedback, uiFocusRing } from "../styles/buttonStyles";
import { colourHeadingAccent, colourTextPrimary } from "../styles/colourTokens";
import { uiIconSize } from "../styles/iconStyles";
import { uiFieldLabelGap } from "../styles/marginStyles";
import { uiGapPair } from "../styles/gapStyles";
import { uiTouchHeight } from "../styles/sizeStyles";
import { uiTextSizeBody } from "../styles/textSizeStyles";

interface SharedPickerFieldProps {
  id?: string;
  value?: string;
  placeholder: string;
  /** Omit for a read-only value. Use disabled for a picker that is temporarily unavailable. */
  onClick?: () => void;
  /** Non-interactive chips displayed below the selected value. */
  metadata?: ReactNode;
  /** An independent action beside the label, such as an information button. */
  labelAction?: ReactNode;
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
        ariaLabel?: string;
      }
    | {
        label?: never;
        ariaLabel: string;
      }
  );

/** Filled tile for a picker or a read-only value, with a red chevron when the picker is available. */
export function PickerField({
  id,
  label,
  ariaLabel,
  value = "",
  placeholder,
  onClick,
  metadata,
  labelAction,
  required = false,
  supportingText,
  disabled = false,
  className = "",
  buttonClassName = "",
}: PickerFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const valueId = `${fieldId}-value`;
  const metadataId = `${fieldId}-metadata`;
  const hasMetadata = Boolean(value && metadata);
  const valueDescription = hasMetadata ? `${valueId} ${metadataId}` : valueId;
  const fieldClass = `${uiRoundedDividedEntry} ${uiTouchHeight} flex-1 ${uiTextSizeBody} ${colourTextPrimary} ${uiSplitRow}`;
  const labelElement = label && (
    <FormLabel
      {...(onClick ? { htmlFor: fieldId } : { as: "span" })}
      required={required}
      supportingText={supportingText}
      className={labelAction ? undefined : uiFieldLabelGap}
    >
      {label}
    </FormLabel>
  );
  const fieldValue = hasMetadata ? (
    <span className={`flex min-w-0 flex-col break-words ${uiStackField}`}>
      <span id={valueId} className={uiItemName}>
        {value}
      </span>
      <span id={metadataId} className={`${uiChipRow} items-center`}>
        {metadata}
      </span>
    </span>
  ) : (
    <span id={valueId} className={`min-w-0 break-words ${value ? "" : uiTextPlaceholder}`.trim()}>
      {value || placeholder}
    </span>
  );

  return (
    <div className={`flex min-w-0 flex-col ${className}`.trim()}>
      {labelElement && labelAction ? (
        <div className={`flex min-w-0 items-center ${uiGapPair} ${uiFieldLabelGap}`}>
          {labelElement}
          {labelAction}
        </div>
      ) : (
        labelElement
      )}
      {onClick ? (
        <button
          id={fieldId}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-describedby={ariaLabel ? valueDescription : undefined}
          aria-haspopup="dialog"
          aria-required={required || undefined}
          onClick={onClick}
          className={`${fieldClass} appearance-none text-left transition ${disabled ? uiDisabledLook : ""} ${uiFieldButtonFeedback(!disabled)} ${uiFocusRing} ${buttonClassName}`.trim()}
        >
          {fieldValue}
          {!disabled && (
            <ChevronUpIcon
              className={`${uiIconSize.px16} rotate-90 shrink-0 ${colourHeadingAccent}`}
            />
          )}
        </button>
      ) : (
        <div className={fieldClass}>{fieldValue}</div>
      )}
    </div>
  );
}
