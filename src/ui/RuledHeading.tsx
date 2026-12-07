import type { ReactNode } from "react";
import { SectionHeader } from "./SectionHeader";
import { uiHeadingRule, uiRuledHeadingRow } from "./styles/editableStyles";

/** A red section heading with a dark red line running on from it to the end of the row. */
export function RuledHeading({
  children,
  action,
}: {
  children: ReactNode;
  /** The section's button, drawn after the line. */
  action?: ReactNode;
}) {
  return (
    <div className={uiRuledHeadingRow}>
      <SectionHeader>{children}</SectionHeader>
      <div className={uiHeadingRule} />
      {action}
    </div>
  );
}
