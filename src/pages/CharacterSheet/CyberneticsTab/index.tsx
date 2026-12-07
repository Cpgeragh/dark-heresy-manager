// src/pages/CharacterSheet/CyberneticsTab/index.tsx

import { SwipeTabPanel } from "../../../ui/SwipeTabPanel";
import { SegmentedTabs, type SegmentedTabOption } from "../../../ui/SegmentedTabs";
import { useSwipeableTabs } from "../../../hooks/useSwipeableTabs";
import { ScreenAddButton } from "../../../ui/ScreenAction";
import { useState, useCallback, useMemo } from "react";
import type {
  CyberneticItem,
  CyberneticCraftsmanship,
  ArmourLocationKey,
  RangedWeapon,
  MeleeWeapon,
  WeaponCraftsmanship,
  Character,
} from "../../../types/Character";
import type { CyberneticRef } from "../../../data/reference/cyberneticsReference";
import type { RangedWeaponRef, MeleeWeaponRef } from "../../../data/reference/weaponReference";
import type { CampaignCustomItem } from "../../../types/CustomItems";
import type { ArcheotechItem } from "../../../types/Character";
import { ImplantPicker } from "./ImplantPicker";
import { ImplantRow } from "./ImplantRow";
import { CustomImplantForm } from "./CustomImplantForm";
import { craftsmanshipAvailability, craftsmanshipValue } from "./cyberneticsHelpers";
import { isInstalled } from "../../../utils/cyberneticInstalled";
import { SectionHeader } from "../../../ui/SectionHeader";
import { ErrorState } from "../../../ui/ErrorState";
import {
  uiTextPlaceholder,
  uiStackPage,
  uiStackSection,
  uiSplitRow,
} from "../../../ui/styles/editableStyles";
import { useCampaignCustomItems } from "../../../hooks/useCampaignCustomItems";
import { useCustomItemLibraryActions } from "../../../hooks/useCustomItemLibraryActions";
import { createDraftCustomItem, saveDraftCustomItem } from "../../../services/customItemService";
import { useToast } from "../../../components/Toast";
import { IntegratedWeaponPicker } from "../weapons/IntegratedWeaponPicker";
import { RangedCard } from "../weapons/RangedCard";
import { CustomRangedForm } from "../weapons/CustomRangedForm";
import { MeleeCard } from "../weapons/MeleeCard";
import { CustomMeleeForm } from "../weapons/CustomMeleeForm";
import { IndependentCardGrid } from "../../../ui/layout/IndependentCardGrid";
import { ArcheotechWeaponCard } from "../weapons/ArcheotechWeaponCard";
import {
  buildMeleeWeaponSnapshot,
  buildRangedWeaponSnapshot,
  toCustomRangedWeaponData,
  toCustomMeleeWeaponData,
} from "../weapons/weaponSnapshotHelpers";
import { ArcheotechImplantRow } from "./ArcheotechImplantRow";
import { ConcealedWeaponBionicInstaller } from "./ConcealedWeaponBionicInstaller";
import {
  buildCyberneticSnapshot,
  buildFallbackCyberneticLibraryItem,
  cyberneticFromReference,
  toCustomCyberneticData,
} from "./cyberneticSnapshotHelpers";
import {
  isIntegratedRangedWeapon,
  isIntegratedMeleeWeapon,
  rangedRulesForCraftsmanship,
  meleeDamageForCraftsmanship,
} from "../weapons/weaponHelpers";
import { recordComponentRender } from "../../../performance/performanceMetrics";
import type { PatchOptions } from "../../../hooks/useOptimisticOverlay";
import { keepPersonalNotes } from "../../../utils/personalNotes";
import { colourActiveSky, colourActiveRose } from "../../../ui/styles/colourTokens";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CyberneticsTabProps {
  campaignId: string;
  characterId: string;
  userId: string | null;
  characterName?: string;
  isDM: boolean;
  cybernetics: CyberneticItem[];
  rangedWeapons: RangedWeapon[];
  meleeWeapons: MeleeWeapon[];
  strengthBonus?: number;
  editable: boolean;
  onUpdate: (next: CyberneticItem[], options?: PatchOptions) => void | Promise<boolean | void>;
  onUpdateRanged: (next: RangedWeapon[], options?: PatchOptions) => void | Promise<boolean | void>;
  onUpdateMelee: (next: MeleeWeapon[], options?: PatchOptions) => void | Promise<boolean | void>;
  onUpdateCharacter?: (partial: Partial<Character>) => Promise<boolean>;
  archeotech?: ArcheotechItem[];
  onUpdateArcheotech?: (
    next: ArcheotechItem[],
    options?: PatchOptions
  ) => void | Promise<boolean | void>;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface EditingCyberneticDefinition {
  item: CyberneticItem;
  libraryItem: CampaignCustomItem<"cybernetic">;
}

const CYBERNETIC_CUSTOM_ITEM_CATEGORIES = ["cybernetic", "weapon"] as const;
const EMPTY_CUSTOM_CYBERNETICS_BY_ID = new Map<string, CampaignCustomItem<"cybernetic">>();

type CyberneticsSection = "integrated" | "implants";
const CYBERNETICS_SECTIONS = [
  "integrated",
  "implants",
] as const satisfies readonly CyberneticsSection[];
const CYBERNETICS_TABS = [
  { value: "integrated", label: "Integrated Weapons", activeClassName: colourActiveSky },
  { value: "implants", label: "Implants", activeClassName: colourActiveRose },
] as const satisfies readonly SegmentedTabOption<CyberneticsSection>[];
const CYBERNETICS_TABS_ID = "cybernetics-sections";

export function CyberneticsTab({
  campaignId,
  characterId,
  userId,
  characterName,
  isDM,
  cybernetics,
  rangedWeapons,
  meleeWeapons,
  strengthBonus = 0,
  editable,
  onUpdate,
  onUpdateRanged,
  onUpdateMelee,
  onUpdateCharacter,
  archeotech,
  onUpdateArcheotech,
}: CyberneticsTabProps) {
  recordComponentRender("CyberneticsTab");
  const [activeSection, setActiveSection] = useState<CyberneticsSection>("integrated");
  const {
    containerRef,
    transitionClass,
    switchTo: showSection,
  } = useSwipeableTabs(CYBERNETICS_SECTIONS, activeSection, setActiveSection);
  const [showPicker, setShowPicker] = useState(false);
  const [installingConcealedWeapon, setInstallingConcealedWeapon] = useState<{
    ref: CyberneticRef;
    craftsmanship: CyberneticCraftsmanship;
  } | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [showIntegratedPicker, setShowIntegratedPicker] = useState(false);
  const [showCustomIntegratedRanged, setShowCustomIntegratedRanged] = useState(false);
  const [showCustomIntegratedMelee, setShowCustomIntegratedMelee] = useState(false);
  const [installingCustomCybernetic, setInstallingCustomCybernetic] =
    useState<CampaignCustomItem<"cybernetic"> | null>(null);
  const [editingCyberneticDefinition, setEditingCyberneticDefinition] =
    useState<EditingCyberneticDefinition | null>(null);
  const toast = useToast();
  const {
    publishDefinition: publishCyberneticDefinition,
    archiveDefinition: archiveCyberneticDefinition,
    updateAllCopies: updateAllCyberneticCopies,
    getBusyAction,
  } = useCustomItemLibraryActions<"cybernetic">({
    campaignId,
    userId,
    itemLabel: "cybernetic",
  });
  const hasLinkedCustomCybernetics = useMemo(
    () => cybernetics.some((item) => !!item.customLibraryId),
    [cybernetics]
  );

  const { items: campaignCustomItems, error: customItemsError } = useCampaignCustomItems({
    campaignId,
    categories: CYBERNETIC_CUSTOM_ITEM_CATEGORIES,
    mode: isDM ? "admin" : "picker",
    userId,
    characterId,
    includeArchived: isDM,
    enabled:
      showPicker ||
      showIntegratedPicker ||
      installingCustomCybernetic !== null ||
      hasLinkedCustomCybernetics ||
      rangedWeapons.some((item) => isIntegratedRangedWeapon(item) && !!item.customLibraryId) ||
      meleeWeapons.some((item) => isIntegratedMeleeWeapon(item) && !!item.customLibraryId),
  });
  const campaignCustomCybernetics = useMemo(
    () =>
      campaignCustomItems.filter(
        (item) => item.category === "cybernetic"
      ) as CampaignCustomItem<"cybernetic">[],
    [campaignCustomItems]
  );
  const campaignCustomCyberneticsById = useMemo(
    () => new Map(campaignCustomCybernetics.map((item) => [item.id, item])),
    [campaignCustomCybernetics]
  );
  const customCyberneticsByIdForOwnedRows = hasLinkedCustomCybernetics
    ? campaignCustomCyberneticsById
    : EMPTY_CUSTOM_CYBERNETICS_BY_ID;
  const campaignCustomIntegratedWeapons = useMemo(
    () =>
      (
        campaignCustomItems.filter(
          (item) => item.category === "weapon"
        ) as CampaignCustomItem<"weapon">[]
      ).filter((item) => {
        const data = item.data;
        return (
          item.status !== "archived" &&
          (data.weaponKind === "ranged" || data.weaponKind === "melee") &&
          !!data.integrated
        );
      }),
    [campaignCustomItems]
  );
  const sortedCybernetics = useMemo(
    () => [...cybernetics].sort((a, b) => a.name.localeCompare(b.name)),
    [cybernetics]
  );

  const install = useCallback(
    (
      ref: CyberneticRef,
      craftsmanship: CyberneticCraftsmanship | undefined,
      bodyLocation?: ArmourLocationKey[],
      gmValue?: string,
      gmRarity?: string,
      gmWeight?: string
    ) => {
      if (!editable) return;
      if (ref.id === "ih-concealed-weapon-bionic") {
        setShowPicker(false);
        setInstallingConcealedWeapon({ ref, craftsmanship: craftsmanship ?? "Common" });
        return;
      }
      onUpdate(
        [
          ...cybernetics,
          cyberneticFromReference(crypto.randomUUID(), ref, {
            craftsmanship,
            bodyLocation,
            value: gmValue,
            availability: gmRarity,
            weight: gmWeight,
          }),
        ],
        { optimistic: true }
      );
    },
    [editable, cybernetics, onUpdate]
  );

  const installConcealedWeaponBionic = useCallback(
    (armId: string, weapon: { id: string; type: "ranged" | "melee" }) => {
      if (!editable || !installingConcealedWeapon) return;
      const { ref, craftsmanship } = installingConcealedWeapon;
      const cyberneticId = crypto.randomUUID();
      onUpdate(
        [
          ...cybernetics,
          {
            id: cyberneticId,
            referenceId: ref.id,
            name: ref.name,
            craftsmanship,
            value: craftsmanshipValue(ref, craftsmanship),
            availability: craftsmanshipAvailability(ref, craftsmanship),
            source: ref.source,
            installed: true,
            concealedWeapon: { armId, weaponId: weapon.id, weaponType: weapon.type },
          },
        ],
        { optimistic: true }
      );
      if (weapon.type === "ranged") {
        onUpdateRanged(
          rangedWeapons.map((item) =>
            item.id === weapon.id
              ? { ...item, concealedBionic: { cyberneticId, craftsmanship } }
              : item
          ),
          { optimistic: true }
        );
      } else {
        onUpdateMelee(
          meleeWeapons.map((item) =>
            item.id === weapon.id
              ? { ...item, concealedBionic: { cyberneticId, craftsmanship } }
              : item
          ),
          { optimistic: true }
        );
      }
      setInstallingConcealedWeapon(null);
      setShowPicker(true);
    },
    [
      cybernetics,
      editable,
      installingConcealedWeapon,
      meleeWeapons,
      onUpdate,
      onUpdateMelee,
      onUpdateRanged,
      rangedWeapons,
    ]
  );

  const addCustomImplant = useCallback(
    async (item: CyberneticItem) => {
      if (!editable) return;
      if (!userId) {
        toast.error("You must be signed in to create campaign custom cybernetics.");
        return;
      }

      try {
        const data = toCustomCyberneticData(item);
        const { customItemId, versionId } = await createDraftCustomItem({
          campaignId,
          category: "cybernetic",
          creator: { userId, characterId, characterName },
          data,
        });

        await onUpdate([
          ...cybernetics,
          buildCyberneticSnapshot(item.id, item.bodyLocation, data, customItemId, versionId, false),
        ]);
        setShowCustomForm(false);
        setShowPicker(true);
        toast.success("Custom cybernetic saved as a campaign draft.");
      } catch (err) {
        console.error("Failed to create custom cybernetic:", err);
        toast.error("Failed to save custom cybernetic.");
      }
    },
    [campaignId, characterId, characterName, cybernetics, editable, onUpdate, toast, userId]
  );

  const beginInstallCyberneticFromLibrary = useCallback(
    (libraryItem: CampaignCustomItem<"cybernetic">) => {
      if (!editable) return;
      setShowPicker(false);
      setInstallingCustomCybernetic(libraryItem);
    },
    [editable]
  );

  const finishInstallCyberneticFromLibrary = useCallback(
    (item: CyberneticItem) => {
      if (!editable || !installingCustomCybernetic) return;

      const libraryItem = installingCustomCybernetic;
      const versionId =
        libraryItem.status === "published"
          ? libraryItem.publishedVersionId
          : (libraryItem.draftVersionId ?? libraryItem.latestVersionId);

      if (!versionId) {
        toast.error("This custom cybernetic has no usable version.");
        return;
      }

      onUpdate(
        [
          ...cybernetics,
          buildCyberneticSnapshot(
            item.id,
            item.bodyLocation,
            libraryItem.data,
            libraryItem.id,
            versionId,
            false
          ),
        ],
        { optimistic: true }
      );
      setInstallingCustomCybernetic(null);
      setShowPicker(true);
    },
    [cybernetics, editable, installingCustomCybernetic, onUpdate, toast]
  );

  const saveEditedCyberneticDefinition = useCallback(
    async (item: CyberneticItem) => {
      if (!editingCyberneticDefinition || !userId) return;

      try {
        const data = toCustomCyberneticData(item);
        const versionId = await saveDraftCustomItem({
          campaignId,
          customItemId: editingCyberneticDefinition.libraryItem.id,
          category: "cybernetic",
          editor: { userId, characterId, characterName },
          data,
        });
        const updatedCybernetics = cybernetics.map((cybernetic) =>
          cybernetic.id === editingCyberneticDefinition.item.id
            ? keepPersonalNotes(
                buildCyberneticSnapshot(
                  cybernetic.id,
                  cybernetic.bodyLocation,
                  data,
                  editingCyberneticDefinition.libraryItem.id,
                  versionId,
                  cybernetic.installed
                ),
                cybernetic
              )
            : cybernetic
        );

        await onUpdate(updatedCybernetics);
        setEditingCyberneticDefinition(null);
        toast.success("Custom cybernetic draft updated.");
      } catch (err) {
        console.error("Failed to update custom cybernetic definition:", err);
        toast.error("Failed to update custom cybernetic definition.");
      }
    },
    [
      campaignId,
      characterId,
      characterName,
      cybernetics,
      editingCyberneticDefinition,
      onUpdate,
      toast,
      userId,
    ]
  );

  const removeImplant = useCallback(
    async (id: string) => {
      if (!editable) return;
      const nextRanged = rangedWeapons.map((item) =>
        item.concealedBionic?.cyberneticId === id ? { ...item, concealedBionic: undefined } : item
      );
      const nextMelee = meleeWeapons.map((item) =>
        item.concealedBionic?.cyberneticId === id ? { ...item, concealedBionic: undefined } : item
      );
      const nextCybernetics = cybernetics.filter((c) => c.id !== id);
      if (onUpdateCharacter) {
        return onUpdateCharacter({
          rangedWeapons: nextRanged,
          meleeWeapons: nextMelee,
          cybernetics: nextCybernetics,
        });
      }
      const results = [
        await onUpdateRanged(nextRanged),
        await onUpdateMelee(nextMelee),
        await onUpdate(nextCybernetics),
      ];
      return results.every((result) => result !== false);
    },
    [
      editable,
      cybernetics,
      meleeWeapons,
      onUpdate,
      onUpdateCharacter,
      onUpdateMelee,
      onUpdateRanged,
      rangedWeapons,
    ]
  );

  const toggleInstalled = useCallback(
    (id: string) => {
      if (!editable) return;
      onUpdate(
        cybernetics.map((item) =>
          item.id === id ? { ...item, installed: !isInstalled(item) } : item
        ),
        { optimistic: true }
      );
    },
    [editable, cybernetics, onUpdate]
  );

  const toggleArcheotechInstalled = useCallback(
    (id: string) => {
      if (!editable || !onUpdateArcheotech) return;
      onUpdateArcheotech(
        (archeotech ?? []).map((item) =>
          item.id === id ? { ...item, installed: !isInstalled(item) } : item
        ),
        { optimistic: true }
      );
    },
    [editable, archeotech, onUpdateArcheotech]
  );

  // ── Integrated weapons ─────────────────────────────────────────────────────

  const integratedRanged = useMemo(
    () =>
      rangedWeapons.filter(isIntegratedRangedWeapon).sort((a, b) => a.name.localeCompare(b.name)),
    [rangedWeapons]
  );
  const integratedMelee = useMemo(
    () => meleeWeapons.filter(isIntegratedMeleeWeapon).sort((a, b) => a.name.localeCompare(b.name)),
    [meleeWeapons]
  );
  const archeotechCyberneticItems = useMemo(
    () =>
      (archeotech ?? [])
        .filter((a) => a.type === "Cybernetic")
        .sort((a, b) => a.name.localeCompare(b.name)),
    [archeotech]
  );
  const archeotechIntegratedItems = useMemo(
    () =>
      (archeotech ?? [])
        .filter((a) => a.type === "Integrated Weapon")
        .sort((a, b) => a.name.localeCompare(b.name)),
    [archeotech]
  );

  const removeArcheotech = useCallback(
    (id: string) => {
      if (!editable || !onUpdateArcheotech) return;
      return onUpdateArcheotech((archeotech ?? []).filter((a) => a.id !== id));
    },
    [editable, archeotech, onUpdateArcheotech]
  );

  const addIntegratedFromRangedRef = useCallback(
    (ref: RangedWeaponRef, craftsmanship: WeaponCraftsmanship = "Common") => {
      if (!editable) return;
      const specialRules = rangedRulesForCraftsmanship(ref.specialRules, craftsmanship);
      onUpdateRanged(
        [
          ...rangedWeapons,
          {
            id: crypto.randomUUID(),
            referenceId: ref.id,
            name: ref.name,
            class: ref.class,
            type: ref.type,
            range: ref.range,
            rof: ref.rof,
            damage: ref.damage,
            pen: String(ref.pen),
            clip: String(ref.clip),
            rld: ref.reload,
            specialRules,
            weight: ref.weight,
            value: ref.value,
            availability: ref.availability,
            source: ref.source,
            craftsmanship,
            ammoTracking: ref.ammoTracking,
            integrated: true,
          },
        ],
        { optimistic: true }
      );
    },
    [editable, rangedWeapons, onUpdateRanged]
  );

  const addIntegratedFromMeleeRef = useCallback(
    (ref: MeleeWeaponRef, craftsmanship: WeaponCraftsmanship = "Common") => {
      if (!editable) return;
      const damage = meleeDamageForCraftsmanship(ref.damage, craftsmanship);
      onUpdateMelee(
        [
          ...meleeWeapons,
          {
            id: crypto.randomUUID(),
            referenceId: ref.id,
            name: ref.name,
            class: ref.twoHanded ? `${ref.class} (Two-Handed)` : ref.class,
            type: ref.type,
            damage,
            pen: String(ref.pen),
            specialRules: ref.specialRules,
            weight: ref.weight,
            value: ref.value,
            availability: ref.availability,
            source: ref.source,
            craftsmanship,
            integrated: true,
          },
        ],
        { optimistic: true }
      );
    },
    [editable, meleeWeapons, onUpdateMelee]
  );

  const addIntegratedFromLibrary = useCallback(
    (libraryItem: CampaignCustomItem<"weapon">) => {
      if (!editable) return;
      const versionId =
        libraryItem.status === "published"
          ? libraryItem.publishedVersionId
          : (libraryItem.draftVersionId ?? libraryItem.latestVersionId);
      if (!versionId) {
        toast.error("This custom integrated weapon has no usable version.");
        return;
      }

      const id = crypto.randomUUID();
      if (libraryItem.data.weaponKind === "ranged") {
        onUpdateRanged(
          [
            ...rangedWeapons,
            {
              ...buildRangedWeaponSnapshot(
                id,
                { integrated: true },
                libraryItem.data,
                libraryItem.id,
                versionId
              ),
              integrated: true,
            },
          ],
          { optimistic: true }
        );
      } else if (libraryItem.data.weaponKind === "melee") {
        onUpdateMelee(
          [
            ...meleeWeapons,
            {
              ...buildMeleeWeaponSnapshot(
                id,
                { integrated: true },
                libraryItem.data,
                libraryItem.id,
                versionId
              ),
              integrated: true,
            },
          ],
          { optimistic: true }
        );
      }
    },
    [editable, meleeWeapons, onUpdateMelee, onUpdateRanged, rangedWeapons, toast]
  );

  const addCustomIntegratedRanged = useCallback(
    async (weapon: RangedWeapon) => {
      if (!editable || !userId) return;
      try {
        const nextWeapon = { ...weapon, craftsmanship: weapon.craftsmanship ?? "Common" };
        const data = toCustomRangedWeaponData(nextWeapon);
        const { customItemId, versionId } = await createDraftCustomItem({
          campaignId,
          category: "weapon",
          creator: { userId, characterId, characterName },
          data,
        });
        await onUpdateRanged([
          ...rangedWeapons,
          buildRangedWeaponSnapshot(nextWeapon.id, nextWeapon, data, customItemId, versionId),
        ]);
        setShowCustomIntegratedRanged(false);
        setShowIntegratedPicker(true);
        toast.success("Custom integrated ranged weapon saved as a campaign draft.");
      } catch (err) {
        console.error("Failed to create custom integrated ranged weapon:", err);
        toast.error("Failed to save custom integrated ranged weapon.");
      }
    },
    [campaignId, characterId, characterName, editable, onUpdateRanged, rangedWeapons, toast, userId]
  );

  const addCustomIntegratedMelee = useCallback(
    async (weapon: MeleeWeapon) => {
      if (!editable || !userId) return;
      try {
        const nextWeapon = { ...weapon, craftsmanship: weapon.craftsmanship ?? "Common" };
        const data = toCustomMeleeWeaponData(nextWeapon);
        const { customItemId, versionId } = await createDraftCustomItem({
          campaignId,
          category: "weapon",
          creator: { userId, characterId, characterName },
          data,
        });
        await onUpdateMelee([
          ...meleeWeapons,
          buildMeleeWeaponSnapshot(nextWeapon.id, nextWeapon, data, customItemId, versionId),
        ]);
        setShowCustomIntegratedMelee(false);
        setShowIntegratedPicker(true);
        toast.success("Custom integrated melee weapon saved as a campaign draft.");
      } catch (err) {
        console.error("Failed to create custom integrated melee weapon:", err);
        toast.error("Failed to save custom integrated melee weapon.");
      }
    },
    [campaignId, characterId, characterName, editable, onUpdateMelee, meleeWeapons, toast, userId]
  );

  const removeIntegratedRanged = useCallback(
    (id: string) => {
      if (!editable) return;
      return onUpdateRanged(rangedWeapons.filter((w) => w.id !== id));
    },
    [editable, rangedWeapons, onUpdateRanged]
  );

  const removeIntegratedMelee = useCallback(
    (id: string) => {
      if (!editable) return;
      return onUpdateMelee(meleeWeapons.filter((w) => w.id !== id));
    },
    [editable, meleeWeapons, onUpdateMelee]
  );

  const renderImplantRow = useCallback(
    (item: CyberneticItem) => {
      const linkedArm = item.concealedWeapon
        ? cybernetics.find((candidate) => candidate.id === item.concealedWeapon?.armId)
        : undefined;
      const linkedWeapon =
        item.concealedWeapon?.weaponType === "ranged"
          ? rangedWeapons.find((candidate) => candidate.id === item.concealedWeapon?.weaponId)
          : item.concealedWeapon?.weaponType === "melee"
            ? meleeWeapons.find((candidate) => candidate.id === item.concealedWeapon?.weaponId)
            : undefined;
      const linkedLibraryItem = item.customLibraryId
        ? customCyberneticsByIdForOwnedRows.get(item.customLibraryId)
        : undefined;
      const libraryItem =
        linkedLibraryItem ??
        (item.customLibraryId
          ? buildFallbackCyberneticLibraryItem({
              campaignId,
              item,
              userId,
              characterId,
              characterName,
            })
          : undefined);
      const canEditDefinition =
        !!libraryItem && editable && (isDM || (!!userId && libraryItem.creator.userId === userId));
      const rowBusyAction = libraryItem ? getBusyAction(libraryItem.id) : null;

      return (
        <ImplantRow
          key={item.id}
          item={item}
          linkedArmName={linkedArm?.name}
          linkedWeaponName={linkedWeapon?.name}
          linkedWeaponType={item.concealedWeapon?.weaponType}
          editable={editable}
          onToggleInstalled={toggleInstalled}
          libraryItem={libraryItem}
          isDM={isDM && editable}
          canEditDefinition={canEditDefinition}
          busyAction={rowBusyAction}
          onEditDefinition={() =>
            libraryItem && setEditingCyberneticDefinition({ item, libraryItem })
          }
          onPublish={() => libraryItem && publishCyberneticDefinition(libraryItem)}
          onArchive={() => libraryItem && archiveCyberneticDefinition(libraryItem)}
          onUpdateAllCopies={() => libraryItem && updateAllCyberneticCopies(libraryItem)}
          onRemove={removeImplant}
        />
      );
    },
    [
      archiveCyberneticDefinition,
      campaignId,
      characterId,
      characterName,
      customCyberneticsByIdForOwnedRows,
      cybernetics,
      editable,
      getBusyAction,
      isDM,
      meleeWeapons,
      publishCyberneticDefinition,
      rangedWeapons,
      removeImplant,
      toggleInstalled,
      updateAllCyberneticCopies,
      userId,
    ]
  );
  const implantRows = useMemo(
    () => sortedCybernetics.map(renderImplantRow),
    [renderImplantRow, sortedCybernetics]
  );
  const archeotechCyberneticRows = useMemo(
    () =>
      archeotechCyberneticItems.map((item) => (
        <ArcheotechImplantRow
          key={item.id}
          item={item}
          editable={editable}
          onToggleInstalled={() => toggleArcheotechInstalled(item.id)}
          onRemove={() => removeArcheotech(item.id)}
        />
      )),
    [archeotechCyberneticItems, editable, removeArcheotech, toggleArcheotechInstalled]
  );
  const integratedWeaponCards = useMemo(
    () =>
      [
        ...integratedRanged.map((weapon) => ({
          name: weapon.name,
          card: (
            <RangedCard
              key={weapon.id}
              weapon={weapon}
              editable={editable}
              strengthBonus={strengthBonus}
              integrated
              allowUpgrades={false}
              forceExpanded
              isEquipped
              onRemove={() => removeIntegratedRanged(weapon.id)}
              onAddUpgrade={() => {}}
              onRemoveUpgrade={() => {}}
              onUpdateAmmoEntries={(entries, options) =>
                onUpdateRanged(
                  rangedWeapons.map((current) =>
                    current.id === weapon.id ? { ...current, ammoEntries: entries } : current
                  ),
                  options
                )
              }
              onUpdateQuantity={(quantity) =>
                onUpdateRanged(
                  rangedWeapons.map((current) =>
                    current.id === weapon.id ? { ...current, quantity } : current
                  ),
                  { optimistic: true }
                )
              }
            />
          ),
        })),
        ...integratedMelee.map((weapon) => ({
          name: weapon.name,
          card: (
            <MeleeCard
              key={weapon.id}
              weapon={weapon}
              editable={editable}
              strengthBonus={strengthBonus}
              integrated
              allowUpgrades={false}
              forceExpanded
              isEquipped
              onRemove={() => removeIntegratedMelee(weapon.id)}
              onAddUpgrade={() => {}}
              onRemoveUpgrade={() => {}}
              onUpdateQuantity={(quantity) =>
                onUpdateMelee(
                  meleeWeapons.map((current) =>
                    current.id === weapon.id ? { ...current, quantity } : current
                  ),
                  { optimistic: true }
                )
              }
            />
          ),
        })),
        ...archeotechIntegratedItems.map((item) => ({
          name: item.name,
          card: (
            <ArcheotechWeaponCard
              key={item.id}
              item={item}
              editable={editable}
              isEquipped
              onRemove={() => removeArcheotech(item.id)}
            />
          ),
        })),
      ]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((entry) => entry.card),
    [
      archeotechIntegratedItems,
      editable,
      integratedMelee,
      integratedRanged,
      meleeWeapons,
      onUpdateMelee,
      onUpdateRanged,
      rangedWeapons,
      removeArcheotech,
      removeIntegratedMelee,
      removeIntegratedRanged,
      strengthBonus,
    ]
  );

  if (customItemsError && hasLinkedCustomCybernetics) {
    return <ErrorState>Unable to load custom cybernetic or integrated weapon items.</ErrorState>;
  }

  return (
    <div ref={containerRef} className={uiStackPage}>
      <div className="lg:hidden">
        <SegmentedTabs
          id={CYBERNETICS_TABS_ID}
          ariaLabel="Cybernetic sections"
          options={CYBERNETICS_TABS}
          value={activeSection}
          onChange={showSection}
        />
      </div>

      {/* ── INTEGRATED WEAPONS ────────────────────────────────────────────── */}
      <SwipeTabPanel
        as="section"
        groupId={CYBERNETICS_TABS_ID}
        value="integrated"
        active={activeSection === "integrated"}
        transitionClass={transitionClass}
        showOnLarge
        className={uiStackSection}
      >
        <div className={uiSplitRow}>
          <SectionHeader>Integrated Weapons</SectionHeader>
          <ScreenAddButton
            editable={editable}
            add="Add Integrated Weapon"
            view="View Integrated Weapons"
            size="sm"
            onClick={() => setShowIntegratedPicker(true)}
          />
        </div>

        {integratedRanged.length === 0 &&
          integratedMelee.length === 0 &&
          archeotechIntegratedItems.length === 0 && (
            <p className={`text-sm lg:text-base ${uiTextPlaceholder}`}>
              No integrated weapons installed.
            </p>
          )}

        <IndependentCardGrid items={integratedWeaponCards} />
      </SwipeTabPanel>

      <SwipeTabPanel
        as="section"
        groupId={CYBERNETICS_TABS_ID}
        value="implants"
        active={activeSection === "implants"}
        transitionClass={transitionClass}
        showOnLarge
        className={uiStackSection}
      >
        <div className={uiSplitRow}>
          <SectionHeader>Implants</SectionHeader>
          <ScreenAddButton
            editable={editable}
            add="Add Implant"
            view="View Implants"
            onClick={() => setShowPicker(true)}
          />
        </div>

        {cybernetics.length === 0 && archeotechCyberneticItems.length === 0 && (
          <p className={`text-sm lg:text-base ${uiTextPlaceholder}`}>No implants.</p>
        )}

        <IndependentCardGrid items={implantRows} />
        {archeotechCyberneticRows}
      </SwipeTabPanel>

      {showIntegratedPicker && (
        <IntegratedWeaponPicker
          editable={editable}
          strengthBonus={strengthBonus}
          onSelectRanged={addIntegratedFromRangedRef}
          onSelectMelee={addIntegratedFromMeleeRef}
          customItems={campaignCustomIntegratedWeapons}
          onSelectCustomItem={addIntegratedFromLibrary}
          onCustomRanged={editable ? () => setShowCustomIntegratedRanged(true) : undefined}
          onCustomMelee={editable ? () => setShowCustomIntegratedMelee(true) : undefined}
          onClose={() => setShowIntegratedPicker(false)}
          suspended={showCustomIntegratedRanged || showCustomIntegratedMelee}
        />
      )}

      {showCustomIntegratedRanged && (
        <CustomRangedForm
          title="Custom Integrated Ranged Weapon"
          integrated
          onAdd={addCustomIntegratedRanged}
          onCancel={() => {
            setShowCustomIntegratedRanged(false);
            setShowIntegratedPicker(true);
          }}
        />
      )}

      {showCustomIntegratedMelee && (
        <CustomMeleeForm
          title="Custom Integrated Melee Weapon"
          integrated
          onAdd={addCustomIntegratedMelee}
          onCancel={() => {
            setShowCustomIntegratedMelee(false);
            setShowIntegratedPicker(true);
          }}
        />
      )}

      {showPicker && (
        <ImplantPicker
          editable={editable}
          customItems={campaignCustomCybernetics.filter((item) => item.status !== "archived")}
          onSelect={install}
          onSelectCustomItem={beginInstallCyberneticFromLibrary}
          onCustom={() => {
            setShowCustomForm(true);
          }}
          onClose={() => setShowPicker(false)}
          suspended={showCustomForm}
        />
      )}
      {installingConcealedWeapon && (
        <ConcealedWeaponBionicInstaller
          cybernetics={cybernetics}
          rangedWeapons={rangedWeapons}
          meleeWeapons={meleeWeapons}
          strengthBonus={strengthBonus}
          onInstall={installConcealedWeaponBionic}
          onClose={() => {
            setInstallingConcealedWeapon(null);
            setShowPicker(true);
          }}
        />
      )}

      {showCustomForm && (
        <CustomImplantForm
          onAdd={addCustomImplant}
          onCancel={() => {
            setShowCustomForm(false);
            setShowPicker(true);
          }}
        />
      )}

      {installingCustomCybernetic && (
        <CustomImplantForm
          title="Add Custom Cybernetic"
          initialItem={{
            ...installingCustomCybernetic.data,
            customLibraryId: installingCustomCybernetic.id,
            customLibraryVersionId:
              installingCustomCybernetic.publishedVersionId ??
              installingCustomCybernetic.draftVersionId ??
              installingCustomCybernetic.latestVersionId,
          }}
          onAdd={finishInstallCyberneticFromLibrary}
          onCancel={() => {
            setInstallingCustomCybernetic(null);
            setShowPicker(true);
          }}
        />
      )}

      {editingCyberneticDefinition && (
        <CustomImplantForm
          title="Edit Custom Cybernetic"
          submitLabel="Save Draft"
          includeLocation={false}
          initialItem={{
            id: editingCyberneticDefinition.item.id,
            bodyLocation: editingCyberneticDefinition.item.bodyLocation,
            ...editingCyberneticDefinition.libraryItem.data,
            customLibraryId: editingCyberneticDefinition.libraryItem.id,
            customLibraryVersionId:
              editingCyberneticDefinition.libraryItem.draftVersionId ??
              editingCyberneticDefinition.libraryItem.latestVersionId,
          }}
          onAdd={saveEditedCyberneticDefinition}
          onCancel={() => setEditingCyberneticDefinition(null)}
        />
      )}
    </div>
  );
}
