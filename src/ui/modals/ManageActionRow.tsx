// src/ui/modals/ManageActionRow.tsx
// One row in a ManageModal: a bold label with an info icon, and the action button on the right.

import type { ReactNode } from "react";
import { InfoModal } from "../../components/InfoModal";
import { DividedListRow } from "../DividedList";
import { uiActionRowLabel, uiSplitRow } from "../styles/editableStyles";

interface ManageActionRowProps {
  label: string;
  info: string;
  /** The icon button for this action. */
  children?: ReactNode;
  /** Extra content under the label, such as a revealed code or a confirmation. */
  detail?: ReactNode;
}

export function ManageActionRow({ label, info, children, detail }: ManageActionRowProps) {
  return (
    <DividedListRow as="section" className={uiSplitRow}>
      <div className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={uiActionRowLabel}>{label}</span>
          <InfoModal title={label} content={info} />
        </span>
        {detail}
      </div>
      <div className="shrink-0">{children}</div>
    </DividedListRow>
  );
}
