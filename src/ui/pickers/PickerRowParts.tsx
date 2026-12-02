// src/ui/pickers/PickerRowParts.tsx

import type { HTMLAttributes, ReactNode } from "react";
import { EntryDetailLine } from "../EntryDetailLine";
import { uiTextBody } from "../styles/editableStyles";

/** One labelled line under the chips of a picker card, built like the lines of an owned entry. */
export function PickerRowLine({
  label,
  value,
  info,
}: {
  label: string;
  value?: ReactNode;
  info?: ReactNode;
}) {
  return (
    <div className="mt-1">
      <EntryDetailLine label={label} value={value} info={info} />
    </div>
  );
}

/** A line of plain description text under the name of a picker card. */
export function PickerRowText({ className = "", ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={`mt-1 text-xs lg:text-sm ${uiTextBody} ${className}`.trim()} {...props} />;
}
