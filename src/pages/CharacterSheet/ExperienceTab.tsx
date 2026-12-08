import { useState } from "react";
import { recordComponentRender } from "../../performance/performanceMetrics";
import type { Character, ExperienceBlock, XpTransaction } from "../../types/Character";
import {
  buildRankCards,
  type RankCard,
  type RankCardEntry,
  type RankCardEntryKind,
} from "../../mechanics/experience/rankCards";
import {
  ALTERNATE_RANKS,
  getAlternateRankTitles,
  getCareerRankProgression,
  getRankDisplayName,
  type CareerRankProgression,
} from "shared-rules";
import {
  applyCareerRankUp,
  clearRankUpXpCost,
  setRankUpXpCost,
} from "../../mechanics/experience/xpTransactions";
import {
  uiChipRow,
  editableInputClass,
  uiInfoModalWrapper,
  uiCardTitle,
  uiTextBody,
  uiTextLabel,
  uiTextPlaceholder,
  uiTextMeta,
  uiStackBody,
  uiStackField,
  uiStackList,
  uiStackSection,
  uiStackPage,
  uiTwoColumnGrid,
  uiSummaryGrid,
  uiOptionGrid,
  uiDesktopColumns,
  uiLabelValueGrid,
  uiSplitRow,
  uiSplitRowTop,
  uiDividerSection,
  uiDesktopColumnDivider,
  uiDividerLeft,
  uiTextErrorLineBody,
  uiUnderLabel,
  uiDividerSectionEnd,
} from "../../ui/styles/editableStyles";
import { SectionHeader } from "../../ui/SectionHeader";
import { DividedList, DividedListRow } from "../../ui/DividedList";
import { Chip } from "../../ui/chips/Chip";
import { Button } from "../../ui/buttons/Button";
import { ModalShell } from "../../ui/modals/ModalShell";
import { ModalHeader } from "../../ui/modals/ModalHeader";
import { FormLabel } from "../../ui/forms/FormLabel";
import { RequiredFieldsNote } from "../../ui/forms/CustomFormFooter";
import { CustomFormShell } from "../../ui/forms/CustomFormShell";
import { InfoModal } from "../../components/InfoModal";
import { AccordionCard } from "../../ui/AccordionCard";
import { OptionPickerScreen } from "../../ui/pickers/OptionPickerScreen";
import { SegmentedTabs, type SegmentedTabOption } from "../../ui/SegmentedTabs";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiSwipeablePanelMinHeight,
  uiSwipeableTabPanel,
} from "../../ui/styles/segmentedTabStyles";
import { useSwipeableTabs } from "../../hooks/useSwipeableTabs";
import {
  colourAmberPlain,
  colourCareerPathOutline,
  colourSuccessPlain,
  colourTextPrimary,
  type ChipColour,
  colourMetadataLabelText,
  colourErrorText,
} from "../../ui/styles/colourTokens";
import {
  applyAlternateRankEliteAdvanceGrants,
  applyAlternateRankGearGrants,
  applyAlternateRankMeleeWeaponGrant,
} from "../../mechanics/experience/alternateRankGrants";
import { MELEE_WEAPON_REFERENCE } from "../../data/reference/weaponReference";
import { useXpHistory } from "../../hooks/useXpHistory";
import { xpHistoryDate } from "../../utils/xpHistory";
import { formatDateTime } from "../../utils/formatDateTime";
import { uiCorner } from "../../ui/styles/shapeStyles";
import { uiWidthSmall, uiWidthMedium } from "../../ui/styles/widthStyles";
import {
  uiTextSizeBody,
  uiTextSizeHeading,
  uiTextSizeNumber,
  uiTextSizeNumberBig,
  uiTextSizeXpSummaryLabel,
} from "../../ui/styles/textSizeStyles";
import { EmptyListMessage } from "../../ui/EmptyListMessage";
import { uiCapsLabel, uiWeightStrong } from "../../ui/styles/typographyStyles";
import { uiPanelBodyPadding, uiSummaryCellPadding } from "../../ui/styles/paddingStyles";
import { uiButtonSizes } from "../../ui/styles/buttonStyles";
import { uiSpaceBelowTight } from "../../ui/styles/marginStyles";
import { uiGapPair } from "../../ui/styles/gapStyles";

interface ExperienceTabProps {
  campaignId: string;
  character: Character;
  isDM: boolean;
  editable: boolean;
  onUpdate: (next: ExperienceBlock) => Promise<boolean>;
  onAdjustXp: (amountXp: number, reason: string) => Promise<boolean>;
  onUpdateCharacter: (partial: Record<string, unknown>) => Promise<boolean>;
}

const ENTRY_KIND_LABELS: Record<RankCardEntryKind, string> = {
  characteristic: "Characteristic",
  skill: "Skill",
  talent: "Talent",
  trait: "Trait",
  "elite-advance": "Elite Advance",
  "weapon-training": "Weapon Training",
  "xp-spend": "XP Spend",
};

const ENTRY_KIND_COLOURS: Record<RankCardEntryKind, ChipColour> = {
  characteristic: "sky",
  skill: "blue",
  talent: "amber",
  trait: "violet",
  "elite-advance": "fuchsia",
  "weapon-training": "emerald",
  "xp-spend": "red",
};

type CareerPurchaseKind = Extract<
  RankCardEntryKind,
  "skill" | "talent" | "trait" | "weapon-training"
>;

const CAREER_PURCHASE_GROUPS: readonly {
  kind: CareerPurchaseKind;
  label: string;
}[] = [
  { kind: "skill", label: "Skills" },
  { kind: "talent", label: "Talents" },
  { kind: "trait", label: "Traits" },
  { kind: "weapon-training", label: "Weapon Training" },
];

type XpAction = XpTransaction["type"];

const XP_SUMMARY_LABEL_CLASS = `whitespace-nowrap ${uiTextSizeXpSummaryLabel} ${uiCapsLabel} ${colourMetadataLabelText}`;
const ACTIVE_RANK_CHOICE_CLASS = `inline-flex w-full items-center justify-center ${uiCorner} ${uiButtonSizes.md} ${uiWeightStrong} ${colourCareerPathOutline}`;
const RANK_DETAIL_KEYS = ["career", "additional"] as const;
type RankDetailKey = (typeof RANK_DETAIL_KEYS)[number];
const RANK_DETAIL_OPTIONS = [
  {
    value: "career",
    label: "Career Purchases",
    tone: "sky",
  },
  {
    value: "additional",
    label: "Additional XP",
    tone: "rose",
  },
] as const satisfies readonly SegmentedTabOption<RankDetailKey>[];

function XpTransactionModal({
  action,
  experience,
  rankId,
  onApply,
  onAdjustXp,
  onClose,
}: {
  action: XpAction;
  experience: ExperienceBlock;
  rankId: string;
  onApply: (next: ExperienceBlock) => void | Promise<boolean>;
  onAdjustXp?: (amountXp: number, reason: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const existingRankUpCosts = (experience.transactions ?? []).filter(
    (transaction) => transaction.type === "spend" && transaction.rankId === rankId
  );
  const existingRankUpCostAmount = existingRankUpCosts.reduce(
    (total, transaction) => total + transaction.amount,
    0
  );
  const existingRankUpCostReason = existingRankUpCosts
    .map((transaction) => transaction.reason?.trim())
    .filter(Boolean)
    .join("; ");
  const [amountDraft, setAmountDraft] = useState(
    action === "spend" && existingRankUpCostAmount > 0 ? String(existingRankUpCostAmount) : ""
  );
  const [reason, setReason] = useState(action === "spend" ? existingRankUpCostReason : "");
  const amount = Number(amountDraft);
  const remaining = experience.total - experience.spent;
  const isSpend = action === "spend";
  const isRemove = action === "remove";
  const isChangingRankUpCost = isSpend && existingRankUpCostAmount > 0;
  const availableForAction = isSpend ? remaining + existingRankUpCostAmount : remaining;
  const validAmount =
    /^\d+$/.test(amountDraft) &&
    Number.isInteger(amount) &&
    amount > 0 &&
    reason.trim().length > 0 &&
    (!(isSpend || isRemove) || amount <= availableForAction);

  const title = isChangingRankUpCost
    ? "Change XP Cost"
    : isSpend
      ? "Spend XP"
      : isRemove
        ? "Remove XP"
        : "Add XP";
  const modalTitle = isSpend ? (
    <span className={`inline-flex items-center justify-center ${uiGapPair}`}>
      <span>{title}</span>
      <span className={uiInfoModalWrapper}>
        <InfoModal
          title="Rank Up XP Cost"
          content="Apply an XP cost to this Rank Up. It will appear under Additional XP Spent on the current Rank card."
        />
      </span>
    </span>
  ) : (
    title
  );

  const submit = async () => {
    if (!validAmount || (!isSpend && !onAdjustXp)) return;
    const transaction = {
      id: crypto.randomUUID(),
      amount,
      reason,
      rankId,
    };
    setSaving(true);
    const saved = isSpend
      ? await onApply(setRankUpXpCost(experience, transaction))
      : await onAdjustXp!(isRemove ? -amount : amount, reason);
    setSaving(false);
    if (saved !== false) onClose();
  };

  return (
    <ModalShell ariaLabel={title} onClose={onClose} className={`${uiWidthSmall} overflow-y-auto`}>
      <ModalHeader title={modalTitle} onClose={onClose} />
      <div className={`${uiStackBody} ${uiPanelBodyPadding}`}>
        {!isSpend && (
          <p className={`${uiTextSizeBody} ${uiTextBody}`}>
            {isRemove
              ? "Correct excess awarded XP. This decreases Total XP without changing Spent XP."
              : "Award XP to the character. This increases Total XP without changing Spent XP."}
          </p>
        )}

        <div className={`block ${uiStackField}`}>
          <FormLabel htmlFor={`${action}-xp-amount`} required>
            Amount
          </FormLabel>
          <input
            id={`${action}-xp-amount`}
            type="text"
            inputMode="numeric"
            name={`${action}-xp-amount`}
            value={amountDraft}
            onChange={(event) => {
              if (/^\d*$/.test(event.target.value)) setAmountDraft(event.target.value);
            }}
            className={editableInputClass(true)}
            aria-label={`${title} amount`}
            required
            autoComplete="off"
          />
        </div>

        <div className={`block ${uiStackField}`}>
          <FormLabel htmlFor={`${action}-xp-reason`} required>
            Reason
          </FormLabel>
          <input
            id={`${action}-xp-reason`}
            type="text"
            name={`${action}-xp-reason`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={
              isSpend
                ? "e.g. Elite advance"
                : isRemove
                  ? "e.g. Accidental award"
                  : "e.g. Session award"
            }
            className={editableInputClass(true)}
            aria-label={`${title} reason`}
            required
            autoComplete="off"
          />
        </div>

        {(isSpend || isRemove) && amountDraft !== "" && amount > availableForAction && (
          <p className={uiTextErrorLineBody} role="alert">
            {isRemove
              ? `Only ${remaining} unspent XP can be removed.`
              : `Only ${availableForAction} XP is available for this cost.`}
          </p>
        )}

        <div className={uiStackList}>
          <RequiredFieldsNote />
          <div className={uiTwoColumnGrid}>
            <Button
              variant={isSpend ? "primary" : isRemove ? "warningOutline" : "successOutline"}
              onClick={submit}
              disabled={!validAmount}
              loading={saving}
              loadingLabel="Saving"
            >
              {isChangingRankUpCost
                ? "Confirm Change"
                : isSpend
                  ? "Confirm Spend"
                  : `Confirm ${title}`}
            </Button>
            <Button variant="neutral" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

function RankTitleChoice({
  careerName,
  options,
  value,
  onChange,
}: {
  careerName?: string;
  options: readonly string[];
  value: string;
  onChange: (title: string) => void | Promise<unknown>;
}) {
  const choices = [
    ...(careerName === undefined ? [] : [{ title: "", label: careerName }]),
    ...options.map((title) => ({ title, label: title })),
  ];
  return (
    <div className={uiStackField}>
      <div className={uiTextLabel}>Rank title</div>
      <div className={`${uiOptionGrid} grid-cols-1 sm:grid-cols-2`}>
        {choices.map(({ title, label }) => (
          <Button
            key={title || "career-name"}
            variant={value === title ? "careerPath" : "careerPathMuted"}
            onClick={() => onChange(title)}
            aria-pressed={value === title}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function RankUpModal({
  character,
  progression,
  onUpdate,
  onConfirm,
  onClose,
}: {
  character: Character;
  progression: CareerRankProgression;
  onUpdate: (next: ExperienceBlock) => Promise<boolean>;
  onConfirm: (partial: Record<string, unknown>) => Promise<boolean>;
  onClose: () => void;
}) {
  const initialRank = progression.nextRanks.length === 1 ? progression.nextRanks[0] : undefined;
  const getAvailableAlternateRanks = (
    rank: CareerRankProgression["nextRanks"][number] | undefined
  ) =>
    ALTERNATE_RANKS.filter(
      (alternateRank) =>
        !alternateRank.availableAtCharacterCreation &&
        alternateRank.requiredCareerIds.includes(progression.career.id) &&
        rank !== undefined &&
        rank.tier >= alternateRank.minimumRank &&
        (!alternateRank.requiredCareerPaths?.length ||
          alternateRank.requiredCareerPaths.some((path) => rank.paths?.includes(path))) &&
        !(character.experience.alternateRanks ?? []).some(
          (selection) => selection.alternateRankId === alternateRank.id
        )
    ).sort((left, right) => left.name.localeCompare(right.name));
  const [selectedRankId, setSelectedRankId] = useState(initialRank?.id ?? "");
  const [selectedAlternateRankId, setSelectedAlternateRankId] = useState("");
  const [selectedMeleeWeaponReferenceId, setSelectedMeleeWeaponReferenceId] = useState("");
  const [selectedTitle, setSelectedTitle] = useState("");
  const [rankTypePickerOpen, setRankTypePickerOpen] = useState(
    () => getAvailableAlternateRanks(initialRank).length >= 2
  );
  const [xpAction, setXpAction] = useState<XpAction | null>(null);
  const [rankUpExperience, setRankUpExperience] = useState(character.experience);
  const [saving, setSaving] = useState(false);
  const selectedRank = progression.nextRanks.find((rank) => rank.id === selectedRankId);
  const availableAlternateRanks = getAvailableAlternateRanks(selectedRank);
  const selectedAlternateRank = availableAlternateRanks.find(
    (alternateRank) => alternateRank.id === selectedAlternateRankId
  );
  const selectedMeleeWeaponChoice = selectedAlternateRank?.grantedMeleeWeaponChoice;
  const selectedRankTypeName = selectedAlternateRank?.name ?? selectedRank?.name;
  const titleChoice = (() => {
    if (!selectedRank) return undefined;
    if (selectedAlternateRank) {
      const options = getAlternateRankTitles(selectedAlternateRank.id, selectedRank.tier);
      return options.length > 1
        ? { alternateRankId: selectedAlternateRank.id, options, includesCareerName: false }
        : undefined;
    }
    for (const selection of character.experience.alternateRanks ?? []) {
      if (selection.takenAtTier >= selectedRank.tier) continue;
      const options = getAlternateRankTitles(selection.alternateRankId, selectedRank.tier);
      if (options.length > 0) {
        return { alternateRankId: selection.alternateRankId, options, includesCareerName: true };
      }
    }
    return undefined;
  })();
  const remaining = rankUpExperience.total - rankUpExperience.spent;
  const appliedRankUpCosts = (rankUpExperience.transactions ?? []).filter(
    (transaction) =>
      transaction.type === "spend" && transaction.rankId === progression.currentRank.id
  );
  const appliedRankUpCostAmount = appliedRankUpCosts.reduce(
    (total, transaction) => total + transaction.amount,
    0
  );
  const appliedRankUpCostReason = appliedRankUpCosts
    .map((transaction) => transaction.reason?.trim())
    .filter(Boolean)
    .join("; ");

  const selectAlternateRank = (alternateRankId: string) => {
    setSelectedAlternateRankId(alternateRankId);
    setSelectedMeleeWeaponReferenceId("");
    setSelectedTitle("");
  };

  const confirm = async () => {
    if (!selectedRank) return;
    const grantSelections =
      selectedMeleeWeaponChoice && selectedMeleeWeaponReferenceId
        ? { [selectedMeleeWeaponChoice.id]: selectedMeleeWeaponReferenceId }
        : undefined;
    const nextExperience = selectedAlternateRankId
      ? {
          ...rankUpExperience,
          alternateRanks: [
            ...(rankUpExperience.alternateRanks ?? []),
            {
              alternateRankId: selectedAlternateRankId,
              replacedRankId: selectedRank.id,
              takenAtTier: selectedRank.tier,
              ...(grantSelections ? { grantSelections } : {}),
            },
          ],
        }
      : rankUpExperience;
    const titledExperience =
      selectedTitle && titleChoice
        ? {
            ...nextExperience,
            alternateRanks: (nextExperience.alternateRanks ?? []).map((selection) =>
              selection.alternateRankId === titleChoice.alternateRankId
                ? {
                    ...selection,
                    titleChoices: {
                      ...selection.titleChoices,
                      [String(selectedRank.tier)]: selectedTitle,
                    },
                  }
                : selection
            ),
          }
        : nextExperience;
    const nextGear = selectedAlternateRankId
      ? applyAlternateRankGearGrants(character.gear ?? [], selectedAlternateRankId)
      : character.gear;
    const nextTalentsAndTraits = selectedAlternateRankId
      ? applyAlternateRankEliteAdvanceGrants(character.talentsAndTraits, selectedAlternateRankId)
      : character.talentsAndTraits;
    const nextMeleeWeapons =
      selectedAlternateRankId && selectedMeleeWeaponChoice && selectedMeleeWeaponReferenceId
        ? applyAlternateRankMeleeWeaponGrant(
            character.meleeWeapons,
            selectedAlternateRankId,
            selectedMeleeWeaponChoice.id,
            selectedMeleeWeaponReferenceId
          )
        : character.meleeWeapons;
    setSaving(true);
    const saved = await onConfirm({
      experience: titledExperience,
      header: applyCareerRankUp(character.header, titledExperience.spent, selectedRank.id),
      ...(nextGear !== character.gear ? { gear: nextGear } : {}),
      ...(nextTalentsAndTraits !== character.talentsAndTraits
        ? { talentsAndTraits: nextTalentsAndTraits }
        : {}),
      ...(nextMeleeWeapons !== character.meleeWeapons ? { meleeWeapons: nextMeleeWeapons } : {}),
    });
    setSaving(false);
    if (saved !== false) onClose();
  };

  const cancel = async () => {
    const clearedExperience = clearRankUpXpCost(character.experience, progression.currentRank.id);
    if (clearedExperience !== character.experience) {
      setSaving(true);
      const saved = await onUpdate(clearedExperience);
      setSaving(false);
      if (saved === false) return;
    }
    onClose();
  };

  return (
    <>
      <CustomFormShell
        title="Confirm Rank Up"
        canSubmit={
          Boolean(selectedRank) &&
          !(selectedMeleeWeaponChoice !== undefined && !selectedMeleeWeaponReferenceId)
        }
        submitLabel="Confirm Rank Up"
        saving={saving}
        onSubmit={confirm}
        onClose={cancel}
        suspended={xpAction !== null || rankTypePickerOpen || saving}
        showRequiredNote={false}
        maxWidth={uiWidthMedium}
      >
        <div>
          <div className={uiTextLabel}>Current Rank</div>
          <div className={`${uiUnderLabel} ${uiTextSizeHeading} ${colourTextPrimary}`}>
            {getRankDisplayName(character.experience.alternateRanks ?? [], progression.currentRank)}
          </div>
        </div>

        <div className={uiStackField}>
          <div className={uiTextLabel}>
            {progression.requiresBranchChoice ? "Choose the next Career path" : "Next Rank"}
          </div>
          <div
            className={`${uiOptionGrid} grid-cols-1 ${progression.nextRanks.length > 1 ? "sm:grid-cols-2" : ""}`}
          >
            {progression.nextRanks.length === 1 ? (
              <div className={ACTIVE_RANK_CHOICE_CLASS} data-testid="single-next-rank">
                {progression.nextRanks[0].name}
              </div>
            ) : (
              progression.nextRanks.map((rank) => (
                <Button
                  key={rank.id}
                  variant={selectedRankId === rank.id ? "careerBranch" : "careerBranchMuted"}
                  onClick={() => {
                    setSelectedRankId(rank.id);
                    selectAlternateRank("");
                    setRankTypePickerOpen(getAvailableAlternateRanks(rank).length >= 2);
                  }}
                  aria-pressed={selectedRankId === rank.id}
                >
                  {rank.name}
                </Button>
              ))
            )}
          </div>
        </div>

        {availableAlternateRanks.length === 1 && (
          <div className={uiStackField}>
            <div className={uiTextLabel}>Rank type</div>
            <div className={`${uiOptionGrid} grid-cols-1 sm:grid-cols-2`}>
              <Button
                variant={selectedAlternateRankId === "" ? "careerPath" : "careerPathMuted"}
                onClick={() => selectAlternateRank("")}
                aria-pressed={selectedAlternateRankId === ""}
              >
                {selectedRank?.name ?? "Normal Career Rank"}
              </Button>
              {availableAlternateRanks.map((alternateRank) => (
                <Button
                  key={alternateRank.id}
                  variant={
                    selectedAlternateRankId === alternateRank.id ? "careerPath" : "careerPathMuted"
                  }
                  onClick={() => selectAlternateRank(alternateRank.id)}
                  aria-pressed={selectedAlternateRankId === alternateRank.id}
                >
                  {alternateRank.name}
                </Button>
              ))}
            </div>
          </div>
        )}

        {availableAlternateRanks.length >= 2 && selectedRankTypeName && (
          <div className={uiStackField}>
            <div className={uiTextLabel}>Rank type</div>
            <Button
              fullWidth
              variant="careerPath"
              onClick={() => setRankTypePickerOpen(true)}
              aria-haspopup="dialog"
            >
              {selectedRankTypeName}
            </Button>
          </div>
        )}

        {titleChoice && (
          <RankTitleChoice
            careerName={titleChoice.includesCareerName ? selectedRank?.name : undefined}
            options={titleChoice.options}
            value={selectedTitle || (titleChoice.includesCareerName ? "" : titleChoice.options[0])}
            onChange={setSelectedTitle}
          />
        )}

        {selectedMeleeWeaponChoice && (
          <div className={uiStackField}>
            <div className={uiTextLabel}>Choose {selectedMeleeWeaponChoice.label}</div>
            <div className={`${uiOptionGrid} grid-cols-1 sm:grid-cols-3`}>
              {selectedMeleeWeaponChoice.referenceIds.map((referenceId) => {
                const weapon = MELEE_WEAPON_REFERENCE.find(
                  (reference) => reference.id === referenceId
                );
                if (!weapon) return null;
                return (
                  <Button
                    key={referenceId}
                    variant={
                      selectedMeleeWeaponReferenceId === referenceId
                        ? "careerPath"
                        : "careerPathMuted"
                    }
                    onClick={() => setSelectedMeleeWeaponReferenceId(referenceId)}
                    aria-pressed={selectedMeleeWeaponReferenceId === referenceId}
                  >
                    {weapon.name}
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {appliedRankUpCosts.length === 0 ? (
          <section className={uiStackSection}>
            <div>
              <SectionHeader as="h3">Final XP Adjustments</SectionHeader>
              <p className={`${uiUnderLabel} ${uiTextSizeBody} ${uiTextBody}`}>
                The DM may apply an XP cost to ranking up.
              </p>
            </div>
            <Button
              fullWidth
              variant="warningOutline"
              onClick={() => setXpAction("spend")}
              disabled={remaining <= 0}
            >
              Spend XP
            </Button>
          </section>
        ) : (
          <section className={uiStackList}>
            <div className={uiTextLabel}>Applied Rank Up XP Cost</div>
            <div className={`${uiSplitRowTop} ${uiTextSizeBody}`}>
              <div className={uiLabelValueGrid}>
                <span className={uiTextLabel}>Amount</span>
                <span className={`${colourTextPrimary}`}>{appliedRankUpCostAmount} XP</span>
                <span className={uiTextLabel}>Reason</span>
                <span className={uiTextBody}>
                  {appliedRankUpCostReason || "No reason provided"}
                </span>
              </div>
              <Button
                className="shrink-0"
                variant="warningOutline"
                size="sm"
                onClick={() => setXpAction("spend")}
              >
                Change XP Cost
              </Button>
            </div>
          </section>
        )}
      </CustomFormShell>

      {rankTypePickerOpen && selectedRank && (
        <OptionPickerScreen
          standalone
          title="Choose Rank Type"
          maxWidth={uiWidthMedium}
          options={[
            { value: "", label: selectedRank.name },
            ...availableAlternateRanks.map((rank) => ({ value: rank.id, label: rank.name })),
          ]}
          selected={selectedAlternateRankId}
          onSelect={(value) => {
            selectAlternateRank(value);
            setRankTypePickerOpen(false);
          }}
          onClose={() => setRankTypePickerOpen(false)}
        />
      )}

      {xpAction && (
        <XpTransactionModal
          action={xpAction}
          experience={rankUpExperience}
          rankId={progression.currentRank.id}
          onApply={(next) => {
            setRankUpExperience(next);
          }}
          onClose={() => setXpAction(null)}
        />
      )}
    </>
  );
}

function RankEntryList({
  entries,
  emptyText,
  showKind = true,
}: {
  entries: readonly RankCardEntry[];
  emptyText: string;
  showKind?: boolean;
}) {
  if (entries.length === 0) {
    return <EmptyListMessage flush>{emptyText}</EmptyListMessage>;
  }

  return (
    <ul className={uiStackList}>
      {entries.map((entry) => (
        <li
          key={entry.id}
          className={`${uiSplitRowTop} ${uiDividerSectionEnd} last:border-b-0 last:pb-0`}
        >
          <div className={`min-w-0 ${uiStackField}`}>
            <div className={`${uiTextSizeBody} ${colourTextPrimary}`}>{entry.name}</div>
            {showKind && (
              <Chip colour={ENTRY_KIND_COLOURS[entry.kind]}>{ENTRY_KIND_LABELS[entry.kind]}</Chip>
            )}
          </div>
          <span className={`shrink-0 ${uiTextSizeBody} ${uiTextBody}`}>{entry.cost} XP</span>
        </li>
      ))}
    </ul>
  );
}

function CareerPurchaseGroup({
  label,
  entries,
}: {
  label: string;
  entries: readonly RankCardEntry[];
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <AccordionCard
      tone="row"
      name={label}
      label={label}
      expanded={expanded}
      onToggle={() => setExpanded((value) => !value)}
    >
      <RankEntryList entries={entries} emptyText="" showKind={false} />
    </AccordionCard>
  );
}

function CareerPurchaseList({
  entries,
  emptyText,
}: {
  entries: readonly RankCardEntry[];
  emptyText: string;
}) {
  if (entries.length === 0) {
    return <EmptyListMessage flush>{emptyText}</EmptyListMessage>;
  }

  return (
    <div className={uiStackList}>
      {CAREER_PURCHASE_GROUPS.map(({ kind, label }) => {
        const groupedEntries = entries.filter((entry) => entry.kind === kind);
        return groupedEntries.length > 0 ? (
          <CareerPurchaseGroup key={kind} label={label} entries={groupedEntries} />
        ) : null;
      })}
    </div>
  );
}

function RankLedgerSection({
  title,
  total,
  entries,
  emptyText,
  className = "",
  groupCareerPurchases = false,
}: {
  title: string;
  total: number;
  entries: readonly RankCardEntry[];
  emptyText: string;
  className?: string;
  groupCareerPurchases?: boolean;
}) {
  return (
    <section className={`${uiStackSection} ${className}`.trim()}>
      <div className={uiSplitRow}>
        <SectionHeader as="h3">{title}</SectionHeader>
        <span className={`shrink-0 ${uiTextSizeBody} ${uiTextBody}`}>{total} XP</span>
      </div>
      {groupCareerPurchases ? (
        <CareerPurchaseList entries={entries} emptyText={emptyText} />
      ) : (
        <RankEntryList entries={entries} emptyText={emptyText} />
      )}
    </section>
  );
}

function RankDetailsSwitcher({ card }: { card: RankCard }) {
  const [activeSection, setActiveSection] = useState<RankDetailKey>("career");
  const tabGroupId = `rank-${card.rankId}-purchase-categories`;
  const {
    containerRef,
    transitionClass,
    switchTo: showSection,
  } = useSwipeableTabs(RANK_DETAIL_KEYS, activeSection, setActiveSection, {
    keepWithinArea: true,
  });

  const renderSection = (section: RankDetailKey, className = "") =>
    section === "career" ? (
      <RankLedgerSection
        className={`h-full ${uiSwipeablePanelMinHeight} ${className}`.trim()}
        title="Career Purchases from This Rank"
        total={card.careerPurchasesTotal}
        entries={card.careerPurchases}
        emptyText="No Career purchases recorded from this Rank."
        groupCareerPurchases
      />
    ) : (
      <RankLedgerSection
        className={`h-full ${uiSwipeablePanelMinHeight} ${className}`.trim()}
        title="Additional XP Spent"
        total={card.rankUpXpSpentTotal}
        entries={card.rankUpXpSpent}
        emptyText="No additional XP spent during this rank."
      />
    );

  return (
    <>
      <div ref={containerRef} className={`${uiStackBody} lg:hidden`}>
        <SegmentedTabs
          id={tabGroupId}
          ariaLabel={`${card.name} Rank purchase categories`}
          options={RANK_DETAIL_OPTIONS}
          value={activeSection}
          onChange={showSection}
        />
        <section
          key={activeSection}
          id={segmentedTabPanelId(tabGroupId, activeSection)}
          aria-labelledby={segmentedTabId(tabGroupId, activeSection)}
          className={[uiSwipeableTabPanel, transitionClass].join(" ")}
          role="tabpanel"
        >
          {renderSection(activeSection)}
        </section>
      </div>

      <div className={`${uiDesktopColumns} lg:grid-cols-2`}>
        {renderSection("career")}
        <div className={uiDesktopColumnDivider}>{renderSection("additional")}</div>
      </div>
    </>
  );
}

export function ExperienceTab({
  campaignId,
  character,
  isDM,
  editable,
  onUpdate,
  onAdjustXp,
  onUpdateCharacter,
}: ExperienceTabProps) {
  recordComponentRender("ExperienceTab");
  const { experience } = character;
  const { entries: xpHistory, error: xpHistoryError } = useXpHistory(campaignId, character.id);
  const remaining = experience.total - experience.spent;
  const rankCards = buildRankCards(character);
  const progression = getCareerRankProgression(
    character.header.career,
    character.header.rank,
    experience.spent,
    character.header.careerPath
  );
  const [xpAction, setXpAction] = useState<XpAction | null>(null);
  const [rankUpOpen, setRankUpOpen] = useState(false);
  const currentRankCard = rankCards.find((card) => card.isCurrent);
  const [expandedRankIds, setExpandedRankIds] = useState<ReadonlySet<string>>(() => new Set());
  const canAddXp = editable;
  const canRemoveXp = editable;
  const canManageRank = isDM && editable;
  const canUseXpAction = xpAction === "spend" ? canManageRank : editable;
  const orderedRankCards = [...rankCards].sort(
    (left, right) => Number(right.isCurrent) - Number(left.isCurrent) || right.tier - left.tier
  );

  const changeRankTitle = (card: RankCard, title: string) => {
    const choice = card.titleChoice;
    if (!choice) return;
    return onUpdate({
      ...experience,
      alternateRanks: (experience.alternateRanks ?? []).map((selection) => {
        if (selection.alternateRankId !== choice.alternateRankId) return selection;
        const titleChoices = { ...selection.titleChoices };
        if (title) titleChoices[String(card.tier)] = title;
        else delete titleChoices[String(card.tier)];
        return { ...selection, titleChoices };
      }),
    });
  };

  const toggleRankCard = (rankId: string) => {
    setExpandedRankIds((current) => {
      const next = new Set(current);
      if (next.has(rankId)) next.delete(rankId);
      else next.add(rankId);
      return next;
    });
  };

  return (
    <div className={uiStackPage}>
      {!editable && <Chip colour="slate">Read-only</Chip>}

      <section className={`${uiSummaryGrid} grid-cols-3`}>
        <div
          className={`flex min-w-0 flex-col items-center justify-center text-center ${uiSummaryCellPadding}`}
        >
          <div className={`${uiSpaceBelowTight} w-full text-center ${XP_SUMMARY_LABEL_CLASS}`}>
            Total XP
          </div>
          <div
            className={`w-full text-center ${uiTextSizeNumberBig} ${uiWeightStrong} ${colourTextPrimary}`}
          >
            {experience.total}
          </div>
        </div>

        <div
          className={`flex min-w-0 flex-col items-center justify-center text-center ${uiSummaryCellPadding} ${uiDividerLeft}`}
        >
          <div className={`${uiSpaceBelowTight} w-full text-center ${XP_SUMMARY_LABEL_CLASS}`}>
            Spent XP
          </div>
          <div
            className={`w-full text-center ${uiTextSizeNumberBig} ${uiWeightStrong} ${colourTextPrimary}`}
          >
            {experience.spent}
          </div>
        </div>

        <div
          className={`flex min-w-0 flex-col items-center justify-center text-center ${uiSummaryCellPadding} ${uiDividerLeft}`}
        >
          <div className={`${uiSpaceBelowTight} w-full text-center ${XP_SUMMARY_LABEL_CLASS}`}>
            Remaining XP
          </div>
          <div
            className={`w-full text-center ${uiTextSizeNumberBig} ${uiWeightStrong} ${
              remaining < 0 ? colourErrorText : colourTextPrimary
            }`}
          >
            {remaining}
          </div>
        </div>
      </section>

      <section className={uiStackSection}>
        <SectionHeader>XP History</SectionHeader>
        <DividedList>
          {xpHistoryError ? (
            <p className={uiTextErrorLineBody}>XP history could not be loaded.</p>
          ) : xpHistory.length === 0 ? (
            <p className={uiTextPlaceholder}>No XP adjustments have been recorded yet.</p>
          ) : (
            xpHistory.map((entry) => {
              const date = xpHistoryDate(entry.createdAt);
              const actor = entry.actorName ?? (entry.actorRole === "dm" ? "DM" : "Player");
              return (
                <DividedListRow as="article" key={entry.id} className={uiSplitRowTop}>
                  <div className={`min-w-0 ${uiStackField}`}>
                    <div
                      className={`${uiTextSizeHeading} ${uiWeightStrong} ${
                        entry.amountXp < 0 ? colourAmberPlain : colourSuccessPlain
                      }`}
                    >
                      {entry.amountXp > 0 ? "+" : ""}
                      {entry.amountXp} XP
                    </div>
                    <div className={`${uiTextSizeBody} ${colourTextPrimary}`}>{entry.reason}</div>
                    <div className={uiTextMeta}>
                      {actor}
                      {date ? ` · ${formatDateTime(date, "en-IE")}` : ""}
                    </div>
                  </div>
                  <div className={`${uiTextMeta} shrink-0 text-right`}>
                    Balance <span className={`${colourTextPrimary}`}>{entry.balanceXp} XP</span>
                  </div>
                </DividedListRow>
              );
            })
          )}
        </DividedList>
      </section>

      {progression && (
        <section className={uiStackSection}>
          <SectionHeader>Rank Progression</SectionHeader>
          <div className={uiStackBody}>
            <div className={uiSplitRow}>
              <div>
                <div className={uiTextLabel}>Current Rank</div>
                <div className={`${uiUnderLabel} ${uiTextSizeHeading} ${colourTextPrimary}`}>
                  {currentRankCard?.name ?? progression.currentRank.name}
                </div>
              </div>
              <div className="text-right">
                <div className={uiTextLabel}>
                  {progression.nextBand ? "Next Rank unlocks at" : "Career Progression"}
                </div>
                <div className={`${uiUnderLabel} ${uiTextSizeHeading} ${colourTextPrimary}`}>
                  {progression.nextBand
                    ? `${progression.nextBand.min} Spent XP`
                    : "Final Rank reached"}
                </div>
              </div>
            </div>

            {progression.nextBand && (
              <p
                className={`${uiTextSizeBody} ${
                  progression.canRankUp ? colourAmberPlain : uiTextBody
                }`}
              >
                {progression.canRankUp
                  ? "The required Spent XP has been reached. The DM can now confirm one Rank Up."
                  : `${progression.nextBand.min - experience.spent} more Spent XP is required.`}
              </p>
            )}

            {canAddXp && (
              <div className={`${uiDividerSection} ${uiStackList}`}>
                <div className={uiTwoColumnGrid}>
                  <Button variant="successOutline" onClick={() => setXpAction("add")}>
                    Add XP
                  </Button>
                  {canRemoveXp && (
                    <Button
                      variant="warningOutline"
                      onClick={() => setXpAction("remove")}
                      disabled={remaining <= 0}
                    >
                      Remove XP
                    </Button>
                  )}
                </div>
                {canManageRank && progression.nextBand && (
                  <div className={uiDividerSection}>
                    <Button
                      fullWidth
                      pulse={progression.canRankUp ? "red" : undefined}
                      onClick={() => setRankUpOpen(true)}
                      disabled={!progression.canRankUp}
                    >
                      Rank Up
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      <section className={uiStackSection}>
        <SectionHeader>Career Rank Ledger</SectionHeader>

        {rankCards.length === 0 ? (
          <div>
            <EmptyListMessage flush>
              Select a Career and Rank to begin the Rank ledger.
            </EmptyListMessage>
          </div>
        ) : (
          <div className={uiStackList}>
            {orderedRankCards.map((card) => {
              const expanded = expandedRankIds.has(card.rankId);
              const detailsId = `rank-card-${card.rankId}-details`;
              return (
                <article key={card.rankId} aria-label={`${card.name} Rank Card`}>
                  <AccordionCard
                    tone={card.isCurrent ? "red" : "default"}
                    name={<h3 className={uiCardTitle}>{card.name}</h3>}
                    label={`${card.name} Rank Card`}
                    expanded={expanded}
                    onToggle={() => toggleRankCard(card.rankId)}
                    bodyId={detailsId}
                    metadata={
                      <div className={uiChipRow}>
                        <Chip colour="fuchsia">Rank {card.tier}</Chip>
                        <Chip colour="amber">{card.xpLevel} XP</Chip>
                        {card.isCurrent && <Chip colour="emerald">Current</Chip>}
                      </div>
                    }
                    actions={
                      <div className="sm:text-right">
                        <div className={`${uiTextMeta} ${uiCapsLabel}`}>Card Spent</div>
                        <div className={`${uiTextSizeNumber} ${colourTextPrimary}`}>
                          {card.spentTotal} XP
                        </div>
                      </div>
                    }
                  >
                    {editable && card.titleChoice && (
                      <RankTitleChoice
                        careerName={
                          card.titleChoice.includesCareerName ? card.careerRankName : undefined
                        }
                        options={card.titleChoice.options}
                        value={
                          card.titleChoice.options.includes(card.name)
                            ? card.name
                            : card.titleChoice.includesCareerName
                              ? ""
                              : card.titleChoice.options[0]
                        }
                        onChange={(title) => changeRankTitle(card, title)}
                      />
                    )}
                    <RankDetailsSwitcher card={card} />
                  </AccordionCard>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {canUseXpAction && xpAction && progression && (
        <XpTransactionModal
          action={xpAction}
          experience={experience}
          rankId={progression.currentRank.id}
          onApply={onUpdate}
          onAdjustXp={onAdjustXp}
          onClose={() => setXpAction(null)}
        />
      )}

      {canManageRank && rankUpOpen && progression && (
        <RankUpModal
          character={character}
          progression={progression}
          onUpdate={onUpdate}
          onConfirm={onUpdateCharacter}
          onClose={() => setRankUpOpen(false)}
        />
      )}
    </div>
  );
}
