import type { ArmourUpgradeRef } from "../../../data/reference/armourUpgradeReference";
import { Button } from "../../../ui/buttons/Button";
import { NestedItemMetaChips } from "../../../ui/chips/ItemMetaChips";
import { PickerList, PickerModal } from "../../../ui/pickers/PickerModal";
import { UpgradeEntryCard } from "../../../ui/UpgradeEntryCard";
import { uiUnderLabel, uiChipRow } from "../../../ui/styles/editableStyles";

export function ArmourUpgradeCard({
  upgrade,
  editable,
  onRemove,
  onSelect,
}: {
  upgrade: ArmourUpgradeRef;
  editable: boolean;
  onRemove: (upgradeId: string) => unknown;
  /** Drawn in a picker: a tap anywhere on the card chooses the upgrade. */
  onSelect?: () => unknown;
}) {
  return (
    <UpgradeEntryCard
      name={upgrade.name}
      removeFrom="this armour"
      editable={editable}
      onSelect={onSelect}
      onRemove={() => onRemove(upgrade.id)}
      chips={
        <NestedItemMetaChips
          weight={upgrade.weight}
          value={upgrade.value}
          availability={upgrade.availability}
          source={upgrade.source}
          className={`${uiChipRow} ${uiUnderLabel}`}
        />
      }
      rules={upgrade.description}
    />
  );
}

/** A card drawn in a picker has no Remove, so its handler does nothing. */
const noopRemove = () => undefined;

export function ArmourUpgradePicker({
  upgrades,
  editable = true,
  onSelect,
  onClose,
}: {
  upgrades: ArmourUpgradeRef[];
  editable?: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <PickerModal
      title={editable ? "Add Upgrade" : "View Upgrades"}
      query=""
      onQueryChange={() => {}}
      onClose={onClose}
      isEmpty={upgrades.length === 0}
      emptyMessage="No compatible upgrades available."
      hideSearch
      footer={
        <Button variant="secondary" fullWidth onClick={onClose}>
          Done
        </Button>
      }
    >
      <PickerList>
        {upgrades.map((upgrade) => (
          <ArmourUpgradeCard
            key={upgrade.id}
            upgrade={upgrade}
            editable={false}
            onRemove={noopRemove}
            onSelect={editable ? () => onSelect(upgrade.id) : undefined}
          />
        ))}
      </PickerList>
    </PickerModal>
  );
}
