// src/pages/CharacterSheet/ArmourTab/index.tsx

import { ScreenAction } from "../../../ui/ScreenAction";
import { SwipeTabPanel } from "../../../ui/SwipeTabPanel";
import { SegmentedTabs, type SegmentedTabOption } from "../../../ui/SegmentedTabs";
import { useSwipeableTabs } from "../../../hooks/useSwipeableTabs";
import { ScreenAddButton } from "../../../ui/ScreenAction";
import { useState, useCallback, useMemo } from "react";
import type {
  WornArmourPiece,
  CyberneticItem,
  ArmourCraftsmanship,
  ArcheotechItem,
  TalentEntry,
  TalentsAndTraitsBlock,
} from "../../../types/Character";
import type { ArmourRef } from "../../../data/reference/armourReference";
import type { CampaignCustomItem } from "../../../types/CustomItems";

import { wornApAt, bionicBonusAt } from "./armourHelpers";
import { ARMOUR_LOCATION_LABELS, ARMOUR_LOCATION_ORDER } from "../../../constants/locations";
import { ArmourPicker } from "./ArmourPicker";
import { ForceFieldPicker } from "./ForceFieldPicker";
import { CustomPieceForm } from "./CustomPieceForm";
import { ForceFieldRow } from "./ForceFieldRow";
import { PieceRow } from "./PieceRow";
import { ArcheotechArmourRow } from "./ArcheotechArmourRow";
import { ArcheotechForceFieldRow } from "./ArcheotechForceFieldRow";
import {
  uiTextPlaceholder,
  uiInfoModalWrapper,
  uiStackPage,
  uiStackSection,
  uiSplitRow,
  uiAfterHeadingGap,
} from "../../../ui/styles/editableStyles";
import {
  uiTable,
  uiTableBody,
  uiTableCell,
  uiTableFirstCell,
  uiTableHeaderCell,
  uiTableHeaderRow,
  uiTableNumberCell,
  uiTableNumberHeaderCell,
  uiTableScroll,
} from "../../../ui/styles/tableStyles";
import { SectionHeader } from "../../../ui/SectionHeader";
import { ErrorState } from "../../../ui/ErrorState";
import { InfoModal } from "../../../components/InfoModal";
import { useCampaignCustomItems } from "../../../hooks/useCampaignCustomItems";
import { useCustomItemLibraryActions } from "../../../hooks/useCustomItemLibraryActions";
import { createDraftCustomItem, saveDraftCustomItem } from "../../../services/customItemService";
import { useToast } from "../../../components/Toast";
import { getTraitArmourSources } from "../../../mechanics/traits/traitEffects";
import { IndependentCardGrid } from "../../../ui/layout/IndependentCardGrid";
import {
  armourPieceFromReference,
  buildArmourSnapshot,
  buildFallbackArmourLibraryItem,
  stripArmourKind,
  toCustomArmourData,
} from "./armourSnapshotHelpers";
import { recordComponentRender } from "../../../performance/performanceMetrics";
import type { PatchOptions } from "../../../hooks/useOptimisticOverlay";
import { keepPersonalNotes } from "../../../utils/personalNotes";
import { EmptyListMessage } from "../../../ui/EmptyListMessage";
import { uiWeightStrong } from "../../../ui/styles/typographyStyles";
import { uiGapPair } from "../../../ui/styles/gapStyles";

interface ArmourTabProps {
  campaignId: string;
  characterId: string;
  userId: string | null;
  characterName?: string;
  isDM: boolean;
  armour: WornArmourPiece[];
  toughnessBonus: number;
  editable: boolean;
  onUpdate: (next: WornArmourPiece[], options?: PatchOptions) => void | Promise<boolean | void>;
  cybernetics?: CyberneticItem[];
  archeotech?: ArcheotechItem[];
  onUpdateArcheotech?: (
    next: ArcheotechItem[],
    options?: PatchOptions
  ) => void | Promise<boolean | void>;
  traits?: TalentEntry[];
  talents?: TalentsAndTraitsBlock;
  career?: string;
}

interface EditingArmourDefinition {
  piece: WornArmourPiece;
  libraryItem: CampaignCustomItem<"armour">;
}

type ArmourSection = "worn" | "stowed" | "fields";
const ARMOUR_SECTIONS = ["worn", "stowed", "fields"] as const satisfies readonly ArmourSection[];
const ARMOUR_TABS = [
  { value: "worn", label: "Worn", tone: "sky" },
  { value: "stowed", label: "Stowed", tone: "rose" },
  { value: "fields", label: "Force Fields", tone: "emerald" },
] as const satisfies readonly SegmentedTabOption<ArmourSection>[];
const ARMOUR_TABS_ID = "armour-sections";

export function ArmourTab({
  campaignId,
  characterId,
  userId,
  characterName,
  isDM,
  armour,
  toughnessBonus,
  editable,
  onUpdate,
  cybernetics = [],
  archeotech,
  onUpdateArcheotech,
  traits = [],
  talents,
  career,
}: ArmourTabProps) {
  recordComponentRender("ArmourTab");
  const [activeSection, setActiveSection] = useState<ArmourSection>("worn");
  const {
    containerRef,
    transitionClass,
    switchTo: showSection,
  } = useSwipeableTabs(ARMOUR_SECTIONS, activeSection, setActiveSection);
  const [showPicker, setShowPicker] = useState(false);
  const [showFieldPicker, setShowFieldPicker] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customFormForceField, setCustomFormForceField] = useState(false);
  const [pickerMode, setPickerMode] = useState<"worn" | "stowed">("worn");
  const [editingArmourDefinition, setEditingArmourDefinition] =
    useState<EditingArmourDefinition | null>(null);
  const toast = useToast();
  const {
    publishDefinition: publishArmourDefinition,
    archiveDefinition: archiveArmourDefinition,
    updateAllCopies: updateAllArmourCopies,
    getBusyAction,
  } = useCustomItemLibraryActions<"armour">({ campaignId, userId, itemLabel: "armour" });

  const { items: campaignCustomArmourItems, error: armourError } = useCampaignCustomItems({
    campaignId,
    category: "armour",
    mode: isDM ? "admin" : "picker",
    userId,
    characterId,
    includeArchived: isDM,
    enabled: showPicker || showFieldPicker || armour.some((piece) => !!piece.customLibraryId),
  });
  const campaignCustomArmour = useMemo(
    () => campaignCustomArmourItems as CampaignCustomItem<"armour">[],
    [campaignCustomArmourItems]
  );
  const campaignCustomArmourById = useMemo(
    () => new Map(campaignCustomArmour.map((item) => [item.id, item])),
    [campaignCustomArmour]
  );

  const addPiece = useCallback(
    (piece: WornArmourPiece) => {
      if (!editable) return;
      const nextPiece = piece.isForceField
        ? piece
        : { ...piece, craftsmanship: piece.craftsmanship ?? ("Common" as const) };
      onUpdate(
        [
          ...armour,
          { ...nextPiece, worn: piece.isForceField ? piece.worn : pickerMode === "worn" },
        ],
        { optimistic: true }
      );
      setShowCustomForm(false);
    },
    [editable, armour, onUpdate, pickerMode]
  );

  const fromReference = useCallback(
    (ref: ArmourRef, craftsmanship: ArmourCraftsmanship = "Common") => {
      addPiece(armourPieceFromReference(crypto.randomUUID(), ref, craftsmanship));
    },
    [addPiece]
  );

  const addCustomPiece = useCallback(
    async (piece: WornArmourPiece) => {
      if (!editable) return;
      if (!userId) {
        toast.error("You must be signed in to create campaign custom armour.");
        return;
      }

      try {
        const data = toCustomArmourData(piece);
        const { customItemId, versionId } = await createDraftCustomItem({
          campaignId,
          category: "armour",
          creator: { userId, characterId, characterName },
          data,
        });

        await onUpdate([
          ...armour,
          buildArmourSnapshot(
            piece.id,
            piece.isForceField ? piece.worn : pickerMode === "worn",
            data,
            customItemId,
            versionId
          ),
        ]);
        setShowCustomForm(false);
        if (customFormForceField) setShowFieldPicker(true);
        else setShowPicker(true);
        toast.success("Custom armour saved as a campaign draft.");
      } catch (err) {
        console.error("Failed to create custom armour:", err);
        toast.error("Failed to save custom armour.");
      }
    },
    [
      armour,
      campaignId,
      characterId,
      characterName,
      customFormForceField,
      editable,
      onUpdate,
      pickerMode,
      toast,
      userId,
    ]
  );

  const addArmourFromLibrary = useCallback(
    (libraryItem: CampaignCustomItem<"armour">, wornState = pickerMode === "worn") => {
      if (!editable) return;
      if (libraryItem.data.armourKind !== "worn") return;

      const versionId =
        libraryItem.status === "published"
          ? libraryItem.publishedVersionId
          : (libraryItem.draftVersionId ?? libraryItem.latestVersionId);

      if (!versionId) {
        toast.error("This custom armour has no usable version.");
        return;
      }

      onUpdate(
        [
          ...armour,
          buildArmourSnapshot(
            crypto.randomUUID(),
            wornState,
            libraryItem.data,
            libraryItem.id,
            versionId
          ),
        ],
        { optimistic: true }
      );
    },
    [armour, editable, onUpdate, pickerMode, toast]
  );

  const saveEditedArmourDefinition = useCallback(
    async (piece: WornArmourPiece) => {
      if (!editingArmourDefinition || !userId) return;

      try {
        const data = toCustomArmourData(piece);
        const versionId = await saveDraftCustomItem({
          campaignId,
          customItemId: editingArmourDefinition.libraryItem.id,
          category: "armour",
          editor: { userId, characterId, characterName },
          data,
        });
        const updatedArmour = armour.map((armourPiece) =>
          armourPiece.id === editingArmourDefinition.piece.id
            ? keepPersonalNotes(
                buildArmourSnapshot(
                  armourPiece.id,
                  armourPiece.worn,
                  data,
                  editingArmourDefinition.libraryItem.id,
                  versionId
                ),
                armourPiece
              )
            : armourPiece
        );

        await onUpdate(updatedArmour);
        setEditingArmourDefinition(null);
        toast.success("Custom armour draft updated.");
      } catch (err) {
        console.error("Failed to update custom armour definition:", err);
        toast.error("Failed to update custom armour definition.");
      }
    },
    [
      armour,
      campaignId,
      characterId,
      characterName,
      editingArmourDefinition,
      onUpdate,
      toast,
      userId,
    ]
  );

  const toggleWorn = useCallback(
    (id: string) => {
      if (!editable) return;
      onUpdate(
        armour.map((p) => (p.id === id ? { ...p, worn: !p.worn } : p)),
        { optimistic: true }
      );
    },
    [editable, armour, onUpdate]
  );

  const removePiece = useCallback(
    (id: string) => {
      if (!editable) return;
      return onUpdate(armour.filter((p) => p.id !== id));
    },
    [editable, armour, onUpdate]
  );

  const addUpgradeToArmour = useCallback(
    (pieceId: string, upgradeId: string) => {
      if (!editable) return;
      onUpdate(
        armour.map((piece) =>
          piece.id === pieceId
            ? { ...piece, upgrades: [...(piece.upgrades ?? []), upgradeId] }
            : piece
        ),
        { optimistic: true }
      );
    },
    [armour, editable, onUpdate]
  );

  const removeUpgradeFromArmour = useCallback(
    (pieceId: string, upgradeId: string) => {
      if (!editable) return;
      return onUpdate(
        armour.map((piece) =>
          piece.id === pieceId
            ? { ...piece, upgrades: (piece.upgrades ?? []).filter((id) => id !== upgradeId) }
            : piece
        )
      );
    },
    [armour, editable, onUpdate]
  );

  const toggleForceField = useCallback(
    (id: string) => {
      if (!editable) return;
      const field = armour.find((p) => p.id === id);
      if (!field) return;
      const activating = !field.worn;
      onUpdate(
        armour.map((p) => {
          if (!p.isForceField) return p;
          if (activating) return { ...p, worn: p.id === id };
          return p.id === id ? { ...p, worn: false } : p;
        }),
        { optimistic: true }
      );
    },
    [editable, armour, onUpdate]
  );

  const updateSpareCells = useCallback(
    (id: string, value: number) => {
      if (!editable) return;
      onUpdate(
        armour.map((p) => (p.id === id ? { ...p, spareCells: value } : p)),
        { optimistic: true }
      );
    },
    [editable, armour, onUpdate]
  );

  const regularArmour = armour.filter((p) => !p.isForceField);
  const forceFields = armour
    .filter((p) => p.isForceField)
    .sort((a, b) => a.name.localeCompare(b.name));
  const worn = regularArmour.filter((p) => p.worn).sort((a, b) => a.name.localeCompare(b.name));
  const stowed = regularArmour.filter((p) => !p.worn).sort((a, b) => a.name.localeCompare(b.name));

  const archeotechArmourItems = (archeotech ?? []).filter((a) => a.type === "Armour");
  const archeotechArmourWorn = archeotechArmourItems.filter((a) => a.equipped);
  const archeotechArmourStowed = archeotechArmourItems.filter((a) => !a.equipped);
  const archeotechForceFieldItems = (archeotech ?? []).filter((a) => a.type === "Force Field");

  const toggleEquipArcheotech = useCallback(
    (id: string) => {
      if (!editable || !onUpdateArcheotech) return;
      onUpdateArcheotech(
        (archeotech ?? []).map((a) => (a.id === id ? { ...a, equipped: !a.equipped } : a)),
        { optimistic: true }
      );
    },
    [editable, archeotech, onUpdateArcheotech]
  );

  const removeArcheotech = useCallback(
    (id: string) => {
      if (!editable || !onUpdateArcheotech) return;
      return onUpdateArcheotech((archeotech ?? []).filter((a) => a.id !== id));
    },
    [editable, archeotech, onUpdateArcheotech]
  );

  const getLibraryItemForPiece = useCallback(
    (piece: WornArmourPiece) => {
      const linkedLibraryItem = piece.customLibraryId
        ? campaignCustomArmourById.get(piece.customLibraryId)
        : undefined;
      return (
        linkedLibraryItem ??
        (piece.customLibraryId
          ? buildFallbackArmourLibraryItem({
              campaignId,
              piece,
              userId,
              characterId,
              characterName,
            })
          : undefined)
      );
    },
    [campaignCustomArmourById, campaignId, characterId, characterName, userId]
  );

  const renderArmourRow = useCallback(
    (piece: WornArmourPiece, wornState: boolean) => {
      const libraryItem = getLibraryItemForPiece(piece);
      const canEditDefinition =
        !!libraryItem &&
        !piece.isForceField &&
        editable &&
        (isDM || (!!userId && libraryItem.creator.userId === userId));
      const rowBusyAction = libraryItem ? getBusyAction(libraryItem.id) : null;

      return (
        <PieceRow
          key={piece.id}
          piece={piece}
          editable={editable}
          worn={wornState}
          libraryItem={libraryItem}
          isDM={isDM && editable}
          canEditDefinition={canEditDefinition}
          busyAction={rowBusyAction}
          onEditDefinition={() => libraryItem && setEditingArmourDefinition({ piece, libraryItem })}
          onPublish={() => libraryItem && publishArmourDefinition(libraryItem)}
          onArchive={() => libraryItem && archiveArmourDefinition(libraryItem)}
          onUpdateAllCopies={() => libraryItem && updateAllArmourCopies(libraryItem)}
          onToggle={toggleWorn}
          onRemove={removePiece}
          onAddUpgrade={addUpgradeToArmour}
          onRemoveUpgrade={removeUpgradeFromArmour}
        />
      );
    },
    [
      archiveArmourDefinition,
      addUpgradeToArmour,
      editable,
      getBusyAction,
      getLibraryItemForPiece,
      isDM,
      publishArmourDefinition,
      removePiece,
      removeUpgradeFromArmour,
      toggleWorn,
      updateAllArmourCopies,
      userId,
    ]
  );

  const renderForceFieldRow = useCallback(
    (piece: WornArmourPiece) => {
      const libraryItem = getLibraryItemForPiece(piece);
      const rowBusyAction = libraryItem ? getBusyAction(libraryItem.id) : null;

      return (
        <ForceFieldRow
          key={piece.id}
          piece={piece}
          editable={editable}
          libraryItem={libraryItem}
          isDM={isDM && editable}
          canEditDefinition={false}
          busyAction={rowBusyAction}
          onPublish={() => libraryItem && publishArmourDefinition(libraryItem)}
          onArchive={() => libraryItem && archiveArmourDefinition(libraryItem)}
          onUpdateAllCopies={() => libraryItem && updateAllArmourCopies(libraryItem)}
          onToggle={toggleForceField}
          onRemove={removePiece}
          onUpdateSpareCells={updateSpareCells}
        />
      );
    },
    [
      archiveArmourDefinition,
      editable,
      getBusyAction,
      getLibraryItemForPiece,
      isDM,
      publishArmourDefinition,
      removePiece,
      toggleForceField,
      updateAllArmourCopies,
      updateSpareCells,
    ]
  );

  const openArmourPicker = (mode: "worn" | "stowed") => {
    setPickerMode(mode);
    setShowPicker(true);
  };

  if (armourError) {
    return <ErrorState>Unable to load custom armour items.</ErrorState>;
  }

  const effectiveTalents = talents ?? { homeworld: "", talents: [], traits };
  const traitArmourSources = getTraitArmourSources(effectiveTalents, career);
  const traitArmourBonus = traitArmourSources.reduce((total, source) => total + source.amount, 0);
  const bionicLocations = ARMOUR_LOCATION_ORDER.filter(
    (loc) => bionicBonusAt(loc, cybernetics) > 0
  );
  const hasMisc = traitArmourBonus > 0 || bionicLocations.length > 0;

  return (
    <div className={uiStackPage}>
      <section>
        <SectionHeader>Location Summary</SectionHeader>
        <div className={uiAfterHeadingGap}>
          <div className={uiTableScroll}>
            <table className={`${uiTable} lg:table-fixed`} aria-label="Armour location summary">
              <thead>
                <tr className={uiTableHeaderRow}>
                  <th
                    scope="col"
                    className={`${uiTableHeaderCell} ${uiTableFirstCell} text-left lg:w-32`}
                  >
                    Location
                  </th>
                  <th scope="col" className={uiTableNumberHeaderCell}>
                    TB
                  </th>
                  <th scope="col" className={uiTableNumberHeaderCell}>
                    AP
                  </th>
                  <th scope="col" className={uiTableNumberHeaderCell}>
                    <span className={`inline-flex items-center ${uiGapPair}`}>
                      Misc
                      {hasMisc && (
                        <span className={uiInfoModalWrapper}>
                          <InfoModal
                            title="Misc Bonuses"
                            content={
                              <>
                                {traitArmourSources.map((source) => (
                                  <p key={`${source.kind}:${source.name}`}>
                                    {source.name} ({source.type}): +{source.amount} to all
                                    locations.
                                  </p>
                                ))}
                                {bionicLocations.length > 0 && (
                                  <p>
                                    Bionic: +2 at{" "}
                                    {bionicLocations
                                      .map((l) => ARMOUR_LOCATION_LABELS[l])
                                      .join(", ")}
                                    .
                                  </p>
                                )}
                              </>
                            }
                          />
                        </span>
                      )}
                    </span>
                  </th>
                  <th scope="col" className={uiTableNumberHeaderCell}>
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className={uiTableBody}>
                {ARMOUR_LOCATION_ORDER.map((loc) => {
                  const regularAp = wornApAt(regularArmour, loc);
                  const nonStackingArcheotechAp = archeotechArmourWorn
                    .filter((a) => !a.stacks && (a.locations ?? []).includes(loc))
                    .reduce((max, a) => Math.max(max, a.ap ?? 0), 0);
                  const stackingAp = archeotechArmourWorn
                    .filter((a) => a.stacks && (a.locations ?? []).includes(loc))
                    .reduce((sum, a) => sum + (a.ap ?? 0), 0);
                  const ap = Math.max(regularAp, nonStackingArcheotechAp) + stackingAp;
                  const bionic = bionicBonusAt(loc, cybernetics);
                  const misc = bionic + traitArmourBonus;
                  const total = ap + toughnessBonus + misc;
                  return (
                    <tr key={loc}>
                      <td className={`${uiTableCell} ${uiTableFirstCell}`}>
                        {ARMOUR_LOCATION_LABELS[loc]}
                      </td>
                      <td className={uiTableNumberCell}>{toughnessBonus}</td>
                      <td className={uiTableNumberCell}>+{ap}</td>
                      <td className={`${uiTableNumberCell} ${misc > 0 ? "" : uiTextPlaceholder}`}>
                        {misc > 0 ? `+${misc}` : "-"}
                      </td>
                      <td className={`${uiTableNumberCell} ${uiWeightStrong}`}>{total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div ref={containerRef} className={uiStackPage}>
        <div className="lg:hidden">
          <SegmentedTabs
            id={ARMOUR_TABS_ID}
            ariaLabel="Armour sections"
            options={ARMOUR_TABS}
            value={activeSection}
            onChange={showSection}
          />
        </div>

        <SwipeTabPanel
          as="section"
          groupId={ARMOUR_TABS_ID}
          value="worn"
          active={activeSection === "worn"}
          transitionClass={transitionClass}
          showOnLarge
          className={uiStackSection}
        >
          <div className={uiSplitRow}>
            <SectionHeader>Worn</SectionHeader>
            <ScreenAction
              label={editable ? "Equip Armour" : "View"}
              view={!editable}
              onClick={() => openArmourPicker("worn")}
            />
          </div>
          {worn.length === 0 && archeotechArmourWorn.length === 0 && (
            <EmptyListMessage flush>No armour worn.</EmptyListMessage>
          )}
          {worn.length > 0 && (
            <IndependentCardGrid items={worn.map((piece) => renderArmourRow(piece, true))} />
          )}
          {archeotechArmourWorn.length > 0 && (
            <IndependentCardGrid
              items={archeotechArmourWorn.map((item) => (
                <ArcheotechArmourRow
                  key={item.id}
                  item={item}
                  editable={editable}
                  onToggleEquip={() => toggleEquipArcheotech(item.id)}
                  onRemove={() => removeArcheotech(item.id)}
                />
              ))}
            />
          )}
        </SwipeTabPanel>

        <SwipeTabPanel
          as="section"
          groupId={ARMOUR_TABS_ID}
          value="stowed"
          active={activeSection === "stowed"}
          transitionClass={transitionClass}
          showOnLarge
          className={uiStackSection}
        >
          <div className={uiSplitRow}>
            <SectionHeader>Stowed</SectionHeader>
            <ScreenAction
              label={editable ? "Stow Armour" : "View"}
              view={!editable}
              onClick={() => openArmourPicker("stowed")}
            />
          </div>
          {stowed.length === 0 && archeotechArmourStowed.length === 0 && (
            <EmptyListMessage flush>No armour stowed.</EmptyListMessage>
          )}
          {stowed.length > 0 && (
            <IndependentCardGrid items={stowed.map((piece) => renderArmourRow(piece, false))} />
          )}
          {archeotechArmourStowed.length > 0 && (
            <IndependentCardGrid
              items={archeotechArmourStowed.map((item) => (
                <ArcheotechArmourRow
                  key={item.id}
                  item={item}
                  editable={editable}
                  onToggleEquip={() => toggleEquipArcheotech(item.id)}
                  onRemove={() => removeArcheotech(item.id)}
                />
              ))}
            />
          )}
        </SwipeTabPanel>

        <SwipeTabPanel
          as="section"
          groupId={ARMOUR_TABS_ID}
          value="fields"
          active={activeSection === "fields"}
          transitionClass={transitionClass}
          showOnLarge
          className={uiStackSection}
        >
          <div className={uiSplitRow}>
            <SectionHeader>Force Fields</SectionHeader>
            <ScreenAddButton
              editable={editable}
              add="Add Force Field"
              view="View Force Fields"
              onClick={() => setShowFieldPicker(true)}
            />
          </div>
          {forceFields.length === 0 && archeotechForceFieldItems.length === 0 && (
            <EmptyListMessage flush>No force field equipped.</EmptyListMessage>
          )}
          {forceFields.length > 0 && (
            <IndependentCardGrid items={forceFields.map(renderForceFieldRow)} />
          )}
          {archeotechForceFieldItems.map((item) => (
            <ArcheotechForceFieldRow
              key={item.id}
              item={item}
              editable={editable}
              onToggleEquip={() => toggleEquipArcheotech(item.id)}
              onRemove={() => removeArcheotech(item.id)}
            />
          ))}
        </SwipeTabPanel>
      </div>

      {editable && showCustomForm && (
        <CustomPieceForm
          title={customFormForceField ? "Custom Force Field" : "Custom Piece"}
          forceField={customFormForceField}
          onAdd={addCustomPiece}
          onCancel={() => {
            setShowCustomForm(false);
            if (customFormForceField) setShowFieldPicker(true);
            else setShowPicker(true);
          }}
        />
      )}

      {editingArmourDefinition && (
        <CustomPieceForm
          title="Edit Custom Armour"
          submitLabel="Save Draft"
          initialPiece={{
            id: editingArmourDefinition.piece.id,
            worn: editingArmourDefinition.piece.worn,
            ...stripArmourKind(editingArmourDefinition.libraryItem.data),
            customLibraryId: editingArmourDefinition.libraryItem.id,
            customLibraryVersionId:
              editingArmourDefinition.libraryItem.draftVersionId ??
              editingArmourDefinition.libraryItem.latestVersionId,
          }}
          onAdd={saveEditedArmourDefinition}
          onCancel={() => setEditingArmourDefinition(null)}
        />
      )}

      {showPicker && (
        <ArmourPicker
          editable={editable}
          customItems={campaignCustomArmour.filter((item) => item.status !== "archived")}
          onSelect={fromReference}
          onSelectCustomItem={(item) => addArmourFromLibrary(item)}
          onCustom={() => {
            setCustomFormForceField(false);
            setShowCustomForm(true);
          }}
          onClose={() => setShowPicker(false)}
          suspended={showCustomForm && !customFormForceField}
        />
      )}
      {showFieldPicker && (
        <ForceFieldPicker
          editable={editable}
          customItems={campaignCustomArmour.filter((item) => item.status !== "archived")}
          onSelect={(ref, craftsmanship) => {
            fromReference(ref, craftsmanship);
          }}
          onSelectCustomItem={(item) => addArmourFromLibrary(item, true)}
          onCustom={() => {
            setCustomFormForceField(true);
            setShowCustomForm(true);
          }}
          onClose={() => setShowFieldPicker(false)}
          suspended={showCustomForm && customFormForceField}
        />
      )}
    </div>
  );
}
