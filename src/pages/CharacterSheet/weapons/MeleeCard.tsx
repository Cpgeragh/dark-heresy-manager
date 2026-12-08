// src/pages/CharacterSheet/weapons/MeleeCard.tsx
// MeleeCard: see MeleePicker.tsx and CustomMeleeForm.tsx for the weapon picker and custom-weapon form.

import { CardSection } from "../../../ui/CardSection";
import { useState } from "react";
import type { PatchOptions } from "../../../hooks/useOptimisticOverlay";
import type { MeleeWeapon, WeaponAmmoEntry } from "../../../types/Character";
import { resolveMeleeWeaponReference } from "../../../data/reference/weaponReference";
import type { CustomItemLibraryActionProps } from "../../../types/CustomItemActions";
import { CustomItemActionButtons } from "../../../ui/forms/CustomItemActionButtons";
import { StatusBadge } from "../../../ui/chips/StatusBadge";
import { resolveWeaponUpgrades } from "../../../data/reference/weaponUpgradeReference";
import {
  resolveAmmoReference,
  isSoldAsFullClip,
  usesUnitAmmoTracking,
} from "../../../data/reference/ammoReference";
import {
  uiChipRow,
  uiDividerSection,
  uiStackField,
  uiStackBody,
  uiStackList,
  uiButtonRow,
} from "../../../ui/styles/editableStyles";
import { AccordionCard } from "../../../ui/AccordionCard";
import { colourToggleSelected, colourTextPrimary } from "../../../ui/styles/colourTokens";
import { ToggleButton } from "../../../ui/buttons/ToggleButton";
import { AddButton } from "../../../ui/buttons/AddButton";
import { ViewButton } from "../../../ui/buttons/ViewButton";
import { Chip, NestedChip } from "../../../ui/chips/Chip";
import { ItemMetaChips } from "../../../ui/chips/ItemMetaChips";
import { InfoModal } from "../../../components/InfoModal";
import { RemoveEntryButton } from "../../../ui/RemoveEntryButton";
import { EntryLines } from "../../../ui/EntryLines";
import { EntryQuantityRow } from "../../../ui/EntryQuantityRow";
import { entryNotesLine } from "../../../ui/entryNotesLine";
import { InfoParagraph, InfoSection } from "../../../ui/InfoSection";
import { StatChip } from "../../../ui/chips/StatChip";
import {
  DamageTypeChip,
  SpecialRulesContent,
  UpgradePicker,
  UpgradeCard,
  EquipToggle,
} from "./weaponShared";
import { computeMeleeTotalDamage, getKnownSpecialRuleNames } from "./weaponDamageFormatting";
import {
  addSpecialRule,
  ammoFamilyChip,
  alternateRangedAmmoEntriesOf,
  effectiveMeleeStats,
  getCompatibleUpgrades,
  meleeClassChips,
  meleeCraftsmanshipDescription,
  meleeDamageForCraftsmanship,
  pistolAmmoEntryWeightKg,
  removeSpecialRule,
  weaponTypeChip,
} from "./weaponHelpers";
import { CONCEALED_WEAPON_BIONIC_RULES } from "./concealedWeaponBionicRules";
import { AmmoEntryRow } from "./AmmoEntryRow";
import { AmmoPicker } from "./AmmoPicker";
import { recordComponentRender } from "../../../performance/performanceMetrics";
import { uiTextSizeBody } from "../../../ui/styles/textSizeStyles";
import { EmptyListMessage } from "../../../ui/EmptyListMessage";
import { uiLineParagraph } from "../../../ui/styles/typographyStyles";
import { uiSpaceAbove } from "../../../ui/styles/marginStyles";

function hasMultipleMeleeProfiles(damage?: string): boolean {
  return !!damage && /\bLow:\s|\bHigh:\s|;/.test(damage);
}

function displayMeleeDamage(damage: string): string {
  return hasMultipleMeleeProfiles(damage) ? damage : damage.replace(/\s*[IREX]$/i, "").trim();
}

// ─── Melee Card ───────────────────────────────────────────────────────────────

export function MeleeCard({
  weapon,
  editable,
  strengthBonus,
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
  onUpdateQuantity,
  onUpdateAlternateRangedAmmoEntries,
  allowUpgrades = true,
  isEquipped = false,
  onToggleEquip,
  slotsDisabled = false,
  forceExpanded = false,
  integrated = false,
}: {
  weapon: MeleeWeapon;
  editable: boolean;
  strengthBonus: number;
  onRemove?: () => unknown;
  onAddUpgrade: (upgradeId: string) => void;
  onRemoveUpgrade: (upgradeId: string) => unknown;
  onUpdateQuantity: (qty: number) => void;
  onUpdateAlternateRangedAmmoEntries?: (
    entries: WeaponAmmoEntry[],
    loadedAmmoId?: string,
    options?: PatchOptions
  ) => void | Promise<boolean | void>;
  allowUpgrades?: boolean;
  isEquipped?: boolean;
  onToggleEquip?: () => void;
  onSelect?: () => void;
  slotsDisabled?: boolean;
  forceExpanded?: boolean;
  integrated?: boolean;
} & CustomItemLibraryActionProps<"weapon">) {
  recordComponentRender("MeleeCard");
  const [expanded, setExpanded] = useState(false);

  const [showUpgradePicker, setShowUpgradePicker] = useState(false);
  const [activeProfile, setActiveProfile] = useState("Melee");
  const [showPistolAmmoPicker, setShowPistolAmmoPicker] = useState(false);

  const weaponRef = weapon.referenceId
    ? resolveMeleeWeaponReference(weapon.referenceId)
    : undefined;
  const rulesDescription = weaponRef?.description ?? weapon.description;
  const classChips = meleeClassChips(weapon.class);
  const activeWeaponType = weaponTypeChip(weaponRef?.type ?? weapon.type);

  function renderDetails() {
    const upgradeIds = weapon.upgrades ?? [];
    const upgradeRefs = resolveWeaponUpgrades(upgradeIds);
    const concealedBionicQuality = weapon.concealedBionic?.craftsmanship;
    // Prefer reference specialRules as source of truth; avoids stale stored character data
    let baseSpecialRules = weaponRef?.specialRules ?? weapon.specialRules ?? "—";
    if (concealedBionicQuality === "Poor") {
      baseSpecialRules = addSpecialRule(baseSpecialRules, "Unreliable");
    } else if (concealedBionicQuality === "Common" || concealedBionicQuality === "Good") {
      baseSpecialRules = removeSpecialRule(baseSpecialRules, "Unreliable");
    }
    const baseWeapon = { ...weapon, specialRules: baseSpecialRules };
    const effective = effectiveMeleeStats(baseWeapon, upgradeRefs);
    const effectiveDamage =
      concealedBionicQuality === "Good"
        ? meleeDamageForCraftsmanship(weapon.damage ?? "", "Best")
        : (weapon.damage ?? "");
    const pistolProfile = weaponRef?.alternateRangedProfile;
    const alternateMeleeProfiles = weaponRef?.alternateMeleeProfiles ?? [];
    const activeMeleeProfile = alternateMeleeProfiles.find(
      (profile) => profile.label === activeProfile
    );
    const isPistolProfile = activeProfile === "Pistol" && !!pistolProfile;
    const displayedMeleeDamage = activeMeleeProfile?.damage ?? effectiveDamage;
    const displayedMeleePen = activeMeleeProfile?.pen ?? effective.pen;
    const displayedMeleeRules = activeMeleeProfile?.specialRules;
    const pistolAmmoEntries = alternateRangedAmmoEntriesOf(weapon);
    const loadedPistolAmmoEntry =
      pistolAmmoEntries.find((entry) => entry.id === weapon.loadedAlternateRangedAmmoId) ??
      pistolAmmoEntries.find((entry) => entry.loaded);
    const pistolAmmoRef = loadedPistolAmmoEntry?.referenceId
      ? resolveAmmoReference(loadedPistolAmmoEntry.referenceId)
      : undefined;
    const pistolAmmoFamily = ammoFamilyChip(pistolProfile?.ammoType);
    let pistolRules = pistolProfile?.specialRules ?? "—";
    if (pistolAmmoRef && pistolAmmoRef.id !== "ih-irontalon-fragmenting-ammunition") {
      pistolRules = removeSpecialRule(removeSpecialRule(pistolRules, "Primitive"), "Tearing");
    }
    const hasMultipleProfiles = hasMultipleMeleeProfiles(displayedMeleeDamage);
    const thrownRange = weaponRef?.thrownRange;
    const craftsmanship = concealedBionicQuality ?? weapon.craftsmanship ?? "Common";
    const strengthBonusMultiplier = weapon.strengthBonusMultiplier ?? 1;
    const effectiveStrengthBonus = strengthBonus * strengthBonusMultiplier;
    const visibleCompatible =
      (expanded || forceExpanded) && allowUpgrades
        ? getCompatibleUpgrades(
            weapon.class ?? "",
            weapon.name,
            true,
            editable ? upgradeIds : [],
            undefined,
            undefined,
            baseSpecialRules,
            craftsmanship
          )
        : [];
    const baseRulesText = effective.specialRules?.trim() ?? "";
    const rulesText = isPistolProfile
      ? pistolRules
      : displayedMeleeRules
        ? displayedMeleeRules
        : weaponRef?.twoHanded
          ? [baseRulesText, "Two-Handed"]
              .filter((part) => part && part !== "—" && part !== "-")
              .join(", ")
          : baseRulesText;
    const ruleNamesInLookup = getKnownSpecialRuleNames(rulesText);
    const hasQualities = Boolean(rulesText && rulesText !== "—" && rulesText !== "-");

    const hasQualityModal = ruleNamesInLookup.length > 0;
    const hasItemRules = !!weapon.concealedBionic;
    const concealedBionicEffect =
      concealedBionicQuality === "Poor"
        ? "Adds the Unreliable Quality."
        : concealedBionicQuality === "Good"
          ? "It gains +10 to attack Tests and +1 Damage."
          : concealedBionicQuality === "Common"
            ? "No additional weapon effect."
            : undefined;

    const isThrown =
      weapon.class?.toLowerCase().includes("thrown") ||
      weaponRef?.class.toLowerCase().includes("thrown");

    function updatePistolAmmo(
      entries: WeaponAmmoEntry[],
      loadedAmmoId?: string,
      options?: PatchOptions
    ) {
      return onUpdateAlternateRangedAmmoEntries?.(entries, loadedAmmoId, options);
    }

    function handleAddPistolAmmo(name: string, referenceId?: string) {
      const ammoRef = referenceId ? resolveAmmoReference(referenceId) : undefined;
      const entry: WeaponAmmoEntry = {
        id: crypto.randomUUID(),
        referenceId,
        name,
        clips: usesUnitAmmoTracking(ammoRef) ? 1 : 0,
        rounds: isSoldAsFullClip(ammoRef) ? Number(pistolProfile?.clip ?? 1) : 0,
        loaded: pistolAmmoEntries.length === 0,
      };
      updatePistolAmmo(
        [...pistolAmmoEntries, entry],
        entry.loaded ? entry.id : weapon.loadedAlternateRangedAmmoId,
        { optimistic: true }
      );
    }

    function handleSetLoadedPistolAmmo(entryId: string) {
      updatePistolAmmo(
        pistolAmmoEntries.map((entry) => ({ ...entry, loaded: entry.id === entryId })),
        entryId,
        { optimistic: true }
      );
    }

    function handleRemovePistolAmmo(entryId: string) {
      const next = pistolAmmoEntries.filter((entry) => entry.id !== entryId);
      const nextLoaded = next.find((entry) => entry.loaded) ?? next[0];
      return updatePistolAmmo(
        next.map((entry) => ({ ...entry, loaded: entry.id === nextLoaded?.id })),
        nextLoaded?.id
      );
    }

    function handleUpdatePistolAmmo(entryId: string, patch: Partial<WeaponAmmoEntry>) {
      updatePistolAmmo(
        pistolAmmoEntries.map((entry) => (entry.id === entryId ? { ...entry, ...patch } : entry)),
        loadedPistolAmmoEntry?.id,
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

        {(pistolProfile || alternateMeleeProfiles.length > 0) && (
          <div className={uiButtonRow}>
            {[
              weaponRef?.primaryMeleeProfileLabel ?? "Melee",
              ...alternateMeleeProfiles.map((profile) => profile.label),
              ...(pistolProfile ? ["Pistol"] : []),
            ].map((profile) => (
              <ToggleButton
                key={profile}
                selected={
                  activeProfile ===
                  (profile === (weaponRef?.primaryMeleeProfileLabel ?? "Melee") ? "Melee" : profile)
                }
                selectedClassName={colourToggleSelected.red}
                size="sm"
                onClick={() =>
                  setActiveProfile(
                    profile === (weaponRef?.primaryMeleeProfileLabel ?? "Melee") ? "Melee" : profile
                  )
                }
              >
                {profile}
              </ToggleButton>
            ))}
          </div>
        )}

        {isPistolProfile && pistolProfile ? (
          <div className={`${uiChipRow}`}>
            <StatChip label="Range" value={pistolProfile.range} />
            <StatChip label="RoF" value={pistolProfile.rof} />
            <StatChip
              label="Damage"
              value={pistolProfile.damage.replace(/\s*[IREX]$/i, "").trim()}
            />
            <DamageTypeChip damage={pistolProfile.damage} />
            <StatChip label="Pen" value={pistolProfile.pen} />
            <StatChip label="Clip" value={pistolProfile.clip} />
            <StatChip label="Reload" value={pistolProfile.reload} />
          </div>
        ) : (
          <div className={`${uiChipRow}`}>
            {thrownRange && <StatChip label="Range" value={thrownRange} />}
            {displayedMeleeDamage && (
              <StatChip label="Damage" value={displayMeleeDamage(displayedMeleeDamage)} />
            )}
            {displayedMeleeDamage && !hasMultipleProfiles && (
              <DamageTypeChip damage={displayedMeleeDamage} />
            )}
            {displayedMeleePen && <StatChip label="Pen" value={displayedMeleePen} />}
            <StatChip label="SB" value={`+${effectiveStrengthBonus}`} />
            {displayedMeleeDamage && !hasMultipleProfiles && (
              <StatChip
                label="Total"
                value={computeMeleeTotalDamage(
                  displayedMeleeDamage,
                  strengthBonus,
                  strengthBonusMultiplier
                )}
              />
            )}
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
                            <p
                              className={`${uiTextSizeBody} ${colourTextPrimary} ${uiLineParagraph}`}
                            >
                              {concealedBionicEffect}
                            </p>
                          </div>
                        </div>
                      ) : (
                        meleeCraftsmanshipDescription(craftsmanship)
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
              notes: entryNotesLine(weapon.name, weapon.itemNotes, {
                collection: "melee",
                id: weapon.id,
                notes: weapon.personalNotes,
                editable,
              }),
            }}
          />
        </div>

        {/* Weight / Value / Availability / Source */}
        <ItemMetaChips
          weight={effective.weight}
          value={weapon.value}
          availability={weapon.availability}
          source={weapon.source}
          className={`${uiChipRow} ${uiDividerSection} ${uiSpaceAbove}`}
        />

        {isPistolProfile && pistolProfile && (
          <CardSection
            title="Ammo"
            action={
              <>
                {editable && (
                  <AddButton
                    label="Add Ammo"
                    borderless
                    size="sm"
                    onClick={() => setShowPistolAmmoPicker(true)}
                  />
                )}
              </>
            }
          >
            {pistolAmmoFamily && (
              <NestedChip colour={pistolAmmoFamily.colour}>{pistolAmmoFamily.label}</NestedChip>
            )}
            {pistolAmmoEntries.length === 0 ? (
              <EmptyListMessage flush size="small">
                No ammo tracked
              </EmptyListMessage>
            ) : (
              <div className={uiStackList}>
                {pistolAmmoEntries.map((entry) => (
                  <AmmoEntryRow
                    key={entry.id}
                    entry={entry}
                    isLoaded={entry.id === loadedPistolAmmoEntry?.id}
                    editable={editable}
                    clipSize={String(pistolProfile.clip)}
                    ammoTracking="loose"
                    weightKg={pistolAmmoEntryWeightKg(
                      effective.weight,
                      String(pistolProfile.clip),
                      entry
                    )}
                    onSetLoaded={() => handleSetLoadedPistolAmmo(entry.id)}
                    onRemove={() => handleRemovePistolAmmo(entry.id)}
                    onUpdateClips={(clips) => handleUpdatePistolAmmo(entry.id, { clips })}
                    onUpdateRounds={(rounds) => handleUpdatePistolAmmo(entry.id, { rounds })}
                    onSetLooseRounds={(rounds) =>
                      handleUpdatePistolAmmo(entry.id, { rounds, clips: 0 })
                    }
                  />
                ))}
              </div>
            )}
          </CardSection>
        )}

        {isThrown && (
          <EntryQuantityRow
            quantity={weapon.quantity ?? 1}
            editable={editable}
            onUpdate={onUpdateQuantity}
          />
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

        {showPistolAmmoPicker && pistolProfile && (
          <AmmoPicker
            compatibleIds={pistolProfile.compatibleAmmoIds}
            existingNames={new Set(pistolAmmoEntries.map((entry) => entry.name))}
            showCustom={false}
            title="Add Chimera Pistol Ammo"
            editable={editable}
            closeOnSelect={false}
            onSelect={(name, referenceId) => handleAddPistolAmmo(name, referenceId)}
            onClose={() => setShowPistolAmmoPicker(false)}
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
      onToggle={() => setExpanded((e) => !e)}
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
        classChips.length > 0 || activeWeaponType || weapon.concealedBionic ? (
          <div className={`${uiChipRow} items-center`}>
            {weapon.concealedBionic && <Chip colour="pink">Concealed Bionic</Chip>}
            {weapon.concealedBionic && <Chip colour="pink">Cybernetic</Chip>}
            {classChips.map((chip) => (
              <Chip key={chip.label} colour={chip.colour}>
                {chip.label}
              </Chip>
            ))}
            {activeWeaponType && (
              <Chip colour={activeWeaponType.colour}>{activeWeaponType.label}</Chip>
            )}
          </div>
        ) : undefined
      }
      removeAction={
        editable && onRemove ? (
          <RemoveEntryButton kind="Melee Weapon" name={weapon.name} onRemove={onRemove} />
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
