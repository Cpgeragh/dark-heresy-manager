import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ReactNode,
} from "react";
import {
  RECOVERY_CODE_PREFIX,
  RECOVERY_CODE_SEGMENT_LENGTH,
  RECOVERY_CODE_SEGMENTS,
} from "shared-rules";
import { formatRecoveryCodeInputChange } from "../../utils/recoveryCode";
import { validateRecoveryCode } from "../../utils/validation";
import { editableInputClass, uiTextMeta } from "../styles/editableStyles";
import { FormLabel } from "./FormLabel";
import { colourSuccessPlain } from "../styles/colourTokens";

const RECOVERY_CODE_FORMATTED_LENGTH =
  RECOVERY_CODE_PREFIX.length + RECOVERY_CODE_SEGMENTS * (RECOVERY_CODE_SEGMENT_LENGTH + 1);

interface RecoveryCodeInputProps {
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  label?: ReactNode | null;
  labelAside?: ReactNode;
  required?: boolean;
  ariaLabel?: string;
  placeholder?: string;
  showValidation?: boolean;
}

export function RecoveryCodeInput({
  value,
  onValueChange,
  disabled = false,
  label = "Recovery Code",
  labelAside,
  required = false,
  ariaLabel,
  placeholder = "DH-XXXX-XXXX",
  showValidation = false,
}: RecoveryCodeInputProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const fixedPrefix = `${RECOVERY_CODE_PREFIX}-`;
  const displayedValue = focused && !value ? fixedPrefix : value;
  const isValid = validateRecoveryCode(value).isValid;

  useLayoutEffect(() => {
    if (!focused || value) return;
    inputRef.current?.setSelectionRange(fixedPrefix.length, fixedPrefix.length);
  }, [fixedPrefix.length, focused, value]);

  const input = (
    <input
      ref={inputRef}
      id={inputId}
      type="text"
      value={displayedValue}
      onChange={(event) =>
        onValueChange(formatRecoveryCodeInputChange(displayedValue, event.target.value))
      }
      onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
        const pastedValue = event.clipboardData.getData("text");
        if (!pastedValue) return;
        event.preventDefault();
        onValueChange(formatRecoveryCodeInputChange("", pastedValue));
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      placeholder={placeholder}
      inputMode="text"
      autoCapitalize="characters"
      autoComplete="off"
      spellCheck={false}
      maxLength={RECOVERY_CODE_FORMATTED_LENGTH}
      disabled={disabled}
      required={required}
      aria-label={label ? undefined : ariaLabel}
      className={`${editableInputClass(!disabled)} font-code [font-feature-settings:'zero']`}
    />
  );

  return (
    <div>
      {label && (
        <div className="mb-1 flex items-center gap-1.5">
          <FormLabel htmlFor={inputId} required={required}>
            {label}
          </FormLabel>
          {labelAside}
        </div>
      )}
      {input}
      {showValidation && (
        <span className={`mt-1 block ${uiTextMeta}`}>
          Format: <span className="font-code [font-feature-settings:'zero']">DH-XXXX-XXXX</span>{" "}
          <span className={isValid ? colourSuccessPlain : undefined}>
            {isValid ? "Valid" : "Not valid yet"}
          </span>
        </span>
      )}
    </div>
  );
}
