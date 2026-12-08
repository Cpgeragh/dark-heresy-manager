import { useState } from "react";
import { AMMO_REFERENCE, formatAmmoName } from "../../../data/reference/ammoReference";
import { Button } from "../../../ui/buttons/Button";
import { PickerList, PickerModal } from "../../../ui/pickers/PickerModal";
import { AmmoPickerCard } from "./AmmoEntryRow";
import {
  editableInputLargeClass,
  uiTextBody,
  uiStackList,
  uiButtonRow,
} from "../../../ui/styles/editableStyles";
import { uiTextSizeSmall } from "../../../ui/styles/textSizeStyles";

// ─── Ammo Picker ──────────────────────────────────────────────────────────────

export function AmmoPicker({
  compatibleIds,
  existingNames,
  allowDuplicates = false,
  showCustom = true,
  title,
  editable = true,
  closeOnSelect = true,
  onSelect,
  onClose,
}: {
  compatibleIds?: readonly string[];
  existingNames: Set<string>;
  allowDuplicates?: boolean;
  showCustom?: boolean;
  title?: string;
  editable?: boolean;
  closeOnSelect?: boolean;
  onSelect: (name: string, referenceId?: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [customName, setCustomName] = useState("");

  const pool = compatibleIds
    ? AMMO_REFERENCE.filter((a) => compatibleIds.includes(a.id))
    : AMMO_REFERENCE;

  const options = query.trim()
    ? pool.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()))
    : pool;

  return (
    <PickerModal
      title={title ?? (editable ? "Add Ammo Type" : "View Ammo Types")}
      placeholder="Search ammo…"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      isEmpty={options.length === 0}
      footer={
        editable && showCustom ? (
          <div className={uiStackList}>
            <p className={`${uiTextSizeSmall} ${uiTextBody}`}>Custom / unlisted ammo</p>
            <div className={uiButtonRow}>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Ammo name…"
                className={editableInputLargeClass(true, "fill")}
                autoComplete="off"
              />
              <Button
                onClick={() => {
                  if (customName.trim()) {
                    onSelect(customName.trim());
                    if (closeOnSelect) onClose();
                    else setCustomName("");
                  }
                }}
                disabled={
                  !customName.trim() || (!allowDuplicates && existingNames.has(customName.trim()))
                }
              >
                Add
              </Button>
            </div>
            {!closeOnSelect && (
              <Button variant="secondary" fullWidth onClick={onClose}>
                Done
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      <PickerList>
        {options.map((ammo) => (
          <AmmoPickerCard
            key={ammo.id}
            ammo={ammo}
            disabled={editable && !allowDuplicates && existingNames.has(formatAmmoName(ammo.name))}
            onSelect={
              editable
                ? () => {
                    onSelect(formatAmmoName(ammo.name), ammo.id);
                    if (closeOnSelect) onClose();
                  }
                : undefined
            }
          />
        ))}
      </PickerList>
    </PickerModal>
  );
}
