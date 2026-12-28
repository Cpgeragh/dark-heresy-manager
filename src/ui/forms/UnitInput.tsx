import { useId, type InputHTMLAttributes } from "react";
import { fieldControlClass, uiFieldUnit, uiFieldUnitEndPadding } from "../styles/fieldStyles";
import { uiTouchHeight } from "../styles/sizeStyles";

interface UnitInputProps extends InputHTMLAttributes<HTMLInputElement> {
  unit: string;
}

/** A numeric input with a measurement unit inside its right edge. */
export function UnitInput({
  unit,
  disabled,
  className = "",
  "aria-describedby": describedBy,
  ...props
}: UnitInputProps) {
  const unitId = useId();
  return (
    <div className="relative">
      <input
        autoComplete="off"
        {...props}
        disabled={disabled}
        aria-describedby={[describedBy, unitId].filter(Boolean).join(" ")}
        className={`${fieldControlClass({ editable: !disabled })} ${uiTouchHeight} ${uiFieldUnitEndPadding} ${className}`.trim()}
      />
      <span id={unitId} className={uiFieldUnit}>
        {unit}
      </span>
    </div>
  );
}
