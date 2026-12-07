import { useState, type ReactNode } from "react";
import { DisclosureButton } from "./buttons/DisclosureButton";
import { uiSectionBreak, uiSplitRow, uiStackList, uiTextLabel } from "./styles/editableStyles";

/**
 * A titled section inside a card, such as Ammo or Upgrades, that opens and closes on its own and
 * starts closed. A brighter line parts it from what is above it.
 */
export function CardSection({
  title,
  action,
  children,
}: {
  title: string;
  /** The section's own button, such as Add Ammo, which stays in reach while it is closed. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`${uiSectionBreak} ${uiStackList}`}>
      <div className={uiSplitRow}>
        <DisclosureButton expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          <span className={uiTextLabel}>{title}</span>
        </DisclosureButton>
        {action}
      </div>
      {expanded && <div className={uiStackList}>{children}</div>}
    </div>
  );
}
