import type { ReactNode } from "react";
import { sanitizeMoneyInput } from "../format/moneyFormat";
import { sanitizeWeightInput } from "../format/weightFormat";
import { uiTextBody } from "../styles/editableStyles";
import { FormField } from "../../components/FormField";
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
        <FormField
          id={costId}
          label="Cost (Thrones)"
          required
          inputMode="numeric"
          value={gmCost}
          onChange={setGmCost}
          liveTransform={sanitizeMoneyInput}
          placeholder={costPlaceholder}
          error={
            gmCost.trim() !== "" && !costValid
              ? `Must be a whole number of ${minimumCost.toLocaleString("en-US")} or more.`
              : undefined
          }
        />
      )}

      {requiresWeight && (
        <FormField
          id={weightId}
          label="Weight (kg)"
          required
          inputMode="decimal"
          value={gmWeight}
          onChange={(value) => setGmWeight?.(value)}
          liveTransform={sanitizeWeightInput}
          placeholder="e.g. 2"
        />
      )}

      {requiresRarity && (
        <PickerField
          id={rarityId}
          label="Rarity"
          value={gmRarity}
          placeholder="Select availability"
          onClick={onOpenRarityPicker}
          required
        />
      )}
    </>
  );
}
