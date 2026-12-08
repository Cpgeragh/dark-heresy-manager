// src/pages/CharacterSheet/weapons/RangedCard.tsx
// RangedCard: see RangedPicker.tsx and CustomRangedForm.tsx for the weapon picker and custom-weapon form.

import { CardSection } from "../../../ui/CardSection";
import { useState } from "react";
import type { PatchOptions } from "../../../hooks/useOptimisticOverlay";
import type {
  RangedWeapon,
  WeaponAmmoEntry,
  WeaponMagazineSlot,
  GrenadeItem,
  ArcheotechItem,
} from "../../../types/Character";
import {
  findRangedWeaponReference,
  resolveRangedWeaponReference,
} from "../../../data/reference/weaponReference";
import type { CustomItemLibraryActionProps } from "../../../types/CustomItemActions";
import { CustomItemActionButtons } from "../../../ui/forms/CustomItemActionButtons";
import { StatusBadge } from "../../../ui/chips/StatusBadge";
import {
  resolveAmmoReference,
  ammoCapacityForWeapon,
  formatAmmoName,
  isSoldAsFullClip,
  usesUnitAmmoTracking,
} from "../../../data/reference/ammoReference";
import { resolveWeaponUpgrades } from "../../../data/reference/weaponUpgradeReference";
import {
  uiChipRow,
  uiDividerSection,
  uiSplitRow,
  uiTextBody,
  uiTextLabel,
  uiTextPlaceholder,
  uiInfoModalWrapper,
  uiItemName,
  uiTextDescription,
  uiStackField,
  uiStackBody,
  uiStackList,
  uiButtonRow,
  uiLinedRow,
} from "../../../ui/styles/editableStyles";
import { AccordionCard } from "../../../ui/AccordionCard";
import {
  colourButtonOutlineCyan,
  colourButtonOutlineOrange,
  colourToggleSelected,
} from "../../../ui/styles/colourTokens";
import { Button } from "../../../ui/buttons/Button";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
import { AddButton } from "../../../ui/buttons/AddButton";
import { ViewButton } from "../../../ui/buttons/ViewButton";
import { Chip, NestedChip } from "../../../ui/chips/Chip";
import { ItemMetaChips, NestedItemMetaChips } from "../../../ui/chips/ItemMetaChips";
import { QuantityControl } from "../../../ui/QuantityControl";
import { formatWeightForDisplay, readWeightKg } from "../../../ui/format/weightFormat";
import { InfoModal } from "../../../components/InfoModal";
import { RemoveEntryButton } from "../../../ui/RemoveEntryButton";
import { EntryLines } from "../../../ui/EntryLines";
import { EntryDetailLine } from "../../../ui/EntryDetailLine";
import { EntryQuantityRow } from "../../../ui/EntryQuantityRow";
import { entryNotesLine } from "../../../ui/entryNotesLine";
import { InfoParagraph, InfoSection } from "../../../ui/InfoSection";
import { WeightIcon } from "../../../ui/icons/WeightIcon";
import { StatChip } from "../../../ui/chips/StatChip";
import {
  DamageTypeChip,
  SpecialRulesContent,
  UpgradePicker,
  UpgradeCard,
  EquipToggle,
} from "./weaponShared";
import {
  effectiveRangedStats,
  getCompatibleUpgrades,
  ammoFamilyChip,
  compatibleAmmoIdsWithIH,
  weaponClassChip,
  weaponTypeChip,
  compatibleAmmoIdsForAmmoType,
  rangedCraftsmanshipDescription,
  type AmmoTrackingMode,
  addSpecialRule,
  rangedRulesForCraftsmanship,
  removeSpecialRule,
  calcEntryWeight,
  resolveAmmoEntryTracking,
} from "./weaponHelpers";
import { computeMeleeTotalDamage, getKnownSpecialRuleNames } from "./weaponDamageFormatting";
import { CONCEALED_WEAPON_BIONIC_RULES } from "./concealedWeaponBionicRules";
import { AmmoEntryRow } from "./AmmoEntryRow";
import { AmmoPicker } from "./AmmoPicker";
import { formatAmmoWeight } from "./formatAmmoWeight";
import { recordComponentRender } from "../../../performance/performanceMetrics";

import { uiIconSize } from "../../../ui/styles/iconStyles";
import { uiTextSizeTiny } from "../../../ui/styles/textSizeStyles";
import { EmptyListMessage } from "../../../ui/EmptyListMessage";
import { uiSpaceAbove } from "../../../ui/styles/marginStyles";
import { uiGapPair } from "../../../ui/styles/gapStyles";

// ─── Ranged Card ──────────────────────────────────────────────────────────────

export function RangedCard({
  weapon,
  editable,
  strengthBonus = 0,
  libraryItem,
  isDM = false,
  canEditDefinition = false,
  busyAction = null,
  onEditDefinition,
  onPublish,
  onArchive,
  onUpdateAllCopies,
  onSelect,
  onRemove,
  onAddUpgrade,
  onRemoveUpgrade,
  onUpdateAmmoEntries,
  onUpdateLoadedAmmoByProfile,
  onUpdateMagazineSlots,
  onUpdateQuantity,
  grenades,
  onUpdateGrenades,
  archeotechGrenades,
  allowUpgrades = true,
  isEquipped = false,
  onToggleEquip,
  slotsDisabled = false,
  forceExpanded = false,
  integrated = false,
  knaveOfPistols = false,
  expanded: controlledExpanded,
  onExpandedChange,
}: {
  weapon: RangedWeapon;
  editable: boolean;
  strengthBonus?: number;
  onRemove?: () => unknown;
  onAddUpgrade: (upgradeId: string) => void;
  onRemoveUpgrade: (upgradeId: string) => unknown;
  onUpdateAmmoEntries: (
    entries: WeaponAmmoEntry[],
    options?: PatchOptions
  ) => void | Promise<boolean | void>;
  onUpdateLoadedAmmoByProfile?: (profile: string, entryId: string) => void;
  onUpdateMagazineSlots?: (
    slots: WeaponMagazineSlot[],
    activeSlotId?: string,
    options?: PatchOptions
  ) => void;
  onUpdateQuantity: (qty: number) => void;
  grenades?: GrenadeItem[];
  onUpdateGrenades?: (next: GrenadeItem[]) => void;
  archeotechGrenades?: ArcheotechItem[];
  allowUpgrades?: boolean;
  isEquipped?: boolean;
  onToggleEquip?: () => void;
  onSelect?: () => void;
  slotsDisabled?: boolean;
  forceExpanded?: boolean;
  integrated?: boolean;
  knaveOfPistols?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
} & CustomItemLibraryActionProps<"weapon">) {
  recordComponentRender("RangedCard");
  const [internalExpanded, setInternalExpanded] = useState(false);
  const expanded = controlledExpanded ?? internalExpanded;

  function toggleExpanded() {
    const nextExpanded = !expanded;
    if (controlledExpanded === undefined) setInternalExpanded(nextExpanded);
    onExpandedChange?.(nextExpanded);
  }

  const [showUpgradePicker, setShowUpgradePicker] = useState(false);
  const [showAmmoPicker, setShowAmmoPicker] = useState(false);
  const [magazineSlotPickerId, setMagazineSlotPickerId] = useState<string | null>(null);
  const [activeProfileIndex, setActiveProfileIndex] = useState(0);
  const [activeMeleeProfileIndex, setActiveMeleeProfileIndex] = useState<number | null>(null);

  // Resolve reference data first: source of truth for stats, avoids stale stored character data
  const weaponRef = weapon.referenceId
    ? resolveRangedWeaponReference(weapon.referenceId)
    : findRangedWeaponReference(weapon.name, weapon.source);
  const activeWeaponType = weaponTypeChip(weaponRef?.type ?? weapon.type);
  const hasKnaveBallisticPenalty =
    knaveOfPistols && !(weaponRef?.class ?? weapon.class)?.toLocaleLowerCase().includes("pistol");
  const rulesDescription = weaponRef?.description ?? weapon.description;

  function renderDetails() {
    const upgradeIds = weapon.upgrades ?? [];
    const upgradeRefs = resolveWeaponUpgrades(upgradeIds);
    const alternateProfiles = weaponRef?.alternateProfiles ?? [];
    const alternateMeleeProfiles = weaponRef?.alternateMeleeProfiles ?? [];
    const activeMeleeProfile =
      activeMeleeProfileIndex === null
        ? undefined
        : alternateMeleeProfiles[activeMeleeProfileIndex];
    const isMeleeProfile = !!activeMeleeProfile;
    const activeProfile =
      !isMeleeProfile && activeProfileIndex > 0
        ? alternateProfiles[activeProfileIndex - 1]
        : undefined;
    const activeProfileKey = isMeleeProfile
      ? activeMeleeProfile.label
      : (activeProfile?.label ?? "Primary");
    const concealedBionicQuality = weapon.concealedBionic?.craftsmanship;
    const craftsmanship = concealedBionicQuality ?? weapon.craftsmanship ?? "Common";
    const effectiveCraftsmanship = concealedBionicQuality === "Good" ? "Best" : craftsmanship;
    let baseSpecialRules = rangedRulesForCraftsmanship(
      weaponRef?.specialRules ?? weapon.specialRules ?? "—",
      effectiveCraftsmanship
    );
    if (concealedBionicQuality === "Poor") {
      baseSpecialRules = addSpecialRule(baseSpecialRules, "Unreliable");
    } else if (concealedBionicQuality === "Common" || concealedBionicQuality === "Good") {
      baseSpecialRules = removeSpecialRule(baseSpecialRules, "Unreliable");
    }
    const baseWeapon = activeProfile
      ? {
          ...weapon,
          range: activeProfile.range,
          rof: activeProfile.rof,
          damage: activeProfile.damage,
          pen: String(activeProfile.pen),
          clip: String(activeProfile.clip),
          rld: activeProfile.reload,
          specialRules: activeProfile.specialRules,
        }
      : { ...weapon, specialRules: baseSpecialRules };
    const magazineSlotCount = activeProfile ? 0 : (weaponRef?.magazineSlots ?? 0);
    const usesMagazineSlots = magazineSlotCount > 0;
    const magazineCapacity = Math.max(0, parseFloat(baseWeapon.clip ?? "0") || 0);
    const magazineSlots = usesMagazineSlots
      ? Array.from(
          { length: magazineSlotCount },
          (_, index) =>
            weapon.magazineSlots?.find((slot) => slot.id === `magazine-${index + 1}`) ?? {
              id: `magazine-${index + 1}`,
              rounds: 0,
            }
        )
      : [];
    const activeMagazineSlot =
      magazineSlots.find((slot) => slot.id === weapon.activeMagazineSlotId) ??
      magazineSlots.find((slot) => slot.referenceId);
    const ammoTracking: AmmoTrackingMode = weapon.ammoTracking ?? weaponRef?.ammoTracking ?? "clip";
    const resolvedAmmoType = activeProfile?.ammoType ?? weaponRef?.ammoType ?? weapon.ammoType;
    const profileCompatibleAmmoIds = compatibleAmmoIdsWithIH(
      activeProfile?.ammoType === "Shells"
        ? ["cr-shells", "cr-inferno-shells", "dh-cryptus-shotgun-shells"]
        : (weaponRef?.compatibleAmmoIds ?? compatibleAmmoIdsForAmmoType(weapon.ammoType)),
      resolvedAmmoType,
      weaponRef?.class ?? weapon.class
    );
    const isMultiProfileWeapon = alternateProfiles.length > 0;
    const ammoEntries = weapon.ammoEntries ?? [];
    const visibleAmmoEntries = ammoEntries.filter(
      (entry) =>
        (!isMultiProfileWeapon || (entry.profile ?? "Primary") === activeProfileKey) &&
        (!profileCompatibleAmmoIds ||
          (entry.referenceId != null && profileCompatibleAmmoIds.includes(entry.referenceId)))
    );
    const loadedAmmoEntry =
      visibleAmmoEntries.find(
        (entry) => entry.id === weapon.loadedAmmoByProfile?.[activeProfileKey]
      ) ?? visibleAmmoEntries.find((entry) => entry.loaded);
    const loadedAmmoReferenceId = usesMagazineSlots
      ? activeMagazineSlot?.referenceId
      : loadedAmmoEntry?.referenceId;
    const loadedAmmoRefCandidate = loadedAmmoReferenceId
      ? resolveAmmoReference(loadedAmmoReferenceId)
      : undefined;
    const loadedAmmoRef =
      loadedAmmoRefCandidate &&
      (!profileCompatibleAmmoIds || profileCompatibleAmmoIds.includes(loadedAmmoRefCandidate.id))
        ? loadedAmmoRefCandidate
        : undefined;
    const baseEffective = effectiveRangedStats(baseWeapon, upgradeRefs, loadedAmmoRef);
    const loadedAmmoCapacity = ammoCapacityForWeapon(
      loadedAmmoRef,
      weapon.referenceId,
      baseEffective.clip
    );
    const effective = {
      ...baseEffective,
      clip: loadedAmmoCapacity ?? baseEffective.clip,
    };
    const visibleCompatible =
      (expanded || forceExpanded) && allowUpgrades
        ? getCompatibleUpgrades(
            weapon.class ?? "",
            weapon.name,
            false,
            editable ? upgradeIds : [],
            resolvedAmmoType,
            ammoTracking
          )
        : [];

    const rulesText = (activeMeleeProfile?.specialRules ?? effective.specialRules ?? "").trim();
    const ruleNamesInLookup = getKnownSpecialRuleNames(rulesText);
    const activeAmmoFamily = isMeleeProfile ? undefined : ammoFamilyChip(resolvedAmmoType);

    const hasQualities = Boolean(rulesText && rulesText !== "—" && rulesText !== "-");
    const hasQualityModal = ruleNamesInLookup.length > 0;
    const hasItemRules = !!weapon.concealedBionic;
    const concealedBionicEffect =
      concealedBionicQuality === "Poor"
        ? "Adds the Unreliable Quality."
        : concealedBionicQuality === "Good"
          ? "It never jams or overheats; a roll that would cause either is a miss instead."
          : concealedBionicQuality === "Common"
            ? "No additional weapon effect."
            : undefined;

    const isThrown =
      weapon.class?.toLowerCase().includes("thrown") ||
      weaponRef?.class.toLowerCase().includes("thrown");
    const isGrenadeLauncher =
      weapon.referenceId === "cr-grenade-launcher" || weapon.referenceId === "cr-rpg-launcher";
    const hasAmmo =
      !isMeleeProfile &&
      !isThrown &&
      !isGrenadeLauncher &&
      !!(weaponRef?.ammoType || weapon.ammoType || weapon.custom);

    const existingAmmoNames = new Set(
      visibleAmmoEntries.map((entry) => formatAmmoName(entry.name))
    );

    // ── Ammo helpers ────────────────────────────────────────────────────────────

    function handleAddAmmo(name: string, referenceId?: string) {
      const isFirst = visibleAmmoEntries.length === 0;
      const ammoRef = referenceId ? resolveAmmoReference(referenceId) : undefined;
      const entryAmmoTracking: AmmoTrackingMode =
        isSoldAsFullClip(ammoRef) || ammoRef?.isBackpackFeed ? "clip" : ammoTracking;
      const usesUnitTracking = entryAmmoTracking === "clip" && usesUnitAmmoTracking(ammoRef);
      onUpdateAmmoEntries(
        [
          ...ammoEntries,
          {
            id: crypto.randomUUID(),
            referenceId,
            name,
            profile: isMultiProfileWeapon ? activeProfileKey : undefined,
            clips: usesUnitTracking || isSoldAsFullClip(ammoRef) || ammoRef?.isBackpackFeed ? 1 : 0,
            rounds: 0,
            loaded: isFirst,
          },
        ],
        { optimistic: true }
      );
    }

    function handleRemoveAmmo(entryId: string) {
      const next = ammoEntries.filter((e) => e.id !== entryId);
      const removedWasLoaded =
        entryId === weapon.loadedAmmoByProfile?.[activeProfileKey] ||
        (!weapon.loadedAmmoByProfile?.[activeProfileKey] &&
          ammoEntries.find((entry) => entry.id === entryId)?.loaded);
      const replacement = next.find(
        (entry) =>
          (!isMultiProfileWeapon || (entry.profile ?? "Primary") === activeProfileKey) &&
          (!profileCompatibleAmmoIds ||
            (entry.referenceId != null && profileCompatibleAmmoIds.includes(entry.referenceId)))
      );
      if (removedWasLoaded && replacement) {
        const replacementIndex = next.findIndex((entry) => entry.id === replacement.id);
        next[replacementIndex] = { ...replacement, loaded: true };
      }
      return onUpdateAmmoEntries(next);
    }

    function handleSetLoaded(entryId: string) {
      if (onUpdateLoadedAmmoByProfile) {
        onUpdateLoadedAmmoByProfile(activeProfileKey, entryId);
        return;
      }
      onUpdateAmmoEntries(
        ammoEntries.map((e) => ({ ...e, loaded: e.id === entryId })),
        { optimistic: true }
      );
    }

    function handleUpdateEntry(entryId: string, patch: Partial<WeaponAmmoEntry>) {
      onUpdateAmmoEntries(
        ammoEntries.map((e) => (e.id === entryId ? { ...e, ...patch } : e)),
        { optimistic: true }
      );
    }

    function handleSelectMagazineAmmo(slotId: string, name: string, referenceId?: string) {
      const next = magazineSlots.map((slot) =>
        slot.id === slotId ? { ...slot, name, referenceId, rounds: magazineCapacity } : slot
      );
      onUpdateMagazineSlots?.(next, weapon.activeMagazineSlotId ?? slotId, { optimistic: true });
    }

    function handleSelectActiveMagazine(slotId: string) {
      onUpdateMagazineSlots?.(magazineSlots, slotId, { optimistic: true });
    }

    function handleUpdateMagazineRounds(slotId: string, rounds: number) {
      onUpdateMagazineSlots?.(
        magazineSlots.map((slot) =>
          slot.id === slotId
            ? { ...slot, rounds: Math.max(0, Math.min(magazineCapacity, rounds)) }
            : slot
        ),
        activeMagazineSlot?.id,
        { optimistic: true }
      );
    }

    return (
      <>
        {libraryItem && (
          <CustomItemActionButtons
            className={uiButtonRow}
            libraryItem={libraryItem}
            isDM={isDM}
            canEditDefinition={canEditDefinition}
            busyAction={busyAction}
            onEditDefinition={onEditDefinition}
            onPublish={onPublish}
            onArchive={onArchive}
            onUpdateAllCopies={onUpdateAllCopies}
          />
        )}

        {(alternateProfiles.length > 0 || alternateMeleeProfiles.length > 0) && (
          <div className={`${uiChipRow}`}>
            <ToggleButton
              selected={!isMeleeProfile && activeProfileIndex === 0}
              selectedClassName={colourToggleSelected.red}
              size="sm"
              onClick={() => {
                setActiveProfileIndex(0);
                setActiveMeleeProfileIndex(null);
              }}
            >
              {alternateMeleeProfiles.length > 0 ? "Ranged" : "Primary"}
            </ToggleButton>
            {alternateProfiles.map((profile, index) => (
              <ToggleButton
                key={profile.label}
                selected={!isMeleeProfile && activeProfileIndex === index + 1}
                selectedClassName={colourToggleSelected.red}
                size="sm"
                onClick={() => {
                  setActiveProfileIndex(index + 1);
                  setActiveMeleeProfileIndex(null);
                }}
              >
                {profile.label}
              </ToggleButton>
            ))}
            {alternateMeleeProfiles.map((profile, index) => (
              <ToggleButton
                key={profile.label}
                selected={activeMeleeProfileIndex === index}
                selectedClassName={colourToggleSelected.red}
                size="sm"
                onClick={() => {
                  setActiveProfileIndex(0);
                  setActiveMeleeProfileIndex(index);
                }}
              >
                {profile.label}
              </ToggleButton>
            ))}
          </div>
        )}

        {/* Stats grid */}
        {isMeleeProfile && activeMeleeProfile ? (
          <div className={`${uiChipRow}`}>
            <StatChip
              label="Damage"
              value={activeMeleeProfile.damage.replace(/\s*[IREX]$/i, "").trim()}
            />
            <DamageTypeChip damage={activeMeleeProfile.damage} />
            <StatChip label="Pen" value={activeMeleeProfile.pen} />
            <StatChip label="SB" value={`+${strengthBonus}`} />
            <StatChip
              label="Total"
              value={computeMeleeTotalDamage(activeMeleeProfile.damage, strengthBonus)}
            />
          </div>
        ) : (
          <div className={`${uiChipRow}`}>
            {effective.range && <StatChip label="Range" value={effective.range} />}
            {baseWeapon.rof && <StatChip label="RoF" value={baseWeapon.rof} />}
            {effective.damage && (
              <StatChip label="Damage" value={effective.damage.replace(/\s*[IREX]$/i, "").trim()} />
            )}
            {effective.damage && <DamageTypeChip damage={effective.damage} />}
            {effective.pen && <StatChip label="Pen" value={effective.pen} />}
            {effective.clip && <StatChip label="Clip" value={effective.clip} />}
            {baseWeapon.rld && <StatChip label="Reload" value={baseWeapon.rld} />}
          </div>
        )}

        <div className={uiStackField}>
          <EntryLines
            lines={{
              craftsmanship: {
                value: craftsmanship,
                info: (
                  <InfoModal
                    title={`${craftsmanship} ${weapon.concealedBionic ? "Concealed Weapon" : "Weapon"}`}
                    content={
                      concealedBionicEffect ? (
                        <div className={uiStackBody}>
                          <div>
                            <p className={uiTextDescription}>{concealedBionicEffect}</p>
                          </div>
                        </div>
                      ) : (
                        rangedCraftsmanshipDescription(craftsmanship)
                      )
                    }
                  />
                ),
              },
              qualities: {
                value: hasQualities ? rulesText : undefined,
                info: hasQualityModal ? (
                  <InfoModal
                    title={`${weapon.name} Qualities`}
                    content={<SpecialRulesContent rules={rulesText} />}
                  />
                ) : undefined,
              },
              rules: {
                info:
                  hasItemRules || weapon.rules?.trim() ? (
                    <InfoModal
                      title={`${weapon.name} Rules`}
                      content={
                        <div className={uiStackBody}>
                          {weapon.rules?.trim() && (
                            <InfoParagraph>{weapon.rules.trim()}</InfoParagraph>
                          )}
                          {hasItemRules && (
                            <InfoSection heading="Concealed Weapon Bionic">
                              <div className={uiStackList}>
                                {CONCEALED_WEAPON_BIONIC_RULES.map((rule) => (
                                  <InfoParagraph key={rule}>{rule}</InfoParagraph>
                                ))}
                              </div>
                            </InfoSection>
                          )}
                        </div>
                      }
                    />
                  ) : undefined,
              },
              notes: onSelect
                ? undefined
                : entryNotesLine(weapon.name, weapon.itemNotes, {
                    collection: "ranged",
                    id: weapon.id,
                    notes: weapon.personalNotes,
                    editable,
                  }),
            }}
          />
        </div>

        {/* Weight / Value / Availability / Source */}
        <div className={`${uiChipRow} ${uiDividerSection} ${uiSpaceAbove}`}>
          <ItemMetaChips
            weight={effective.weight}
            value={effective.value}
            availability={weapon.availability}
            source={weapon.source}
            bare
          />
        </div>

        {/* Thrown weapon: quantity counter */}
        {isThrown && (
          <EntryQuantityRow
            quantity={weapon.quantity ?? 0}
            editable={editable}
            onUpdate={onUpdateQuantity}
          />
        )}

        {/* Grenade launcher: ammo drawn from grenade inventory */}
        {isGrenadeLauncher && (
          <div className={`${uiDividerSection} ${uiStackList}`}>
            <span className={uiTextLabel}>Grenades</span>
            {(grenades ?? []).filter((g) => g.type !== "Mine").length === 0 &&
            (archeotechGrenades ?? []).length === 0 ? (
              <EmptyListMessage flush size="small">
                No grenades — add via the Grenades & Mines section below.
              </EmptyListMessage>
            ) : (
              <div className={uiStackList}>
                {(grenades ?? [])
                  .filter((g) => g.type !== "Mine")
                  .map((g) => (
                    <div key={g.id} className={`${uiLinedRow} ${uiSplitRow}`}>
                      <span className={`${uiItemName} truncate`}>{g.name}</span>
                      <QuantityControl
                        quantity={g.quantity}
                        editable={editable}
                        size="sm"
                        onUpdate={(qty) =>
                          onUpdateGrenades?.(
                            (grenades ?? []).map((x) =>
                              x.id === g.id ? { ...x, quantity: qty } : x
                            )
                          )
                        }
                      />
                    </div>
                  ))}
                {(archeotechGrenades ?? []).map((g) => (
                  <div key={g.id} className={`${uiLinedRow} ${uiSplitRow}`}>
                    <span className={`${uiItemName} truncate`}>{g.name}</span>
                    <Chip colour="amber">Archeotech</Chip>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {usesMagazineSlots && (
          <div className={`${uiDividerSection} ${uiStackList}`}>
            <span className={uiTextLabel}>Magazines</span>
            {activeAmmoFamily && (
              <div className={`${uiChipRow} items-center`}>
                <NestedChip colour={activeAmmoFamily.colour}>{activeAmmoFamily.label}</NestedChip>
              </div>
            )}
            <div className={uiStackList}>
              {magazineSlots.map((slot, index) => {
                const ammoRef = slot.referenceId
                  ? resolveAmmoReference(slot.referenceId)
                  : undefined;
                const isActive = slot.id === activeMagazineSlot?.id;
                const displayName = ammoRef ? formatAmmoName(ammoRef.name) : slot.name;
                const magazineWeight =
                  magazineCapacity > 0
                    ? (readWeightKg(effective.weight) ?? 0) * 0.1 * (slot.rounds / magazineCapacity)
                    : 0;
                return (
                  <div key={slot.id} className={`${uiLinedRow} ${uiStackField}`}>
                    <div className={`${uiSplitRow} flex-wrap`}>
                      <div className={`${uiChipRow} items-center min-w-0`}>
                        <span className={uiTextLabel}>Magazine {index + 1}</span>
                        {displayName ? (
                          <span className={uiItemName}>{displayName}</span>
                        ) : (
                          <span className={uiTextPlaceholder}>No ammunition selected</span>
                        )}
                        {ammoRef?.description && (
                          <span className={uiInfoModalWrapper}>
                            <InfoModal
                              title={displayName ?? `Magazine ${index + 1}`}
                              content={<p className={uiTextDescription}>{ammoRef.description}</p>}
                            />
                          </span>
                        )}
                      </div>
                      <div className={`flex items-center ${uiGapPair} shrink-0`}>
                        {isActive ? (
                          <Chip colour="green" className="shrink-0">
                            Loaded
                          </Chip>
                        ) : (
                          editable &&
                          slot.referenceId && (
                            <Button
                              size="xs"
                              variant="ghost"
                              className={colourButtonOutlineOrange}
                              onClick={() => handleSelectActiveMagazine(slot.id)}
                            >
                              Select
                            </Button>
                          )
                        )}
                        {editable && (
                          <Button
                            size="xs"
                            variant="ghost"
                            className={colourButtonOutlineCyan}
                            onClick={() => setMagazineSlotPickerId(slot.id)}
                          >
                            {displayName ? "Change" : "Select ammo"}
                          </Button>
                        )}
                      </div>
                    </div>
                    {(ammoRef || magazineCapacity > 0) && (
                      <div className={`${uiChipRow} items-center ${uiTextSizeTiny}`}>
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
                          <span>{formatWeightForDisplay(formatAmmoWeight(magazineWeight))}</span>
                        </NestedChip>
                      </div>
                    )}
                    <EntryDetailLine
                      label="Rounds"
                      value={
                        <>
                          <QuantityControl
                            quantity={slot.rounds}
                            editable={editable && Boolean(slot.referenceId)}
                            size="xs"
                            onUpdate={(rounds) => handleUpdateMagazineRounds(slot.id, rounds)}
                          />
                          <span className={uiTextBody}>/ {magazineCapacity}</span>
                        </>
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Regular weapon: ammo entries */}
        {hasAmmo && !usesMagazineSlots && (
          <CardSection
            title="Ammo"
            action={
              <>
                {editable ? (
                  <AddButton
                    label="Add Ammo"
                    borderless
                    size="sm"
                    onClick={() => setShowAmmoPicker(true)}
                  />
                ) : (
                  <ViewButton
                    label="View Ammo"
                    borderless
                    size="sm"
                    onClick={() => setShowAmmoPicker(true)}
                  />
                )}
              </>
            }
          >
            {activeAmmoFamily && (
              <div className={`${uiChipRow} items-center`}>
                <NestedChip colour={activeAmmoFamily.colour}>{activeAmmoFamily.label}</NestedChip>
              </div>
            )}

            {visibleAmmoEntries.length === 0 ? (
              <EmptyListMessage flush size="small">
                No ammo tracked
              </EmptyListMessage>
            ) : (
              <div className={uiStackList}>
                {visibleAmmoEntries.map((entry) => {
                  const { ammoTracking: entryAmmoTracking, capacity: entryCapacity } =
                    resolveAmmoEntryTracking(
                      entry,
                      weapon.referenceId,
                      effective.clip,
                      ammoTracking
                    );
                  return (
                    <AmmoEntryRow
                      key={entry.id}
                      entry={entry}
                      isLoaded={
                        entry.id === weapon.loadedAmmoByProfile?.[activeProfileKey] ||
                        (!weapon.loadedAmmoByProfile?.[activeProfileKey] && entry.loaded)
                      }
                      editable={editable}
                      clipSize={entryCapacity}
                      ammoTracking={entryAmmoTracking}
                      weightKg={calcEntryWeight(
                        effective.weight,
                        effective.clip,
                        entry,
                        entryAmmoTracking,
                        entryCapacity
                      )}
                      onSetLoaded={() => handleSetLoaded(entry.id)}
                      onRemove={() => handleRemoveAmmo(entry.id)}
                      onUpdateClips={(qty) => handleUpdateEntry(entry.id, { clips: qty })}
                      onUpdateRounds={(qty) => handleUpdateEntry(entry.id, { rounds: qty })}
                      onSetLooseRounds={(qty) =>
                        handleUpdateEntry(entry.id, { clips: 0, rounds: qty })
                      }
                    />
                  );
                })}
              </div>
            )}
          </CardSection>
        )}

        {/* Upgrades */}
        {(upgradeRefs.length > 0 || visibleCompatible.length > 0) && (
          <CardSection
            title="Upgrades"
            action={
              <>
                {(editable
                  ? visibleCompatible.length > 0
                  : upgradeRefs.length > 0 || visibleCompatible.length > 0) &&
                  (editable ? (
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
                  ))}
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
                  <UpgradeCard
                    key={upgrade.id}
                    upgrade={upgrade}
                    editable={editable}
                    onRemove={onRemoveUpgrade}
                  />
                ))}
              </div>
            )}
          </CardSection>
        )}

        {showUpgradePicker && (
          <UpgradePicker
            compatibleUpgrades={visibleCompatible}
            editable={editable}
            onSelect={(id) => {
              onAddUpgrade(id);
            }}
            onClose={() => setShowUpgradePicker(false)}
          />
        )}

        {showAmmoPicker && (
          <AmmoPicker
            compatibleIds={profileCompatibleAmmoIds}
            existingNames={existingAmmoNames}
            editable={editable}
            closeOnSelect={false}
            onSelect={handleAddAmmo}
            onClose={() => setShowAmmoPicker(false)}
          />
        )}

        {magazineSlotPickerId && (
          <AmmoPicker
            title="Select Magazine Ammo"
            compatibleIds={profileCompatibleAmmoIds}
            existingNames={new Set()}
            allowDuplicates
            editable={editable}
            onSelect={(name, referenceId) =>
              handleSelectMagazineAmmo(magazineSlotPickerId, name, referenceId)
            }
            onClose={() => setMagazineSlotPickerId(null)}
          />
        )}
      </>
    );
  }

  return (
    <AccordionCard
      tone={weapon.concealedBionic ? "pink" : "default"}
      name={weapon.name}
      label={weapon.name}
      expanded={expanded}
      onToggle={toggleExpanded}
      forceExpanded={forceExpanded}
      onSelect={onSelect}
      info={
        <InfoModal
          title={weapon.name}
          content={rulesDescription ? <InfoParagraph>{rulesDescription}</InfoParagraph> : undefined}
        />
      }
      badge={
        <>
          {libraryItem && <StatusBadge status={libraryItem.status} />}
          {integrated && <Chip colour="violet">Integrated</Chip>}
        </>
      }
      metadata={
        weapon.class || activeWeaponType || weapon.concealedBionic ? (
          <div className={`${uiChipRow} items-center`}>
            {weapon.concealedBionic && <Chip colour="pink">Concealed Bionic</Chip>}
            {weapon.concealedBionic && <Chip colour="pink">Cybernetic</Chip>}
            {(() => {
              const c = weaponClassChip(weapon.class);
              return c ? <Chip colour={c.colour}>{c.label}</Chip> : null;
            })()}
            {activeWeaponType && (
              <Chip colour={activeWeaponType.colour}>{activeWeaponType.label}</Chip>
            )}
            {hasKnaveBallisticPenalty && <Chip colour="amber">Knave: BS −10</Chip>}
          </div>
        ) : undefined
      }
      removeAction={
        editable && onRemove ? (
          <RemoveEntryButton kind="Ranged Weapon" name={weapon.name} onRemove={onRemove} />
        ) : undefined
      }
      actions={
        onToggleEquip ? (
          <EquipToggle
            equipped={isEquipped}
            disabled={slotsDisabled}
            editable={editable}
            onChange={onToggleEquip}
          />
        ) : undefined
      }
    >
      {renderDetails}
    </AccordionCard>
  );
}
