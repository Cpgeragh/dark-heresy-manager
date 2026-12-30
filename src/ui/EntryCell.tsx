// src/ui/EntryCell.tsx

import { useContext, type ReactNode } from "react";
import { CardOverlayButton } from "./buttons/CardOverlayButton";
import { DividedListRow } from "./DividedList";
import { PickerListContext } from "./pickers/PickerListContext";
import {
  uiInactiveItem,
  uiLinedRow,
  uiSplitRowTop,
  uiStackField,
  uiTileSideActions,
} from "./styles/editableStyles";
import { uiLayerLocal } from "./styles/layerStyles";

interface EntryCellProps {
  children: ReactNode;
  /** Controls centred on the right of the cell. */
  actions?: ReactNode;
  /** In a picker a tap anywhere on the cell chooses it. A handler that returns a promise keeps the cell busy until it settles. */
  onSelect?: () => unknown;
  /** The name read as "Select <label>" by the button that chooses the cell. */
  label?: string;
  /** The cell cannot be chosen right now, so it is dimmed. */
  disabled?: boolean;
}

/** The row that holds an ammunition type or an upgrade, on the sheet and in its picker. */
export function EntryCell({
  children,
  actions,
  onSelect,
  label = "",
  disabled = false,
}: EntryCellProps) {
  const inPickerList = useContext(PickerListContext);
  const chooses = Boolean(onSelect) && !disabled;

  const className = `overflow-hidden${disabled ? ` ${uiInactiveItem}` : ""}`;
  const contents = (
    <PickerListContext.Provider value={false}>
      {chooses && <CardOverlayButton label={`Select ${label}`} onClick={() => onSelect?.()} />}
      <div
        className={`${chooses ? `relative ${uiLayerLocal} pointer-events-none ` : ""}${actions ? uiSplitRowTop : uiStackField}`}
      >
        {actions ? (
          <>
            <div className={`min-w-0 flex-1 ${uiStackField}`}>{children}</div>
            <div className={`${uiTileSideActions}${chooses ? " pointer-events-auto" : ""}`}>
              {actions}
            </div>
          </>
        ) : (
          children
        )}
      </div>
    </PickerListContext.Provider>
  );

  return inPickerList ? (
    <DividedListRow className={className}>{contents}</DividedListRow>
  ) : (
    <div className={`${uiLinedRow} relative ${className}`}>{contents}</div>
  );
}

/** A control inside a cell that is chosen by a tap, such as the Rules icon, which must still work on its own. */
export function CellControl({ children }: { children: ReactNode }) {
  return <span className={`relative ${uiLayerLocal} pointer-events-auto`}>{children}</span>;
}
