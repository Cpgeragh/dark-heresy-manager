import { CHARACTERISTIC_LABELS, type CharacteristicModifier } from "./characteristicModifiers";
import type { RollValues } from "./rollModifierValues";
import { FormField } from "../../components/FormField";

interface RollModifierFieldsProps {
  modifiers: CharacteristicModifier[];
  rolls: RollValues;
  onRollChange: (characteristic: CharacteristicModifier["characteristic"], value: string) => void;
  idPrefix?: string;
}

export function RollModifierFields({
  modifiers,
  rolls,
  onRollChange,
  idPrefix = "roll-modifier",
}: RollModifierFieldsProps) {
  return modifiers.map((modifier) => {
    const inputId = `${idPrefix}-${modifier.characteristic}`;

    return (
      <FormField
        key={modifier.characteristic}
        id={inputId}
        label={`${CHARACTERISTIC_LABELS[modifier.characteristic]} Roll (1d10)`}
        type="number"
        hideNumberArrows
        min={1}
        max={10}
        value={rolls[modifier.characteristic] ?? ""}
        onChange={(value) => onRollChange(modifier.characteristic, value)}
        placeholder="Enter rolled value..."
        required
      />
    );
  });
}
