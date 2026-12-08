import type { ReactNode } from "react";
import { InfoModal } from "../components/InfoModal";
import { CellControl, EntryCell } from "./EntryCell";
import { EntryDetailLine } from "./EntryDetailLine";
import { RemoveEntryButton } from "./RemoveEntryButton";
import { uiSplitRow, uiTextBody, uiUnderLabel } from "./styles/editableStyles";
import { uiTextSizeSmall } from "./styles/textSizeStyles";
import { uiWeightMedium } from "./styles/typographyStyles";

/** A fitted upgrade on an armour piece or weapon: its name with Remove, its chips, and a Rules icon. */
export function UpgradeEntryCard({
  name,
  removeFrom,
  editable,
  onRemove,
  chips,
  rules,
  onSelect,
}: {
  name: string;
  /** Where the upgrade is removed from, such as "this armour". */
  removeFrom: string;
  editable: boolean;
  onRemove: () => unknown;
  chips: ReactNode;
  /** What the Rules information icon opens. */
  rules: ReactNode;
  /** Drawn in a picker: a tap anywhere on the cell chooses the upgrade, and there is no Remove. */
  onSelect?: () => unknown;
}) {
  const info = <InfoModal title={name} content={rules} />;

  return (
    <EntryCell onSelect={onSelect} label={name}>
      <div className={uiSplitRow}>
        <span className={`${uiTextSizeSmall} ${uiWeightMedium} ${uiTextBody}`}>{name}</span>
        {editable && (
          <RemoveEntryButton kind="Upgrade" name={name} from={removeFrom} onRemove={onRemove} />
        )}
      </div>
      {chips}
      <div className={uiUnderLabel}>
        <EntryDetailLine label="Rules" info={onSelect ? <CellControl>{info}</CellControl> : info} />
      </div>
    </EntryCell>
  );
}
