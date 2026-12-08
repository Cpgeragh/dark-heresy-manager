import { CardSection } from "../../../ui/CardSection";
import { useState } from "react";
import type { WornArmourPiece } from "../../../types/Character";
import { uiStackList } from "../../../ui/styles/editableStyles";
import { StateToggleButton } from "../../../ui/buttons/StateToggleButton";
import { OwnedEntryRow } from "../../../ui/OwnedEntryRow";
import { entryNotesLine } from "../../../ui/entryNotesLine";
import { ItemMetaChips } from "../../../ui/chips/ItemMetaChips";
import { StatChip } from "../../../ui/chips/StatChip";
import { InfoModal } from "../../../components/InfoModal";
import { InfoParagraph } from "../../../ui/InfoSection";
import {
  apBreakdown,
  armourCraftsmanshipDescription,
  compatibleArmourUpgrades,
  effectiveArmourWeight,
} from "./armourHelpers";
import { locationLabel } from "../../../utils/armourLocations";
import { ARMOUR_REFERENCE } from "../../../data/reference/armourReference";
import { ArmourQualitiesContent } from "./ArmourQualitiesContent";
import type { CustomItemLibraryActionProps } from "../../../types/CustomItemActions";
import { AddButton } from "../../../ui/buttons/AddButton";
import { ViewButton } from "../../../ui/buttons/ViewButton";
import { ARMOUR_UPGRADE_REFERENCE } from "../../../data/reference/armourUpgradeReference";
import { ArmourUpgradeCard, ArmourUpgradePicker } from "./ArmourUpgradePicker";
import { recordComponentRender } from "../../../performance/performanceMetrics";
import { EmptyListMessage } from "../../../ui/EmptyListMessage";

interface Props extends CustomItemLibraryActionProps<"armour"> {
  piece: WornArmourPiece;
  editable: boolean;
  worn: boolean;
  onToggle: (id: string) => void;
  onRemove: (id: string) => unknown;
  onAddUpgrade: (pieceId: string, upgradeId: string) => void;
  onRemoveUpgrade: (pieceId: string, upgradeId: string) => unknown;
  /** Drawn in a picker: a closed card that `onSelect` chooses. */
  preview?: boolean;
  onSelect?: () => void | Promise<unknown>;
}

export function PieceRow({
  piece,
  editable,
  worn,
  libraryItem,
  isDM = false,
  canEditDefinition = false,
  busyAction = null,
  onEditDefinition,
  onPublish,
  onArchive,
  onUpdateAllCopies,
  onToggle,
  onRemove,
  onAddUpgrade,
  onRemoveUpgrade,
  preview,
  onSelect,
}: Props) {
  recordComponentRender(preview ? "ArmourPiecePreviewRow" : "ArmourPieceRow");
  const [showUpgradePicker, setShowUpgradePicker] = useState(false);
  const apDesc = apBreakdown(piece);
  const craftsmanship = piece.craftsmanship ?? "Common";

  const ref = ARMOUR_REFERENCE.find((r) => r.id === piece.referenceId);
  const qualities = piece.qualities ?? ref?.qualities ?? [];
  const notes = piece.notes ?? ref?.notes;
  const upgradeIds = piece.upgrades ?? [];
  const upgradeRefs = ARMOUR_UPGRADE_REFERENCE.filter((upgrade) => upgradeIds.includes(upgrade.id));
  const compatible = compatibleArmourUpgrades(piece);
  const addableCompatible = compatible.filter((upgrade) => !upgradeIds.includes(upgrade.id));

  return (
    <>
      <OwnedEntryRow
        name={piece.name}
        editable={editable}
        collapsible
        preview={preview}
        onSelect={onSelect}
        inactive={!worn}
        information={
          piece.description ? <InfoParagraph>{piece.description}</InfoParagraph> : undefined
        }
        chips={
          <>
            <StatChip label="Location" value={locationLabel(piece.locations)} />
            <StatChip label="AP" value={apDesc} />
            <ItemMetaChips
              bare
              weight={effectiveArmourWeight(piece, upgradeRefs)}
              value={piece.value}
              availability={piece.availability}
              source={piece.source}
            />
          </>
        }
        lines={{
          notes: entryNotesLine(piece.name, piece.itemNotes, {
            collection: "armour",
            id: piece.id,
            notes: piece.personalNotes,
            editable,
          }),
          craftsmanship:
            preview && !libraryItem
              ? undefined
              : {
                  value: craftsmanship,
                  info: (
                    <InfoModal
                      title={`${craftsmanship} Armour`}
                      content={armourCraftsmanshipDescription(craftsmanship)}
                    />
                  ),
                },
          qualities: {
            value: qualities.length > 0 ? qualities.join(", ") : undefined,
            info:
              qualities.length > 0 ? (
                <InfoModal
                  title={`${piece.name} Qualities`}
                  content={<ArmourQualitiesContent qualities={qualities} />}
                />
              ) : undefined,
          },
          rules: {
            info: notes ? (
              <InfoModal
                title={`${piece.name} Rules`}
                content={<InfoParagraph>{notes}</InfoParagraph>}
              />
            ) : undefined,
          },
        }}
        actions={
          <StateToggleButton
            active={worn}
            activeLabel="Stow"
            inactiveLabel="Wear"
            activeBusyLabel="Stowing"
            inactiveBusyLabel="Wearing"
            statusLabel="Worn"
            disabled={false}
            editable={editable}
            onChange={() => onToggle(piece.id)}
          />
        }
        body={
          upgradeRefs.length > 0 || addableCompatible.length > 0 ? (
            <CardSection
              title="Upgrades"
              action={
                <>
                  {editable ? (
                    <AddButton
                      label="Add Upgrade"
                      borderless
                      size="sm"
                      onClick={() => setShowUpgradePicker(true)}
                    />
                  ) : (
                    <ViewButton
                      label="View Upgrades"
                      borderless
                      size="sm"
                      onClick={() => setShowUpgradePicker(true)}
                    />
                  )}
                </>
              }
            >
              {upgradeRefs.length === 0 ? (
                <EmptyListMessage flush size="small">
                  None fitted
                </EmptyListMessage>
              ) : (
                <div className={uiStackList}>
                  {upgradeRefs.map((upgrade) => (
                    <ArmourUpgradeCard
                      key={upgrade.id}
                      upgrade={upgrade}
                      editable={editable}
                      onRemove={(upgradeId) => onRemoveUpgrade(piece.id, upgradeId)}
                    />
                  ))}
                </div>
              )}
            </CardSection>
          ) : undefined
        }
        library={{
          libraryItem,
          isDM,
          canEditDefinition,
          busyAction,
          onEditDefinition,
          onPublish,
          onArchive,
          onUpdateAllCopies,
        }}
        removal={{ kind: "Armour Piece", onRemove: () => onRemove(piece.id) }}
      />

      {showUpgradePicker && (
        <ArmourUpgradePicker
          upgrades={editable ? addableCompatible : compatible}
          editable={editable}
          onSelect={(upgradeId) => {
            onAddUpgrade(piece.id, upgradeId);
          }}
          onClose={() => setShowUpgradePicker(false)}
        />
      )}
    </>
  );
}
