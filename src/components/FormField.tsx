// src/components/FormField.tsx

import { useCallback, type InputHTMLAttributes } from "react";
import { uiTextError, uiUnderLabel } from "../ui/styles/editableStyles";
import { FormLabel } from "../ui/forms/FormLabel";
import { colourMetadataLabelText } from "../ui/styles/colourTokens";
import { fieldControlClass, uiNumberFieldWithoutArrows } from "../ui/styles/fieldStyles";
import { uiFieldLabelGap } from "../ui/styles/marginStyles";
import { useDebouncedDraft } from "../hooks/useDebouncedDraft";
import { uiTextSizeTiny } from "../ui/styles/textSizeStyles";

interface FormFieldProps {
  id?: string;
  label: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  editable?: boolean;
  type?: "text" | "number" | "textarea";
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  min?: number;
  max?: number;
  step?: number;
  /** Hides the browser's clickable arrows when type is number. */
  hideNumberArrows?: boolean;
  supportingText?: string;
  placeholder?: string;
  description?: string;
  rows?: number;
  className?: string;
  error?: string;
  onBlur?: () => void;
  debounceMs?: number;
  maxLength?: number;
  liveTransform?: (value: string) => string;
  /** Marks the label with the red asterisk and the control as required. */
  required?: boolean;
  /** Takes the cursor when the field first appears, such as the first box of a pop-up. */
  autoFocus?: boolean;
  /** How a phone keyboard capitalises what is typed. */
  autoCapitalize?: "words" | "sentences" | "none";
}

export function FormField({
  id,
  label,
  ariaLabel = label,
  value,
  onChange,
  editable = true,
  type = "text",
  inputMode,
  min,
  max,
  step,
  hideNumberArrows = false,
  supportingText,
  placeholder,
  description,
  rows = 3,
  className = "",
  error,
  onBlur,
  debounceMs = 0,
  maxLength,
  liveTransform,
  required = false,
  autoFocus = false,
  autoCapitalize,
}: FormFieldProps) {
  const hasError = !!error && editable;
  const controlClass = fieldControlClass({
    editable,
    invalid: hasError,
    size: type === "textarea" ? "multiline" : "default",
  });

  const inputId = id ?? `field-${label.toLowerCase().replace(/\s+/g, "-")}`;

  const { draft, updateDraft, flush } = useDebouncedDraft(value, onChange, debounceMs);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const nextValue = liveTransform ? liveTransform(e.target.value) : e.target.value;
      if (debounceMs > 0) updateDraft(nextValue);
      else onChange(nextValue);
    },
    [debounceMs, liveTransform, onChange, updateDraft]
  );

  const handleBlur = useCallback(() => {
    if (debounceMs > 0) flush();
    onBlur?.();
  }, [debounceMs, flush, onBlur]);

  const displayedValue = debounceMs > 0 ? draft : value;

  return (
    <div className={`flex flex-col ${className}`}>
      <FormLabel
        htmlFor={inputId}
        required={required}
        supportingText={supportingText}
        className={uiFieldLabelGap}
      >
        {label}
      </FormLabel>

      {type === "textarea" ? (
        <textarea
          id={inputId}
          name={inputId}
          autoComplete="off"
          disabled={!editable}
          value={displayedValue}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          rows={rows}
          maxLength={maxLength}
          required={required}
          autoFocus={autoFocus}
          autoCapitalize={autoCapitalize}
          aria-label={ariaLabel}
          aria-describedby={
            error ? `${inputId}-error` : description ? `${inputId}-desc` : undefined
          }
          aria-invalid={hasError}
          className={controlClass}
        />
      ) : (
        <input
          id={inputId}
          name={inputId}
          autoComplete="off"
          disabled={!editable}
          type={type}
          inputMode={inputMode}
          min={min}
          max={max}
          step={step}
          value={displayedValue}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          autoFocus={autoFocus}
          autoCapitalize={autoCapitalize}
          aria-label={ariaLabel}
          aria-describedby={
            error ? `${inputId}-error` : description ? `${inputId}-desc` : undefined
          }
          aria-invalid={hasError}
          className={
            type === "number" && hideNumberArrows
              ? `${controlClass} ${uiNumberFieldWithoutArrows}`
              : controlClass
          }
        />
      )}

      {/* Error message (takes precedence over description) */}
      {hasError && (
        <span
          id={`${inputId}-error`}
          className={`${uiTextSizeTiny} ${uiTextError} ${uiUnderLabel}`}
          role="alert"
        >
          {error}
        </span>
      )}

      {/* Description (only shown if no error) */}
      {!hasError && description && (
        <span
          id={`${inputId}-desc`}
          className={`${uiTextSizeTiny} ${colourMetadataLabelText} ${uiUnderLabel}`}
        >
          {description}
        </span>
      )}
    </div>
  );
}
