// src/pages/CharacterSheet/ArmourTab/ArmourPicker.tsx

import { useRef, useState } from "react";
import type { ArmourCraftsmanship } from "../../../types/Character";
import { ARMOUR_REFERENCE, type ArmourRef } from "../../../data/reference/armourReference";
import type { CampaignCustomItem } from "../../../types/CustomItems";
import {
  PickerBody,
  PickerCustomAction,
  PickerList,
  PickerModal,
} from "../../../ui/pickers/PickerModal";
import { previewVersionId } from "../weapons/weaponSnapshotHelpers";
import { armourPieceFromReference, buildArmourSnapshot } from "./armourSnapshotHelpers";
import { PieceRow } from "./PieceRow";
import { Button } from "../../../ui/buttons/Button";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
import { uiTextBody, uiDescriptionBox, uiButtonRow } from "../../../ui/styles/editableStyles";
import { CRAFTSMANSHIP_OPTIONS, CRAFTSMANSHIP_STYLE } from "../../../ui/styles/craftsmanship";
import { armourCraftsmanshipDescription } from "./armourHelpers";
import { recordComponentRender } from "../../../performance/performanceMetrics";
import { uiTextSizeSmall } from "../../../ui/styles/textSizeStyles";
import { uiSpaceBelow } from "../../../ui/styles/marginStyles";

interface Props {
  editable?: boolean;
  customItems?: CampaignCustomItem<"armour">[];
  onSelect: (ref: ArmourRef, craftsmanship: ArmourCraftsmanship) => void;
  onSelectCustomItem?: (item: CampaignCustomItem<"armour">) => void;
  onCustom: () => void;
  onClose: () => void;
  suspended?: boolean;
}

export function ArmourPicker({
  editable = true,
  customItems = [],
  onSelect,
  onSelectCustomItem,
  onCustom,
  onClose,
  suspended = false,
}: Props) {
  recordComponentRender("ArmourPicker");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ArmourRef | null>(null);
  const [craftsmanship, setCraftsmanship] = useState<ArmourCraftsmanship>("Common");
  const listScrollPositionRef = useRef(0);
  const normalisedQuery = query.toLowerCase();
  const filteredCustom = customItems
    .filter((item) => {
      if (item.data.armourKind !== "worn" || item.data.isForceField) return false;
      return item.name.toLowerCase().includes(normalisedQuery);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const filtered = ARMOUR_REFERENCE.filter(
    (r) => !r.isForceField && r.name.toLowerCase().includes(normalisedQuery)
  ).sort((a, b) => a.name.localeCompare(b.name));
  const pickerEntries = [
    ...filteredCustom.map((item) => ({ kind: "custom" as const, name: item.name, item })),
    ...filtered.map((ref) => ({ kind: "reference" as const, name: ref.name, ref })),
  ].sort((a, b) => a.name.localeCompare(b.name));

  function resetPicker() {
    setSelected(null);
    setCraftsmanship("Common");
  }

  if (selected) {
    return (
      <PickerModal
        title={selected.name}
        query=""
        onQueryChange={() => {}}
        onClose={resetPicker}
        isEmpty={false}
        hideSearch
        footer={
          <Button
            fullWidth
            onClick={() => {
              onSelect(selected, craftsmanship);
              resetPicker();
            }}
          >
            Add Armour
          </Button>
        }
      >
        <PickerBody>
          <div>
            <p className={`${uiTextSizeSmall} ${uiTextBody} ${uiSpaceBelow}`}>
              Select armour craftsmanship:
            </p>
            <div className={uiButtonRow}>
              {CRAFTSMANSHIP_OPTIONS.map((q) => (
                <ToggleButton
                  key={q}
                  selected={craftsmanship === q}
                  selectedClassName={CRAFTSMANSHIP_STYLE[q]}
                  size="md"
                  className="flex-1"
                  onClick={() => setCraftsmanship(q)}
                >
                  {q}
                </ToggleButton>
              ))}
            </div>
          </div>
          <div className={uiDescriptionBox}>{armourCraftsmanshipDescription(craftsmanship)}</div>
        </PickerBody>
      </PickerModal>
    );
  }

  return (
    <PickerModal
      title={editable ? "Add Armour" : "View Armour"}
      placeholder="Search armour..."
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      suspended={suspended}
      scrollPositionRef={listScrollPositionRef}
      isEmpty={filtered.length === 0 && filteredCustom.length === 0}
      footer={
        editable ? (
          <PickerCustomAction onClick={onCustom}>Add Custom Piece</PickerCustomAction>
        ) : undefined
      }
    >
      <PickerList>
        {pickerEntries.map((entry) => {
          if (entry.kind === "reference") {
            return (
              <PieceRow
                key={entry.ref.id}
                piece={armourPieceFromReference(`picker-${entry.ref.id}`, entry.ref)}
                editable={false}
                worn
                preview
                onSelect={editable ? () => setSelected(entry.ref) : undefined}
                onToggle={() => {}}
                onRemove={() => {}}
                onAddUpgrade={() => {}}
                onRemoveUpgrade={() => {}}
              />
            );
          }

          const item = entry.item;
          if (item.data.armourKind !== "worn") return null;
          return (
            <PieceRow
              key={item.id}
              piece={buildArmourSnapshot(
                `picker-${item.id}`,
                true,
                item.data,
                item.id,
                previewVersionId(item)
              )}
              editable={false}
              worn
              libraryItem={item}
              preview
              onSelect={editable ? () => onSelectCustomItem?.(item) : undefined}
              onToggle={() => {}}
              onRemove={() => {}}
              onAddUpgrade={() => {}}
              onRemoveUpgrade={() => {}}
            />
          );
        })}
      </PickerList>
    </PickerModal>
  );
}
