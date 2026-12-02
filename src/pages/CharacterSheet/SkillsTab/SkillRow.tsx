// src/pages/CharacterSheet/SkillsTab/SkillRow.tsx

import { useState, useCallback } from "react";
import type { SkillAdvanceLevel } from "../../../types/Character";
import { CHAR_FULL_LABEL, CHAR_LABEL, type SkillWithComputed } from "./skillsConstants";
import type { SkillTierAccess } from "shared-rules";
import { characteristicChipColour, sourceChipColour } from "../../../ui/styles/sourceStyles";
import { Chip } from "../../../ui/chips/Chip";
import { getSkillEliteLockWarning } from "../../../mechanics/eliteAdvances/eliteAdvanceWarnings";
import { recordComponentRender } from "../../../performance/performanceMetrics";
import { OwnedEntryRow } from "../../../ui/OwnedEntryRow";
import { entryNotesLine } from "../../../ui/entryNotesLine";
import { EntryActionButton } from "../../../ui/buttons/EntryActionButton";
import {
  LEVEL_BADGE,
  getSkillInfoContent,
  getTalentSourceSummary,
  skillLevelLabel,
} from "./skillRowShared";
import { ConfirmModal } from "../../../ui/modals/ConfirmModal";

interface SkillRowProps {
  skill: SkillWithComputed;
  editable: boolean;
  /** Changes the skill's level; a skill drawn in a picker needs none. */
  updateLevel?: (id: string, level: SkillAdvanceLevel) => void | Promise<boolean | void>;
  /** What buying this skill's next tier looks like right now. */
  nextTierAccess?: SkillTierAccess;
  /** Drawn in a picker: a closed card that `onSelect` chooses, with no Remove and no Upgrade. */
  preview?: boolean;
  onSelect?: () => void | Promise<unknown>;
  /** The name shown on the card when it differs from the skill's own name, such as a skill listed inside its category. */
  displayName?: string;
  /** The XP cost of training this skill, shown as a chip in a picker. */
  cost?: number;
}

export function SkillRow({
  skill,
  editable,
  updateLevel,
  nextTierAccess,
  preview = false,
  onSelect,
  displayName,
  cost,
}: SkillRowProps) {
  recordComponentRender(preview ? "SkillPreviewRow" : "SkillRow");
  const [upgradeArmed, setUpgradeArmed] = useState(false);

  const levelBadgeColour = LEVEL_BADGE[skill.level];
  const talentSourceSummary = getTalentSourceSummary(skill);
  const skillInfoContent = getSkillInfoContent(skill);

  const handleRemove = useCallback(
    () => updateLevel?.(skill.id, "untrained"),
    [skill.id, updateLevel]
  );

  const purchasedLevel = skill.baseLevel ?? skill.level;
  const eliteAdvancePurchase =
    purchasedLevel === "untrained" ? undefined : skill.eliteAdvancePurchases?.[purchasedLevel];
  const downgradeLevel: SkillAdvanceLevel | undefined =
    purchasedLevel === "+20" ? "+10" : purchasedLevel === "+10" ? "trained" : undefined;
  const downgradeLabel = downgradeLevel === "trained" ? "Trained" : downgradeLevel;
  const handleDowngrade = useCallback(
    () => (downgradeLevel ? updateLevel?.(skill.id, downgradeLevel) : undefined),
    [downgradeLevel, skill.id, updateLevel]
  );

  const eliteLockMessage = getSkillEliteLockWarning({ ...skill, level: purchasedLevel }, "remove");
  const canRemove =
    editable &&
    skill.level !== "untrained" &&
    !(skill.talentMinimumLevel && skill.baseLevel === "untrained");
  const hasCareerUpgrade = editable && nextTierAccess?.status === "unlocked";
  const levelLabel = skillLevelLabel(skill.level);
  const total = skill.total ?? "—";
  const characteristicName = CHAR_FULL_LABEL[skill.characteristic].replace(/\s+\([^)]+\)$/, "");

  return (
    <>
      <OwnedEntryRow
        name={skill.name}
        editable={editable}
        displayName={displayName}
        information={skillInfoContent}
        informationAs="span"
        collapsible
        preview={preview}
        onSelect={onSelect}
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
            <Chip colour={levelBadgeColour}>{levelLabel}</Chip>
          </>
        }
        lines={{
          gainedFrom: eliteAdvancePurchase
            ? `${eliteAdvancePurchase.sourceName} (Elite Advance)`
            : undefined,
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
        actions={
          hasCareerUpgrade && nextTierAccess?.status === "unlocked" ? (
            <EntryActionButton onClick={() => setUpgradeArmed(true)}>
              Upgrade to {nextTierAccess.level}
            </EntryActionButton>
          ) : undefined
        }
        removal={{
          kind: "Skill",
          onRemove: handleRemove,
          hidden: !canRemove,
          blockedMessage: eliteLockMessage,
          extra:
            downgradeLevel && !eliteAdvancePurchase
              ? {
                  label: `Downgrade to ${downgradeLabel}`,
                  message: `Downgrade ${skill.name} to ${downgradeLabel}, or remove it from this character?`,
                  onClick: handleDowngrade,
                }
              : undefined,
        }}
      />

      {upgradeArmed && nextTierAccess?.status === "unlocked" && (
        <ConfirmModal
          title="Upgrade Skill"
          message={`Upgrade ${skill.name} to ${nextTierAccess.level} for ${nextTierAccess.cost} XP?`}
          confirmLabel="Upgrade"
          onConfirm={async () => {
            const saved = await updateLevel?.(skill.id, nextTierAccess.level);
            if (saved !== false) setUpgradeArmed(false);
          }}
          onCancel={() => setUpgradeArmed(false)}
        />
      )}
    </>
  );
}
