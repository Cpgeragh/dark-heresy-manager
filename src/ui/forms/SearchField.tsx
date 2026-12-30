import { fieldControlClass } from "../styles/fieldStyles";

interface SearchFieldProps {
  name: string;
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
  width?: "full" | "fill";
}

export function SearchField({
  name,
  placeholder,
  value,
  onValueChange,
  width = "full",
}: SearchFieldProps) {
  return (
    <input
      type="search"
      name={name}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      inputMode="search"
      enterKeyHint="search"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="none"
      spellCheck={false}
      className={`block ${fieldControlClass({ editable: true, softOutline: true, width })}`}
    />
  );
}
