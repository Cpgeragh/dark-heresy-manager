// src/ui/EntryCell.tsx

import type { ReactNode } from "react";
import { CardOverlayButton } from "./buttons/CardOverlayButton";
import { uiCell, uiInactiveItem, uiStackField } from "./styles/editableStyles";
import { uiLayerLocal } from "./styles/layerStyles";

interface EntryCellProps {
  children: ReactNode;
  /** In a picker a tap anywhere on the cell chooses it. A handler that returns a promise keeps the cell busy until it settles. */
  onSelect?: () => unknown;
  /** The name read as "Select <label>" by the button that chooses the cell. */
  label?: string;
  /** The cell cannot be chosen right now, so it is dimmed. */
  disabled?: boolean;
}

/** The small flat box that holds an ammunition type or an upgrade, on the sheet and in its picker. */
export function EntryCell({ children, onSelect, label = "", disabled = false }: EntryCellProps) {
  const chooses = Boolean(onSelect) && !disabled;

  return (
    <div
      className={`${uiCell} relative overflow-hidden px-2 lg:px-3 py-1.5 lg:py-2${
        disabled ? ` ${uiInactiveItem}` : ""
      }`}
    >
      {chooses && <CardOverlayButton label={`Select ${label}`} onClick={() => onSelect?.()} />}
      <div
        className={`${chooses ? `relative ${uiLayerLocal} pointer-events-none ` : ""}${uiStackField}`}
      >
        {children}
      </div>
    </div>
  );
}

/** A control inside a cell that is chosen by a tap, such as the Rules icon, which must still work on its own. */
export function CellControl({ children }: { children: ReactNode }) {
  return <span className={`relative ${uiLayerLocal} pointer-events-auto`}>{children}</span>;
}
