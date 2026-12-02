import { DEFAULT_SKILLS } from "../../data/reference/defaultSkills";
import { ELITE_ADVANCES, type TalentBehaviour, type TalentData } from "shared-rules";
import type {
  PsychicBlock,
  PsychicPower,
  TalentEntry,
  TalentsAndTraitsBlock,
} from "../../types/Character";
import type { CustomTraitData } from "../../types/CustomItems";
import type { SkillSource } from "../../types/SkillSource";

const ORDINARY_BEHAVIOUR: TalentBehaviour = { kind: "ordinary" };

/** A Trait entry built from a custom trait's data, for adding it to a character and for showing it in the Trait picker. */
export function buildCustomTraitEntry(
  uid: string,
  talentId: string,
  data: CustomTraitData,
  customLibraryId: string,
  customLibraryVersionId: string
): TalentEntry {
  return { uid, talentId, ...data, customLibraryId, customLibraryVersionId };
}

export const PSYCHIC_TALENT_ID_BY_GROUP = {
  minor: "minor-psychic-power",
  major: "psychic-power",
} as const;

export function getPsyRatingAcquisitionGrants(
  rating: number,
  willpowerBonus: number,
  route: "known" | "new"
): { minor: number; major: number; newDiscipline: boolean } {
  const halfBonus = Math.ceil(willpowerBonus / 2);
  const newDiscipline = rating === 3 || route === "new";
  const minor = rating === 3 || ([4, 6].includes(rating) && !newDiscipline) ? halfBonus : 0;
  return {
    minor,
    major: newDiscipline ? 1 : halfBonus,
    newDiscipline,
  };
}

export function needsTalentAcquisition(
  entry: TalentEntry,
  talents: TalentsAndTraitsBlock
): boolean {
  if (/^psy-rating-[3-6]$/.test(entry.talentId)) return true;
  if (entry.talentId === "cult-briefing") {
    return ["Heretek", "Pleasure", "Blood", "Culture"].includes(entry.specialisation ?? "");
  }
  if (entry.talentId === "sicarius-tutoring") {
    return ["Guardsman", "Scum"].includes(entry.specialisation ?? "");
  }
  if (
    ["touched-by-the-fates", "purity-of-flesh", "rite-of-pure-thought"].includes(entry.talentId)
  ) {
    return true;
  }
  if (entry.talentId === "reformed-skin") {
    return talents.talents.some(
      (owned) =>
        owned.talentId === "purity-of-flesh" &&
        (owned.acquisition?.purity?.fatePointsGained ?? 0) > 0
    );
  }
  return false;
}

export function normaliseSources(source: SkillSource | SkillSource[]): SkillSource[] {
  return Array.isArray(source) ? source : [source];
}

export function normaliseTalentChoice(value: string): string {
  return value.trim().toLocaleLowerCase();
}

export function getTalentBehaviour(talent: TalentData): TalentBehaviour {
  if (talent.id === "talented") {
    return {
      kind: "fixed-repeatable",
      options: DEFAULT_SKILLS.map((skill) => skill.name),
    };
  }
  return talent.behaviour ?? ORDINARY_BEHAVIOUR;
}

export function hasTalentChoice(entries: readonly TalentEntry[], choice: string): boolean {
  const normalised = normaliseTalentChoice(choice);
  return entries.some(
    (entry) =>
      entry.specialisation !== undefined &&
      normaliseTalentChoice(entry.specialisation) === normalised
  );
}

export function getAvailableTalentChoices(
  talent: TalentData,
  entries: readonly TalentEntry[]
): readonly string[] {
  const behaviour = getTalentBehaviour(talent);
  if (behaviour.kind === "fixed-single") {
    return entries.length > 0 ? [] : behaviour.options;
  }
  if (behaviour.kind === "fixed-repeatable") {
    return behaviour.options.filter((option) => !hasTalentChoice(entries, option));
  }
  if (behaviour.kind === "hybrid") {
    return behaviour.options
      .filter((option) => !("value" in option) || !hasTalentChoice(entries, option.value))
      .map((option) => option.label);
  }
  return [];
}

export function isTalentAvailableInPicker(
  talent: TalentData,
  allEntries: readonly TalentEntry[]
): boolean {
  const entries = allEntries.filter((entry) => entry.talentId === talent.id);
  const behaviour = getTalentBehaviour(talent);

  switch (behaviour.kind) {
    case "managed-elsewhere":
      return false;
    case "ranked":
      return behaviour.maxPurchases === undefined || entries.length < behaviour.maxPurchases;
    case "fixed-repeatable":
      return getAvailableTalentChoices(talent, entries).length > 0;
    case "fixed-single":
      return entries.length === 0;
    case "hybrid":
    case "repeatable-free-text":
    case "psychic-purchase":
      return true;
    case "ordinary":
      return talent.repeatable === true || entries.length === 0;
  }
}

export function makeTalentEntry(
  talent: TalentData,
  specialisation?: string,
  manualCost?: number
): TalentEntry {
  const trimmed = specialisation?.trim();
  return {
    uid: crypto.randomUUID(),
    talentId: talent.id,
    name: trimmed ? `${talent.name} (${trimmed})` : talent.name,
    ...(trimmed ? { specialisation: trimmed } : {}),
    ...(manualCost !== undefined ? { manualCost } : {}),
  };
}

function allPsychicPowers(psychic: PsychicBlock): PsychicPower[] {
  return [...psychic.minorPowers, ...psychic.majorPowers];
}

export function getLinkedTalentEntryUids(psychic: PsychicBlock): ReadonlySet<string> {
  return new Set(
    allPsychicPowers(psychic)
      .map((power) => power.talentEntryUid)
      .filter((uid): uid is string => Boolean(uid))
  );
}

function getPsychicTalentPurchases(
  talents: TalentsAndTraitsBlock,
  group: "minor" | "major"
): TalentEntry[] {
  const talentId = PSYCHIC_TALENT_ID_BY_GROUP[group];
  const purchases = talents.talents.filter((entry) => entry.talentId === talentId);
  if (group !== "minor") return purchases;

  const packageGrants = (talents.eliteAdvances ?? []).flatMap((entry) => {
    const reference = ELITE_ADVANCES.find((advance) => advance.id === entry.eliteAdvanceId);
    return Array.from({ length: reference?.grantedMinorPsychicPowers ?? 0 }, (_, index) => ({
      uid: `elite-advance:${entry.uid}:minor-psychic-power:${index}`,
      talentId,
      name: "Minor Psychic Power",
      grantedByTalentEntryUid: entry.uid,
      grantedByTalentName: reference?.name ?? entry.name,
      grantedByType: "Elite Advance" as const,
    }));
  });

  return [...purchases, ...packageGrants];
}

export function getAvailablePsychicTalentPurchases(
  talents: TalentsAndTraitsBlock,
  psychic: PsychicBlock,
  group: "minor" | "major"
): TalentEntry[] {
  const linked = getLinkedTalentEntryUids(psychic);
  return getPsychicTalentPurchases(talents, group).filter((entry) => !linked.has(entry.uid));
}

export function linkPowerToTalentPurchase(
  psychic: PsychicBlock,
  talents: TalentsAndTraitsBlock,
  powerId: string,
  talentEntryUid: string
): PsychicBlock {
  if (getLinkedTalentEntryUids(psychic).has(talentEntryUid)) return psychic;

  const group = psychic.minorPowers.some((power) => power.id === powerId)
    ? "minor"
    : psychic.majorPowers.some((power) => power.id === powerId)
      ? "major"
      : null;
  if (!group) return psychic;

  const purchase = getPsychicTalentPurchases(talents, group).find(
    (entry) => entry.uid === talentEntryUid
  );
  if (purchase?.talentId !== PSYCHIC_TALENT_ID_BY_GROUP[group]) return psychic;

  const field = group === "minor" ? "minorPowers" : "majorPowers";
  const target = psychic[field].find((power) => power.id === powerId);
  if (!target || target.talentEntryUid) return psychic;

  return {
    ...psychic,
    [field]: psychic[field].map((power) =>
      power.id === powerId ? { ...power, talentEntryUid } : power
    ),
  };
}

export interface AvailablePsyRatingGrant {
  entry: TalentEntry;
  remaining: number;
}

export function getAvailablePsyRatingPowerGrants(
  talents: TalentsAndTraitsBlock,
  psychic: PsychicBlock,
  group: "minor" | "major"
): AvailablePsyRatingGrant[] {
  const field = group === "minor" ? "minorPowers" : "majorPowers";
  return talents.talents.flatMap((entry) => {
    if (!/^psy-rating-[1-6]$/.test(entry.talentId)) return [];
    const allowed =
      group === "minor"
        ? (entry.acquisition?.psyRatingMinorPowerGrants ?? 0)
        : (entry.acquisition?.psyRatingMajorPowerGrants ?? 0);
    const used = psychic[field].filter(
      (power) => power.psyRatingTalentEntryUid === entry.uid
    ).length;
    const remaining = Math.max(0, allowed - used);
    return remaining > 0 ? [{ entry, remaining }] : [];
  });
}

export function linkPowerToPsyRatingGrant(
  psychic: PsychicBlock,
  talents: TalentsAndTraitsBlock,
  powerId: string,
  psyRatingTalentEntryUid: string
): PsychicBlock {
  const group = psychic.minorPowers.some((power) => power.id === powerId)
    ? "minor"
    : psychic.majorPowers.some((power) => power.id === powerId)
      ? "major"
      : null;
  if (!group) return psychic;
  const target =
    group === "minor"
      ? psychic.minorPowers.find((power) => power.id === powerId)
      : psychic.majorPowers.find((power) => power.id === powerId);
  if (!target || target.talentEntryUid || target.psyRatingTalentEntryUid) return psychic;
  const grantEntry = talents.talents.find((entry) => entry.uid === psyRatingTalentEntryUid);
  if (
    group === "major" &&
    grantEntry?.acquisition?.psyRatingDiscipline &&
    target.discipline?.toLocaleLowerCase() !==
      grantEntry.acquisition.psyRatingDiscipline.toLocaleLowerCase()
  ) {
    return psychic;
  }
  const available = getAvailablePsyRatingPowerGrants(talents, psychic, group);
  if (!available.some((grant) => grant.entry.uid === psyRatingTalentEntryUid)) return psychic;
  const field = group === "minor" ? "minorPowers" : "majorPowers";
  return {
    ...psychic,
    [field]: psychic[field].map((power) =>
      power.id === powerId ? { ...power, psyRatingTalentEntryUid } : power
    ),
  };
}
