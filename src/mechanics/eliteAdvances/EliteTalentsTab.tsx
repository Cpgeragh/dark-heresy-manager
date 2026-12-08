import { ScreenAddButton } from "../../ui/ScreenAction";
import { useState } from "react";
import { findCareerByName, TALENT_LIST, type TalentData } from "shared-rules";
import type {
  ArcheotechItem,
  Character,
  CyberneticItem,
  EliteAdvancePurchase,
  ExperienceBlock,
  InsanityBlock,
  MeleeWeapon,
  PsychicBlock,
  RangedWeapon,
  SkillEntry,
  TalentEntry,
  TalentsAndTraitsBlock,
  WeaponTrainingBlock,
} from "../../types/Character";
import { OwnedEntryRow } from "../../ui/OwnedEntryRow";
import { SectionHeader } from "../../ui/SectionHeader";
import { Chip } from "../../ui/chips/Chip";
import { EntryDetailLine } from "../../ui/EntryDetailLine";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { ArrowLeft } from "../../ui/icons/PickerArrows";
import { uiSplitRow, uiStackList, uiAfterHeadingGap } from "../../ui/styles/editableStyles";
import { removeWeaponTrainingGroup } from "../../utils/weaponTrainingRemoval";
import { EntryCard, TalentGroupCard } from "../talents/TalentEntryCards";
import { TalentPickerModal, type UnlockedTalentTab } from "../talents/TalentPickerModal";
import { buildTalentRemovalUpdate } from "../talents/talentRemovalRules";
import { makeTalentEntry } from "../talents/talentUtils";
import { useTalentAcquisitionFlow } from "../talents/useTalentAcquisitionFlow";
import {
  getMissedRankEliteAdvanceOptions,
  getPackageEliteAdvanceOptions,
  type MissedRankTalentOption,
} from "./eliteAdvanceAccess";
import { buildFixedTalentPurchase } from "./eliteAdvancePurchase";
import { getEliteTalentPurchases, getEliteTrainingPurchases } from "./eliteAdvancePurchases";
import { EmptyListMessage } from "../../ui/EmptyListMessage";

interface EliteTalentsTabProps {
  talents: TalentsAndTraitsBlock;
  skills: SkillEntry[];
  experience: ExperienceBlock;
  insanity: InsanityBlock;
  psychic?: PsychicBlock;
  cybernetics?: CyberneticItem[];
  rangedWeapons?: RangedWeapon[];
  meleeWeapons?: MeleeWeapon[];
  archeotech?: ArcheotechItem[];
  willpowerBonus?: number;
  weaponTraining?: WeaponTrainingBlock;
  career?: string;
  rank?: string;
  isDM?: boolean;
  editable: boolean;
  onUpdateCharacter: (partial: Partial<Character>) => Promise<boolean>;
}

const EMPTY_PSYCHIC: PsychicBlock = { psyRating: 0, minorPowers: [], majorPowers: [] };
const EMPTY_WEAPON_TRAINING: WeaponTrainingBlock = { trained: [], exoticWeapons: [] };

/** A card drawn in a picker has no Remove, so its remove handler does nothing. */
const noopRemove = () => undefined;

const LINKED_POWERS_MESSAGE =
  "This Talent cannot be removed until its linked Psychic powers are removed. Remove those powers on the Psychic page first, then remove the Talent here.";

export function EliteTalentsTab({
  talents,
  skills,
  experience,
  insanity,
  psychic = EMPTY_PSYCHIC,
  cybernetics = [],
  rangedWeapons = [],
  meleeWeapons = [],
  archeotech = [],
  willpowerBonus = 0,
  weaponTraining = EMPTY_WEAPON_TRAINING,
  career,
  rank,
  isDM = false,
  editable,
  onUpdateCharacter,
}: EliteTalentsTabProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [openTalentId, setOpenTalentId] = useState<string | null>(null);
  const {
    addTalent: addTalentThroughAcquisition,
    acquisitionPending,
    acquisitionModal,
  } = useTalentAcquisitionFlow({
    talents,
    career,
    psychic,
    cybernetics,
    rangedWeapons,
    meleeWeapons,
    archeotech,
    insanity,
    willpowerBonus,
    weaponTraining,
    onSave: onUpdateCharacter,
  });
  const missed = getMissedRankEliteAdvanceOptions({ career, rank, experience, skills, talents });
  const packageOptions = getPackageEliteAdvanceOptions({
    talents,
    skills,
    weaponTraining,
    career,
    rank,
    alternateRanks: experience.alternateRanks,
  });
  const unlockedOptions = [...missed.talents, ...packageOptions.talents];
  const talentPurchases = getEliteTalentPurchases(talents.talents);
  const trainingPurchases = getEliteTrainingPurchases(weaponTraining);
  const careerData = findCareerByName(career);
  const powers = [...psychic.minorPowers, ...psychic.majorPowers];

  const removeTalent = async (uid: string, restoreOneTimeEffects = false) => {
    const entry = talents.talents.find((talent) => talent.uid === uid);
    if (!entry) return;
    return onUpdateCharacter(
      buildTalentRemovalUpdate({
        entry,
        restoreOneTimeEffects,
        talents,
        psychic,
        cybernetics,
        insanity,
        rangedWeapons,
        meleeWeapons,
        archeotech,
      })
    );
  };

  const linkedMessage = (entry: TalentEntry) =>
    powers.some((power) => power.psyRatingTalentEntryUid === entry.uid)
      ? LINKED_POWERS_MESSAGE
      : undefined;
  // Talents bought more than once sit together under one card, as on the Talents page.
  const families = new Map<string, TalentEntry[]>();
  for (const entry of talentPurchases) {
    families.set(entry.talentId, [...(families.get(entry.talentId) ?? []), entry]);
  }
  const talentCards = [...families.entries()]
    .map(([talentId, entries]) => ({
      talentId,
      entries,
      name: TALENT_LIST.find((talent) => talent.id === talentId)?.name ?? entries[0].name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ talentId, entries, name }) =>
      entries.length > 1 ? (
        <TalentGroupCard
          key={talentId}
          name={name}
          entries={entries}
          editable={editable}
          onRemove={removeTalent}
          blockedMessageFor={linkedMessage}
        />
      ) : (
        <EntryCard
          key={entries[0].uid}
          entry={entries[0]}
          editable={editable}
          onRemove={removeTalent}
          removable={!linkedMessage(entries[0])}
          removalBlockedMessage={linkedMessage(entries[0])}
        />
      )
    );

  const buyUnlocked = (option: MissedRankTalentOption) => {
    const purchase = buildFixedTalentPurchase({ option, weaponTraining, career, rank });
    if (!purchase) return undefined;
    if (purchase.kind === "training") {
      return onUpdateCharacter({ weaponTraining: purchase.weaponTraining });
    }
    return addTalentThroughAcquisition(purchase.entry);
  };

  const buyManual = (entry: TalentEntry) => {
    const reference = TALENT_LIST.find((talent) => talent.id === entry.talentId) as
      | TalentData
      | undefined;
    const cost = entry.xpPurchase?.cost ?? entry.manualCost ?? 0;
    const eliteAdvancePurchase: EliteAdvancePurchase = {
      source: reference?.faithGroup ? "faith-talent" : "gm-approved",
      cost,
      sourceName: reference?.faithGroup ? "GM-approved Faith Talent" : "GM-approved Talent",
    };
    return addTalentThroughAcquisition({ ...entry, eliteAdvancePurchase });
  };

  const unlockedCard = (option: MissedRankTalentOption, talent: TalentData, inGroup = false) => {
    const replacedRank = option.replacedRankId
      ? careerData?.ranks.find((entry) => entry.id === option.replacedRankId)
      : undefined;
    return (
      <EntryCard
        key={option.key}
        entry={makeTalentEntry(talent, option.specialisation)}
        displayName={inGroup ? option.specialisation : undefined}
        editable={false}
        onRemove={noopRemove}
        preview
        onSelect={editable ? () => buyUnlocked(option) : undefined}
        extraChips={<Chip colour="amber">{option.cost} XP</Chip>}
        pickerLines={
          <>
            {option.prerequisites && (
              <EntryDetailLine label="Prerequisites" value={option.prerequisites} />
            )}
            {option.eliteAdvanceId ? (
              <EntryDetailLine
                label="Unlocked by"
                value={option.eliteAdvanceName ?? option.eliteAdvanceId}
              />
            ) : (
              <EntryDetailLine
                label="Missed rank"
                value={replacedRank?.name ?? option.replacedRankId}
              />
            )}
          </>
        }
      />
    );
  };

  /** The unlocked choices matching the search text, gathered under the Talent they belong to. */
  const unlockedTalents = (query: string) => {
    const needle = query.trim().toLocaleLowerCase();
    const gathered = new Map<string, { talent: TalentData; options: MissedRankTalentOption[] }>();
    for (const option of unlockedOptions) {
      const talent = TALENT_LIST.find((entry) => entry.id === option.talentId) as
        | TalentData
        | undefined;
      if (!talent || !talent.name.toLocaleLowerCase().includes(needle)) continue;
      const options = [...(gathered.get(talent.id)?.options ?? []), option];
      gathered.set(talent.id, { talent, options });
    }
    return [...gathered.values()].sort((left, right) =>
      left.talent.name.localeCompare(right.talent.name, "en-GB")
    );
  };

  const unlockedTab: UnlockedTalentTab = {
    isUnlocked: (talentId, specialisation) =>
      unlockedOptions.some(
        (option) =>
          option.talentId === talentId &&
          (option.specialisation ?? "").toLocaleLowerCase() ===
            (specialisation ?? "").toLocaleLowerCase()
      ),
    render: (query) => {
      const rows = unlockedTalents(query);
      return {
        isEmpty: rows.length === 0,
        rows: (
          <PickerList>
            {rows.map(({ talent, options }) =>
              options.length > 1 ? (
                <PickerCard
                  key={talent.id}
                  name={talent.name}
                  opensScreen
                  onSelect={() => setOpenTalentId(talent.id)}
                />
              ) : (
                unlockedCard(options[0], talent)
              )
            )}
          </PickerList>
        ),
      };
    },
  };

  const openTalent = openTalentId
    ? unlockedTalents("").find(({ talent }) => talent.id === openTalentId)
    : undefined;

  return (
    <div>
      <div className={uiSplitRow}>
        <SectionHeader>Elite Talents</SectionHeader>
        <ScreenAddButton
          editable={editable}
          add="Add Elite Talent"
          view="View Elite Talents"
          onClick={() => setShowPicker(true)}
        />
      </div>
      <section className={`${uiStackList} ${uiAfterHeadingGap}`}>
        {talentPurchases.length === 0 && trainingPurchases.length === 0 && (
          <EmptyListMessage flush>No Elite talents purchased.</EmptyListMessage>
        )}
        <div className={uiStackList}>
          {talentCards}
          {trainingPurchases.map(({ id, name, purchase }) => (
            <OwnedEntryRow
              key={id}
              name={name}
              editable={editable}
              collapsible
              lines={{ gainedFrom: `${purchase.sourceName} (Elite Advance)` }}
              removal={{
                kind: "Talent",
                onRemove: () =>
                  onUpdateCharacter({
                    weaponTraining: removeWeaponTrainingGroup(weaponTraining, id),
                  }),
              }}
            />
          ))}
        </div>
      </section>

      {showPicker && (
        <TalentPickerModal
          title={editable ? "Add Elite Talent" : "View Elite Talents"}
          listData={[]}
          overflowListData={TALENT_LIST}
          entries={talents.talents}
          useTalentBehaviours
          editable={editable}
          isDM={isDM}
          onAdd={buyManual}
          onClose={() => {
            setShowPicker(false);
            setOpenTalentId(null);
          }}
          career={career}
          rank={rank}
          initialShowOverflow
          overflowBackCloses
          suspended={acquisitionPending || openTalent !== undefined}
          unlockedTab={unlockedTab}
        />
      )}
      {showPicker && openTalent && (
        <PickerModal
          title={openTalent.talent.name}
          query=""
          onQueryChange={() => undefined}
          onClose={() => setOpenTalentId(null)}
          closeLabel={<ArrowLeft />}
          closeAriaLabel="Back"
          hideSearch
          isEmpty={false}
          suspended={acquisitionPending}
        >
          <PickerList>
            {openTalent.options.map((option) => unlockedCard(option, openTalent.talent, true))}
          </PickerList>
        </PickerModal>
      )}
      {acquisitionModal}
    </div>
  );
}
