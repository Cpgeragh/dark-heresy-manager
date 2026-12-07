import type { ReactNode } from "react";
import type { EliteAdvancePurchase, SkillAdvanceLevel } from "../../types/Character";
import {
  CHAR_FULL_LABEL,
  CHAR_LABEL,
  type SkillWithComputed,
} from "../../pages/CharacterSheet/SkillsTab/skillsConstants";
import {
  LEVEL_BADGE,
  getSkillInfoContent,
  getTalentSourceSummary,
  skillLevelLabel,
} from "../../pages/CharacterSheet/SkillsTab/skillRowShared";
import { Chip } from "../../ui/chips/Chip";
import { OwnedEntryRow } from "../../ui/OwnedEntryRow";
import { entryNotesLine } from "../../ui/entryNotesLine";
import { characteristicChipColour, sourceChipColour } from "../../ui/styles/sourceStyles";

interface EliteSkillCardProps {
  skill: SkillWithComputed;
  /** The one tier this card stands for. */
  tier: Exclude<SkillAdvanceLevel, "untrained">;
  /** How this tier was bought; a skill drawn in a picker has not been bought yet. */
  purchase?: EliteAdvancePurchase;
  editable: boolean;
  onRemove: () => unknown;
  /** Why this tier cannot be removed yet, shown instead of the confirmation. */
  blockedMessage?: string;
  /** Drawn in a picker: a closed card that `onSelect` chooses, with no Remove. */
  preview?: boolean;
  onSelect?: () => void | Promise<unknown>;
  /** The XP cost of buying this tier, shown as a chip in a picker. */
  cost?: number;
  /** Picker-only labelled lines, such as Unlocked by and Prerequisites. */
  pickerLines?: ReactNode;
  /** The name shown inside a family list, without the family's own name. */
  displayName?: string;
}

/** One skill tier bought through an Elite Advance: the regular skill card without Upgrade and Downgrade. */
export function EliteSkillCard({
  skill,
  tier,
  purchase,
  editable,
  onRemove,
  blockedMessage,
  preview = false,
  onSelect,
  cost,
  pickerLines,
  displayName,
}: EliteSkillCardProps) {
  const total = skill.total ?? "—";
  const characteristicName = CHAR_FULL_LABEL[skill.characteristic].replace(/\s+\([^)]+\)$/, "");
  const talentSourceSummary = getTalentSourceSummary(skill);

  return (
    <OwnedEntryRow
      name={displayName ?? skill.name}
      editable={editable}
      information={getSkillInfoContent(skill)}
      informationAs="span"
      collapsible
      preview={preview}
      onSelect={onSelect}
      pickerLines={pickerLines}
      chips={
        <>
          {skill.source && (
            <Chip colour={sourceChipColour(skill.source)} className="font-code">
              {skill.source}
            </Chip>
          )}
          {cost !== undefined && (
            <Chip colour="amber" className="font-code">
              {cost} XP
            </Chip>
          )}
          <Chip
            colour={characteristicChipColour(skill.characteristic)}
            className="font-code"
            aria-label={`${characteristicName} ${total}`}
          >
            {CHAR_LABEL[skill.characteristic]} {total}
          </Chip>
          <Chip colour={skill.advanced ? "purple" : "teal"}>
            {skill.advanced ? "Advanced" : "Basic"}
          </Chip>
          <Chip colour={LEVEL_BADGE[tier]}>{skillLevelLabel(tier)}</Chip>
        </>
      }
      lines={{
        gainedFrom: purchase ? `${purchase.sourceName} (Elite Advance)` : undefined,
        talentEffects: talentSourceSummary || undefined,
        notes: preview
          ? undefined
          : entryNotesLine(skill.name, undefined, {
              collection: "skills",
              id: skill.id,
              notes: skill.personalNotes,
              editable,
            }),
      }}
      removal={{ kind: "Skill", onRemove, blockedMessage }}
    />
  );
}
