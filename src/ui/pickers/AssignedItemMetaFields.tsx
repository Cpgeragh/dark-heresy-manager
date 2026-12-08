import type { ReactNode } from "react";
import { sanitizeMoneyInput } from "../format/moneyFormat";
import { sanitizeWeightInput } from "../format/weightFormat";
import {
  editableInputClass,
  uiTextBody,
  uiStackField,
  uiTextErrorLine,
} from "../styles/editableStyles";
import { FormLabel } from "../forms/FormLabel";
import { PickerField } from "./PickerField";
import { colourTextPrimary } from "../styles/colourTokens";
import { uiTextSizeBody } from "../styles/textSizeStyles";
import { uiWeightMedium } from "../styles/typographyStyles";

export interface AssignedItemMetaFieldsProps {
  itemName: string;
  explanation: ReactNode;
  gmCost: string;
  setGmCost: (value: string) => void;
  costValid: boolean;
  costPlaceholder: string;
  minimumCost?: number;
  requiresCost?: boolean;
  requiresWeight?: boolean;
  gmWeight?: string;
  setGmWeight?: (value: string) => void;
  requiresRarity: boolean;
  gmRarity: string;
  onOpenRarityPicker: () => void;
  idPrefix?: string;
}

export function AssignedItemMetaFields({
  itemName,
  explanation,
  gmCost,
  setGmCost,
  costValid,
  costPlaceholder,
  minimumCost = 0,
  requiresCost = true,
  requiresWeight = false,
  gmWeight = "",
  setGmWeight,
  requiresRarity,
  gmRarity,
  onOpenRarityPicker,
  idPrefix = "assigned-item-meta",
}: AssignedItemMetaFieldsProps) {
  const costId = `${idPrefix}-cost`;
  const weightId = `${idPrefix}-weight`;
  const rarityId = `${idPrefix}-rarity`;

  return (
    <>
      <p className={`${uiTextSizeBody} ${uiTextBody}`}>
        <span className={`${uiWeightMedium} ${colourTextPrimary}`}>{itemName}</span> {explanation}
      </p>

      {requiresCost && (
        <div className={uiStackField}>
          <FormLabel htmlFor={costId} required>
            Cost (Thrones)
          </FormLabel>
          <input
            id={costId}
            type="text"
            required
            aria-invalid={gmCost.trim() !== "" && !costValid}
            inputMode="numeric"
            value={gmCost}
            onChange={(event) => setGmCost(sanitizeMoneyInput(event.target.value))}
            placeholder={costPlaceholder}
            className={editableInputClass(true)}
            autoComplete="off"
          />
          {gmCost.trim() !== "" && !costValid && (
            <p className={uiTextErrorLine}>
              Must be a whole number of {minimumCost.toLocaleString("en-US")} or more.
            </p>
          )}
        </div>
      )}

      {requiresWeight && (
        <div className={uiStackField}>
          <FormLabel htmlFor={weightId} required>
            Weight (kg)
          </FormLabel>
          <input
            id={weightId}
            type="text"
            required
            inputMode="decimal"
            value={gmWeight}
            onChange={(event) => setGmWeight?.(sanitizeWeightInput(event.target.value))}
            placeholder="e.g. 2"
            className={editableInputClass(true)}
            autoComplete="off"
          />
        </div>
      )}

      {requiresRarity && (
        <PickerField
          id={rarityId}
          label="Rarity"
          value={gmRarity}
          placeholder="— Select availability —"
          onClick={onOpenRarityPicker}
          required
        />
      )}
    </>
  );
}
