import { ScreenAddButton } from "../../ui/ScreenAction";
import { useMemo, useState } from "react";
import { DEFAULT_SKILLS } from "../../data/reference/defaultSkills";
import { useSkillComputation } from "../../hooks/useSkillComputation";
import type { CharacteristicTotals } from "../corruption/characteristicModifierTotals";
import { SectionHeader } from "../../ui/SectionHeader";
import { EntryDetailLine } from "../../ui/EntryDetailLine";
import { XpCostForm } from "../../ui/forms/XpCostForm";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { ArrowLeft } from "../../ui/icons/PickerArrows";
import { SkillCategoryCard } from "../../pages/CharacterSheet/SkillsTab/SkillCategoryCard";
import {
  groupByCategory,
  nameWithinCategory,
} from "../../pages/CharacterSheet/SkillsTab/skillCategoryGroups";
import { uiSplitRow, uiStackList, uiAfterHeadingGap } from "../../ui/styles/editableStyles";
import { sanitizeNonNegativeIntegerInput } from "../../utils/formInput";
import { buildSkillCatalogue } from "../../utils/skillUtils";
import type {
  Character,
  CharField,
  Characteristics,
  EliteAdvancePurchase,
  ExperienceBlock,
  SkillEntry,
  TalentsAndTraitsBlock,
  WeaponTrainingBlock,
} from "../../types/Character";
import {
  createShownSkillLevels,
  getMissedRankEliteAdvanceOptions,
  getPackageEliteAdvanceOptions,
} from "./eliteAdvanceAccess";
import {
  buildSkillPurchase,
  nextSkillLevel,
  optionPurchase,
  type PurchasedSkillLevel,
} from "./eliteAdvancePurchase";
import { getEliteSkillPurchases } from "./eliteAdvancePurchases";
import { buildEliteSkillTierRemoval } from "./eliteAdvanceRemoval";
import { EliteSkillCard } from "./EliteSkillCard";
import { SkillFamilyCard } from "../../pages/CharacterSheet/SkillsTab/SkillGroupRow";
import { EliteUnlockedAllPicker, type EliteListTab } from "./EliteUnlockedAllPicker";
import { EmptyListMessage } from "../../ui/EmptyListMessage";

interface EliteSkillsTabProps {
  skills: SkillEntry[];
  talents: TalentsAndTraitsBlock;
  experience: ExperienceBlock;
  weaponTraining?: WeaponTrainingBlock;
  career?: string;
  rank?: string;
  isDM?: boolean;
  editable: boolean;
  getCharField: (statKey: keyof Characteristics) => CharField;
  modifierTotals?: CharacteristicTotals;
  onUpdateCharacter: (partial: Partial<Character>) => Promise<boolean>;
}

const EMPTY_WEAPON_TRAINING: WeaponTrainingBlock = { trained: [], exoticWeapons: [] };

/** A card drawn in a picker has no Remove, so its remove handler does nothing. */
const noopRemove = () => undefined;

/** The skill family whose list is open over the Elite pop-up. */
interface OpenFamily {
  tab: EliteListTab;
  query: string;
  category: string;
}

interface PendingManualSkill {
  skillId: string;
  name: string;
  level: PurchasedSkillLevel;
}

export function EliteSkillsTab({
  skills,
  talents,
  experience,
  weaponTraining = EMPTY_WEAPON_TRAINING,
  career,
  rank,
  isDM = false,
  editable,
  getCharField,
  modifierTotals = {},
  onUpdateCharacter,
}: EliteSkillsTabProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [pendingManual, setPendingManual] = useState<PendingManualSkill | null>(null);
  const [openFamily, setOpenFamily] = useState<OpenFamily | null>(null);
  const [manualCost, setManualCost] = useState("");
  const catalogue = useMemo(() => buildSkillCatalogue(skills), [skills]);
  const computedSkills = useSkillComputation({
    skills: catalogue,
    getCharField,
    modifierTotals,
    talents,
    career,
  });
  const purchases = getEliteSkillPurchases(skills);
  const missed = getMissedRankEliteAdvanceOptions({ career, rank, experience, skills, talents });
  const packageOptions = getPackageEliteAdvanceOptions({
    talents,
    skills,
    weaponTraining,
    career,
    rank,
    alternateRanks: experience.alternateRanks,
  });
  const unlockedOptions = [...missed.skills, ...packageOptions.skills];
  const shownLevel = createShownSkillLevels(skills, talents, career);
  /** The skill as a pop-up card shows it: worked out like the sheet card, with its current total. */
  const pickerSkill = (skillId: string) => computedSkills.find((entry) => entry.id === skillId);

  const closePicker = () => {
    setShowPicker(false);
    setOpenFamily(null);
    setPendingManual(null);
    setManualCost("");
  };

  const buy = (
    skillId: string,
    level: PurchasedSkillLevel,
    cost: number,
    purchase: EliteAdvancePurchase
  ) => {
    const next = buildSkillPurchase({ skills, skillId, level, cost, purchase, career, rank });
    if (!next) return undefined;
    return onUpdateCharacter({ skills: next });
  };

  /** Every skill one tab offers for the search text, each with the card that buys it. */
  const tabSkills = (tab: EliteListTab, query: string) => {
    const needle = query.trim().toLocaleLowerCase();
    const matches = (name: string) => name.toLocaleLowerCase().includes(needle);

    if (tab === "unlocked") {
      return unlockedOptions.flatMap((option) => {
        const skill = pickerSkill(option.skillId);
        if (!skill || !matches(skill.name)) return [];
        const card = (displayName?: string) => (
          <EliteSkillCard
            key={option.key}
            skill={skill}
            tier={option.level}
            displayName={displayName}
            editable={false}
            onRemove={noopRemove}
            preview
            cost={option.cost}
            onSelect={
              editable
                ? () => buy(skill.id, option.level, option.cost, optionPurchase(option, career))
                : undefined
            }
            pickerLines={
              <>
                {option.prerequisites && (
                  <EntryDetailLine label="Prerequisites" value={option.prerequisites} />
                )}
                {option.eliteAdvanceId && (
                  <EntryDetailLine
                    label="Unlocked by"
                    value={option.eliteAdvanceName ?? option.eliteAdvanceId}
                  />
                )}
              </>
            }
          />
        );
        return [{ skill, card }];
      });
    }

    const unlockedKeys = new Set(
      unlockedOptions.map((option) => `${option.skillId}:${option.level}`)
    );
    const canAdd = editable && isDM;
    return DEFAULT_SKILLS.flatMap((reference) => {
      const level = nextSkillLevel(shownLevel(reference.id));
      const skill = pickerSkill(reference.id);
      if (!level || !skill || unlockedKeys.has(`${reference.id}:${level}`)) return [];
      if (!matches(reference.name)) return [];
      const card = (displayName?: string) => (
        <EliteSkillCard
          key={`${reference.id}:${level}`}
          skill={skill}
          tier={level}
          displayName={displayName}
          editable={false}
          onRemove={noopRemove}
          preview
          onSelect={
            canAdd
              ? () => {
                  setPendingManual({ skillId: reference.id, name: reference.name, level });
                  setManualCost("");
                }
              : undefined
          }
        />
      );
      return [{ skill, card }];
    });
  };

  const renderTab = (tab: EliteListTab, query: string) => {
    const items = groupByCategory(tabSkills(tab, query), ({ skill }) => skill);
    return {
      isEmpty: items.length === 0,
      rows: (
        <PickerList>
          {items.map((item) =>
            item.type === "skill" ? (
              item.item.card()
            ) : (
              <SkillCategoryCard
                key={item.name}
                category={item.name}
                skills={item.items.map(({ skill }) => skill)}
                onOpen={() => setOpenFamily({ tab, query, category: item.name })}
              />
            )
          )}
        </PickerList>
      ),
    };
  };

  const familySkills = openFamily
    ? tabSkills(openFamily.tab, openFamily.query).filter(
        ({ skill }) => skill.category === openFamily.category
      )
    : [];

  const owned = purchases.flatMap(({ skillId, tier, purchase }) => {
    const skill = computedSkills.find((entry) => entry.id === skillId);
    if (!skill) return [];
    const removal = buildEliteSkillTierRemoval({ skills, skillId, tier, talents, career });
    const card = (
      <EliteSkillCard
        key={`${skillId}:${tier}`}
        skill={skill}
        tier={tier}
        purchase={purchase}
        editable={editable}
        blockedMessage={removal.ok ? undefined : removal.warning.message}
        onRemove={() => (removal.ok ? onUpdateCharacter(removal.update) : false)}
      />
    );
    return [{ skill, card }];
  });
  // Families sit together under one card, as on the Skills page.
  const families = new Map<string, typeof owned>();
  for (const item of owned) {
    families.set(item.skill.category, [...(families.get(item.skill.category) ?? []), item]);
  }
  const groupedCards = [...families.entries()]
    .flatMap(([category, items]) =>
      category === "General" || items.length === 1
        ? items.map(({ skill, card }) => ({ name: skill.name, node: card }))
        : [
            {
              name: category,
              node: (
                <SkillFamilyCard
                  key={category}
                  category={category}
                  skills={items.map(({ skill }) => skill)}
                >
                  {items.map(({ card }) => card)}
                </SkillFamilyCard>
              ),
            },
          ]
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ node }) => node);

  return (
    <div>
      <div className={uiSplitRow}>
        <SectionHeader>Elite Skills</SectionHeader>
        <ScreenAddButton
          editable={editable}
          add="Add Elite Skill"
          view="View Elite Skills"
          onClick={() => setShowPicker(true)}
        />
      </div>
      <section className={`${uiStackList} ${uiAfterHeadingGap}`}>
        {purchases.length === 0 && (
          <EmptyListMessage flush>No Elite skills purchased.</EmptyListMessage>
        )}
        <div className={uiStackList}>{groupedCards}</div>
      </section>

      {showPicker && (
        <EliteUnlockedAllPicker
          title={editable ? "Add Elite Skill" : "View Elite Skills"}
          onClose={closePicker}
          renderTab={renderTab}
          emptyMessage="No Elite skills available."
          suspended={pendingManual !== null || familySkills.length > 0}
        />
      )}
      {showPicker && openFamily && familySkills.length > 0 && (
        <PickerModal
          title={openFamily.category}
          query=""
          onQueryChange={() => undefined}
          onClose={() => setOpenFamily(null)}
          closeLabel={<ArrowLeft />}
          closeAriaLabel="Back"
          hideSearch
          isEmpty={false}
          suspended={pendingManual !== null}
        >
          <PickerList>
            {[...familySkills]
              .sort((a, b) => a.skill.name.localeCompare(b.skill.name))
              .map(({ skill, card }) => card(nameWithinCategory(skill)))}
          </PickerList>
        </PickerModal>
      )}
      {showPicker && pendingManual && (
        <XpCostForm
          title={`Buy ${pendingManual.name}`}
          submitLabel={`Buy ${pendingManual.name}`}
          cost={manualCost}
          onCostChange={(value) => setManualCost(sanitizeNonNegativeIntegerInput(value))}
          onClose={() => setPendingManual(null)}
          onSubmit={async () => {
            const cost = Number(manualCost);
            const saved = await buy(pendingManual.skillId, pendingManual.level, cost, {
              source: "gm-approved",
              cost,
              sourceName: "GM-approved Skill",
            });
            if (saved === false) return;
            setPendingManual(null);
            setManualCost("");
          }}
        />
      )}
    </div>
  );
}
