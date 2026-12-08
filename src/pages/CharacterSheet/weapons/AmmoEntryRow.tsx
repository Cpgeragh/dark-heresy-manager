import type { WeaponAmmoEntry } from "../../../types/Character";
import {
  resolveAmmoReference,
  RECHARGING_POWER_PACKS_TEXT,
  formatAmmoName,
  isChargePackAmmoName,
  type AmmoRef,
} from "../../../data/reference/ammoReference";
import { RemoveEntryButton } from "../../../ui/RemoveEntryButton";
import { NestedChip } from "../../../ui/chips/Chip";
import { NestedItemMetaChips } from "../../../ui/chips/ItemMetaChips";
import { QuantityControl } from "../../../ui/QuantityControl";
import { CellControl, EntryCell } from "../../../ui/EntryCell";
import { formatWeightForDisplay } from "../../../ui/format/weightFormat";
import { WeightIcon } from "../../../ui/icons/WeightIcon";
import {
  uiChipRow,
  uiSplitRow,
  uiItemName,
  uiTextDescription,
  uiStackField,
  uiStackBody,
} from "../../../ui/styles/editableStyles";
import { InfoModal } from "../../../components/InfoModal";
import { EntryDetailLine } from "../../../ui/EntryDetailLine";
import type { AmmoTrackingMode } from "./weaponHelpers";
import { formatAmmoWeight } from "./formatAmmoWeight";
import { recordComponentRender } from "../../../performance/performanceMetrics";
import {
  colourDotIdle,
  colourDotLoaded,
  colourHoverLoadedDot,
  colourTextPrimary,
} from "../../../ui/styles/colourTokens";
import { uiDisabledControl, uiFocusRing, uiPressFeedback } from "../../../ui/styles/buttonStyles";
import { uiIconSize } from "../../../ui/styles/iconStyles";
import { uiTextSizeBody, uiTextSizeTiny } from "../../../ui/styles/textSizeStyles";
import { uiCapsLabel, uiWeightStrong } from "../../../ui/styles/typographyStyles";
import { uiGapPair, uiGapBeside } from "../../../ui/styles/gapStyles";
import { uiCornerRound } from "../../../ui/styles/shapeStyles";

/** The Rules line of an ammunition type: its description, and the Recharging Power Packs rule for a charge pack. */
function AmmoRulesLine({
  ammoRef,
  displayName,
  interactive = false,
}: {
  ammoRef?: AmmoRef;
  displayName: string;
  /** The cell is chosen by a tap, so the Rules icon must keep working on its own. */
  interactive?: boolean;
}) {
  const isChargePack = isChargePackAmmoName(displayName);
  if (!ammoRef?.description && !isChargePack) return null;
  const info = (
    <InfoModal
      title={displayName}
      content={
        <div className={uiStackBody}>
          {ammoRef?.description && <p className={uiTextDescription}>{ammoRef.description}</p>}
          {isChargePack && (
            <div className={uiStackField}>
              <p className={`${uiTextSizeBody} ${uiWeightStrong} ${colourTextPrimary}`}>
                Recharging Power Packs
              </p>
              <p className={uiTextDescription}>{RECHARGING_POWER_PACKS_TEXT}</p>
            </div>
          )}
        </div>
      }
    />
  );
  return (
    <EntryDetailLine label="Rules" info={interactive ? <CellControl>{info}</CellControl> : info} />
  );
}

// ─── Ammo Picker Card ─────────────────────────────────────────────────────────

/** One ammunition type in the Ammo picker: the sheet's ammunition cell without what only an owned entry has. */
export function AmmoPickerCard({
  ammo,
  disabled = false,
  onSelect,
}: {
  ammo: AmmoRef;
  /** The type is already on this weapon, so it cannot be chosen again. */
  disabled?: boolean;
  onSelect?: () => unknown;
}) {
  const displayName = formatAmmoName(ammo.name);

  return (
    <EntryCell label={displayName} onSelect={onSelect} disabled={disabled}>
      <div className={uiSplitRow}>
        <span className={`${uiItemName} truncate`}>{displayName}</span>
      </div>
      <div className={`${uiChipRow} items-center ${uiTextSizeTiny}`}>
        <NestedItemMetaChips
          value={ammo.cost}
          purchaseAmount={ammo.purchaseAmount}
          availability={ammo.availability}
          bare
        />
      </div>
      <AmmoRulesLine ammoRef={ammo} displayName={displayName} interactive={Boolean(onSelect)} />
    </EntryCell>
  );
}

// ─── Ammo Entry Row ───────────────────────────────────────────────────────────

export function AmmoEntryRow({
  entry,
  isLoaded,
  editable,
  clipSize,
  ammoTracking,
  weightKg,
  onSetLoaded,
  onRemove,
  onUpdateClips,
  onUpdateRounds,
  onSetLooseRounds,
}: {
  entry: WeaponAmmoEntry;
  isLoaded: boolean;
  editable: boolean;
  clipSize?: string;
  ammoTracking: AmmoTrackingMode;
  weightKg?: number;
  onSetLoaded: () => void;
  onRemove: () => unknown;
  onUpdateClips: (qty: number) => void;
  onUpdateRounds: (qty: number) => void;
  onSetLooseRounds: (qty: number) => void;
}) {
  recordComponentRender("AmmoEntryRow");
  const ammoRef = entry.referenceId ? resolveAmmoReference(entry.referenceId) : undefined;
  const displayName = formatAmmoName(ammoRef?.name ?? entry.name);
  const clipSizeNumber = parseFloat(clipSize ?? "0") || 0;
  const looseRoundCount = entry.rounds + entry.clips * (clipSizeNumber || 1);
  const clipSizeLabel =
    clipSize && clipSize !== "0" && clipSize !== "—" && clipSize !== "N/A"
      ? `${clipSize}/clip`
      : undefined;
  const visibleClipSizeLabel = ammoTracking === "clip" ? clipSizeLabel : undefined;

  return (
    <EntryCell>
      {/* Name row */}
      <div className={`${uiSplitRow}`}>
        <div className={`flex items-center ${uiGapPair} min-w-0`}>
          <button
            type="button"
            onClick={editable ? onSetLoaded : undefined}
            disabled={!editable}
            aria-label={isLoaded ? `${displayName} loaded` : `Mark ${displayName} as loaded`}
            title={isLoaded ? "Loaded" : "Mark as loaded"}
            className={`${uiIconSize.px10} ${uiCornerRound} shrink-0 transition ${
              isLoaded
                ? colourDotLoaded
                : editable
                  ? `${colourDotIdle} ${colourHoverLoadedDot}`
                  : colourDotIdle
            } ${uiPressFeedback(editable)} ${uiFocusRing} ${uiDisabledControl}`}
          />
          <span className={`${uiItemName} truncate`}>{displayName}</span>
          {isLoaded && (
            <NestedChip colour="green" className={`${uiCapsLabel} shrink-0`}>
              Loaded
            </NestedChip>
          )}
        </div>
        {editable && (
          <RemoveEntryButton
            kind="Ammunition"
            name={displayName}
            from="this weapon"
            onRemove={onRemove}
          />
        )}
      </div>

      {(ammoRef || visibleClipSizeLabel || weightKg !== undefined) && (
        <div className={`${uiChipRow} items-center ${uiTextSizeTiny}`}>
          {visibleClipSizeLabel && <NestedChip colour="slate">{visibleClipSizeLabel}</NestedChip>}
          {ammoRef && (
            <NestedItemMetaChips
              value={ammoRef.cost}
              purchaseAmount={ammoRef.purchaseAmount}
              availability={ammoRef.availability}
              bare
            />
          )}
          <NestedChip colour="slate">
            <WeightIcon className={`${uiIconSize.inline} shrink-0`} />
            <span>{formatWeightForDisplay(formatAmmoWeight(weightKg ?? 0))}</span>
          </NestedChip>
        </div>
      )}

      <AmmoRulesLine ammoRef={ammoRef} displayName={displayName} />

      {/* Count */}
      <div className={`flex items-center ${uiGapBeside}`}>
        {ammoTracking === "loose" ? (
          <EntryDetailLine
            label="Rounds"
            value={
              <QuantityControl
                quantity={looseRoundCount}
                editable={editable}
                size="xs"
                onUpdate={onSetLooseRounds}
              />
            }
          />
        ) : (
          <div className={`flex flex-col items-start ${uiStackField}`}>
            <EntryDetailLine
              label="Clips"
              value={
                <QuantityControl
                  quantity={entry.clips}
                  editable={editable}
                  size="xs"
                  onUpdate={onUpdateClips}
                />
              }
            />
            <EntryDetailLine
              label="Rounds"
              value={
                <QuantityControl
                  quantity={entry.rounds}
                  editable={editable}
                  size="xs"
                  onUpdate={onUpdateRounds}
                />
              }
            />
          </div>
        )}
      </div>
    </EntryCell>
  );
}
