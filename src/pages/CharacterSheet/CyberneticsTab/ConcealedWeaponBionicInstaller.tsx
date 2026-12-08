import { useState } from "react";
import type { CyberneticItem, MeleeWeapon, RangedWeapon } from "../../../types/Character";
import { resolveMeleeWeaponReference } from "../../../data/reference/weaponReference";
import { Button } from "../../../ui/buttons/Button";
import { PickerBody, PickerModal } from "../../../ui/pickers/PickerModal";
import {
  uiTwoColumnGrid,
  uiTextBody,
  uiTextError,
  uiStackList,
} from "../../../ui/styles/editableStyles";
import { ImplantRow } from "./ImplantRow";
import { RangedCard } from "../weapons/RangedCard";
import { MeleeCard } from "../weapons/MeleeCard";
import { isInstalled } from "../../../utils/cyberneticInstalled";
import { uiWidthMedium } from "../../../ui/styles/widthStyles";
import { uiTextSizeBody } from "../../../ui/styles/textSizeStyles";

type WeaponChoice = { id: string; type: "ranged" | "melee"; name: string };

export function ConcealedWeaponBionicInstaller({
  cybernetics,
  rangedWeapons,
  meleeWeapons,
  strengthBonus,
  onInstall,
  onClose,
}: {
  cybernetics: CyberneticItem[];
  rangedWeapons: RangedWeapon[];
  meleeWeapons: MeleeWeapon[];
  strengthBonus: number;
  onInstall: (armId: string, weapon: WeaponChoice) => void;
  onClose: () => void;
}) {
  const [armId, setArmId] = useState<string | null>(null);
  const arms = cybernetics.filter(
    (item) => item.referenceId === "cr-bionic-arm" && isInstalled(item)
  );
  const weapons: WeaponChoice[] = [
    ...rangedWeapons
      .filter((weapon) => weapon.class?.toLowerCase().includes("pistol") && !weapon.concealedBionic)
      .map((weapon) => ({ id: weapon.id, type: "ranged" as const, name: weapon.name })),
    ...meleeWeapons
      .filter((weapon) => {
        const ref = resolveMeleeWeaponReference(weapon.referenceId);
        return !weapon.concealedBionic && !ref?.twoHanded;
      })
      .map((weapon) => ({ id: weapon.id, type: "melee" as const, name: weapon.name })),
  ].sort((a, b) => a.name.localeCompare(b.name));
  const selectingArm = !armId;
  return (
    <PickerModal
      title="Concealed Weapon Bionic"
      query=""
      onQueryChange={() => {}}
      onClose={onClose}
      isEmpty={false}
      hideSearch
      maxWidth={uiWidthMedium}
      footer={
        <div className={uiTwoColumnGrid}>
          {!selectingArm && <Button onClick={() => setArmId(null)}>Back</Button>}
          <Button
            variant="neutral"
            onClick={onClose}
            className={selectingArm ? "col-span-2" : undefined}
          >
            Cancel
          </Button>
        </div>
      }
    >
      <PickerBody>
        <p className={`${uiTextSizeBody} ${uiTextBody}`}>
          {selectingArm
            ? "Choose the existing Bionic Arm that will house the weapon."
            : "Choose an unmodified pistol or one-handed melee weapon."}
        </p>
        {selectingArm && arms.length === 0 && (
          <p className={uiTextError}>Install a Bionic Arm before installing this upgrade.</p>
        )}
        {!selectingArm && weapons.length === 0 && (
          <p className={uiTextError}>Add an eligible weapon before installing this upgrade.</p>
        )}
        {selectingArm
          ? arms.map((item) => (
              <div key={item.id} className={uiStackList}>
                <ImplantRow
                  item={item}
                  editable={false}
                  forceExpanded
                  onToggleInstalled={() => {}}
                  onRemove={() => {}}
                />
                <Button size="sm" onClick={() => setArmId(item.id)}>
                  Select Bionic Arm
                </Button>
              </div>
            ))
          : weapons.map((item) => {
              const ranged =
                item.type === "ranged"
                  ? rangedWeapons.find((weapon) => weapon.id === item.id)
                  : undefined;
              const melee =
                item.type === "melee"
                  ? meleeWeapons.find((weapon) => weapon.id === item.id)
                  : undefined;
              return (
                <div key={item.id} className={uiStackList}>
                  {ranged && (
                    <RangedCard
                      weapon={ranged}
                      editable={false}
                      forceExpanded
                      allowUpgrades={false}
                      onRemove={() => {}}
                      onAddUpgrade={() => {}}
                      onRemoveUpgrade={() => {}}
                      onUpdateAmmoEntries={() => {}}
                      onUpdateQuantity={() => {}}
                    />
                  )}
                  {melee && (
                    <MeleeCard
                      weapon={melee}
                      editable={false}
                      forceExpanded
                      allowUpgrades={false}
                      strengthBonus={strengthBonus}
                      onRemove={() => {}}
                      onAddUpgrade={() => {}}
                      onRemoveUpgrade={() => {}}
                      onUpdateQuantity={() => {}}
                    />
                  )}
                  <Button size="sm" onClick={() => onInstall(armId!, item)}>
                    Select Weapon
                  </Button>
                </div>
              );
            })}
      </PickerBody>
    </PickerModal>
  );
}
