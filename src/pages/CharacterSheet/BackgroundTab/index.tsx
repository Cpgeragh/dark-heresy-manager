// src/pages/CharacterSheet/BackgroundTab/index.tsx

import { useCallback, useState } from "react";
import type { PatchOptions } from "../../../hooks/useOptimisticOverlay";
import type {
  Character,
  CharacterHeader,
  CyberneticItem,
  ExperienceBlock,
  GearItem,
  InsanityBlock,
  TalentsAndTraitsBlock,
} from "../../../types/Character";
import { FormField } from "../../../components/FormField";
import { InfoModal } from "../../../components/InfoModal";
import {
  uiChipRow,
  uiTwoColumnFieldGrid,
  uiDesktopColumns,
  editableInputClass,
  uiInfoModalWrapper,
  uiTextDescription,
  uiTextPlaceholder,
  uiStackBody,
  uiStackField,
  uiStackPageShell,
  uiSplitRow,
  uiBelowTabsGap,
  uiDesktopColumnDivider,
  uiUnderLabel,
  uiAfterHeadingGap,
} from "../../../ui/styles/editableStyles";
import { RuledHeading } from "../../../ui/RuledHeading";
import { uiFieldButtonFeedback } from "../../../ui/styles/buttonStyles";
import {
  findDivinationByResult,
  type DivinationData,
} from "../../../data/reference/divinationData";
import { EYE_OPTIONS, HAIR_OPTIONS, SKIN_OPTIONS } from "../../../data/reference/appearanceData";
import { Chip } from "../../../ui/chips/Chip";
import { RemovableChip } from "../../../ui/chips/RemovableChip";
import { colourTextPrimary } from "../../../ui/styles/colourTokens";
import { Divider } from "../../../ui/Divider";
import { RollChip } from "../../../ui/chips/RollChip";
import { sourceChipColour } from "../../../ui/styles/sourceStyles";
import { useSwipeableTabs } from "../../../hooks/useSwipeableTabs";
import { SegmentedTabs, type SegmentedTabOption } from "../../../ui/SegmentedTabs";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiSwipeableTabPanel,
} from "../../../ui/styles/segmentedTabStyles";
import { DivinationInfoContent, DivinationPicker } from "../DivinationPicker";
import { AppearanceTraitPicker } from "../AppearanceTraitPicker";
import { GenderPicker } from "../GenderPicker";
import { QuirkPicker } from "../QuirkPicker";
import { AddButton } from "../../../ui/buttons/AddButton";
import { BackgroundSetupFields } from "./BackgroundSetupFields";
import { FormLabel } from "../../../ui/forms/FormLabel";
import { UnitInput } from "../../../ui/forms/UnitInput";
import { PickerField } from "../../../ui/pickers/PickerField";
import { EmptyListMessage } from "../../../ui/EmptyListMessage";
import { uiWeightStrong } from "../../../ui/styles/typographyStyles";
import { uiTouchHeight } from "../../../ui/styles/sizeStyles";
import { uiFieldLabelGap } from "../../../ui/styles/marginStyles";
import { uiGapPair } from "../../../ui/styles/gapStyles";
import { uiFieldGroupBeforeDivider } from "../../../ui/styles/paddingStyles";

interface BackgroundTabProps {
  header: CharacterHeader;
  talents: TalentsAndTraitsBlock;
  editable: boolean;
  backgroundComplete: boolean;
  playerName: string | null;
  hasLivePlayerName: boolean;
  playerNameProfileUnresolved: boolean;
  onUpdateHeader: (next: CharacterHeader, options?: PatchOptions) => void | Promise<boolean>;
  onUpdateTalents: (next: TalentsAndTraitsBlock) => void;
  cybernetics?: CyberneticItem[];
  gear?: GearItem[];
  experience?: ExperienceBlock;
  insanity?: InsanityBlock;
  onUpdateCharacter: (partial: Partial<Character>) => Promise<boolean>;
}

type BackgroundSectionGroup = "appearance" | "background";
const BACKGROUND_SECTION_GROUPS = [
  "appearance",
  "background",
] as const satisfies readonly BackgroundSectionGroup[];
const BACKGROUND_TABS = [
  {
    value: "appearance",
    label: "Appearance",
    tone: "sky",
  },
  {
    value: "background",
    label: "Background",
    tone: "rose",
  },
] as const satisfies readonly SegmentedTabOption<BackgroundSectionGroup>[];
const BACKGROUND_TABS_ID = "background-section-groups";

export function BackgroundTab({
  header,
  talents,
  editable,
  backgroundComplete,
  playerName,
  hasLivePlayerName,
  playerNameProfileUnresolved,
  onUpdateHeader,
  onUpdateTalents,
  cybernetics = [],
  gear = [],
  experience,
  insanity,
  onUpdateCharacter,
}: BackgroundTabProps) {
  const [showDivinationPicker, setShowDivinationPicker] = useState(false);
  const [showGenderPicker, setShowGenderPicker] = useState(false);
  const [showSkinPicker, setShowSkinPicker] = useState(false);
  const [showHairPicker, setShowHairPicker] = useState(false);
  const [showEyesPicker, setShowEyesPicker] = useState(false);
  const [showQuirkPicker, setShowQuirkPicker] = useState(false);
  const [heightInput, setHeightInput] = useState(() => ({
    source: header.height,
    draft: header.height !== undefined ? String(header.height) : "",
  }));
  const [weightInput, setWeightInput] = useState(() => ({
    source: header.weight,
    draft: header.weight !== undefined ? String(header.weight) : "",
  }));
  const [activeSectionGroup, setActiveSectionGroup] =
    useState<BackgroundSectionGroup>("appearance");

  const { containerRef, transitionClass, switchTo } = useSwipeableTabs(
    BACKGROUND_SECTION_GROUPS,
    activeSectionGroup,
    setActiveSectionGroup
  );

  const selectedDivination = findDivinationByResult(header.divination);
  const heightDraft =
    heightInput.source === header.height
      ? heightInput.draft
      : header.height !== undefined
        ? String(header.height)
        : "";
  const weightDraft =
    weightInput.source === header.weight
      ? weightInput.draft
      : header.weight !== undefined
        ? String(header.weight)
        : "";

  // ── Header field helpers ───────────────────────────────────────────────────
  const updateHeaderField = useCallback(
    <K extends keyof CharacterHeader>(
      key: K,
      value: CharacterHeader[K],
      options?: PatchOptions
    ) => {
      const next = { ...header, [key]: value };
      return options ? onUpdateHeader(next, options) : onUpdateHeader(next);
    },
    [header, onUpdateHeader]
  );

  const handleCharacterName = useCallback(
    (v: string) => updateHeaderField("characterName", v),
    [updateHeaderField]
  );
  const handlePlayerName = useCallback(
    (v: string) => updateHeaderField("playerName", v, { optimistic: true }),
    [updateHeaderField]
  );
  const handleDescription = useCallback(
    (v: string) => updateHeaderField("description", v),
    [updateHeaderField]
  );

  const handleDivinationSelect = useCallback(
    (divination: DivinationData) => {
      updateHeaderField("divination", divination.result, { optimistic: true });
      setShowDivinationPicker(false);
    },
    [updateHeaderField]
  );

  const handleBackgroundNotes = useCallback(
    (v: string) => {
      if (!editable) return;
      onUpdateTalents({ ...talents, homeworldNotes: v });
    },
    [editable, talents, onUpdateTalents]
  );

  const [editingAge, setEditingAge] = useState(false);
  const [ageDraft, setAgeDraft] = useState("");

  const handleWeight = useCallback(
    (raw: string) => {
      if (raw === "" || /^[1-9]\d*$/.test(raw)) {
        setWeightInput({ source: header.weight, draft: raw });
      }
    },
    [header.weight]
  );

  const handleHeight = useCallback(
    (raw: string) => {
      if (raw !== "" && !/^\d*(?:\.\d{0,2})?$/.test(raw)) return;
      setHeightInput({ source: header.height, draft: raw });
    },
    [header.height]
  );

  const commitHeight = useCallback(() => {
    const parsed = Number(heightDraft);
    const next = heightDraft === "" ? undefined : parsed;
    if (next === header.height) return;
    if (next === undefined || (Number.isFinite(next) && next > 0)) {
      updateHeaderField("height", next);
    }
  }, [header.height, heightDraft, updateHeaderField]);

  const commitWeight = useCallback(() => {
    const next = weightDraft === "" ? undefined : Number(weightDraft);
    if (next === header.weight) return;
    if (next === undefined || (/^[1-9]\d*$/.test(weightDraft) && Number.isFinite(next))) {
      updateHeaderField("weight", next);
    }
  }, [header.weight, updateHeaderField, weightDraft]);

  const handleRemoveQuirk = useCallback(
    (quirk: string) =>
      updateHeaderField(
        "quirks",
        (header.quirks ?? []).filter((candidate) => candidate !== quirk)
      ),
    [header.quirks, updateHeaderField]
  );

  const sanctioningAgeIncrease = talents.careerTraitAcquisition?.sanctioning?.ageIncrease;
  const displayedAge =
    header.age !== undefined ? header.age + (sanctioningAgeIncrease ?? 0) : undefined;
  const sortedQuirks = [...(header.quirks ?? [])].sort((a, b) => a.localeCompare(b));

  const appearanceSection = (
    <div>
      <RuledHeading>Appearance</RuledHeading>
      <section className={`${uiStackBody} ${uiAfterHeadingGap}`}>
        <div className={`${uiTwoColumnFieldGrid} sm:grid-cols-3`}>
          <div className="flex flex-col">
            <div className={`flex items-center ${uiGapPair} ${uiFieldLabelGap}`}>
              <FormLabel htmlFor="background-age">Age</FormLabel>
              {sanctioningAgeIncrease && (
                <span className={uiInfoModalWrapper}>
                  <InfoModal
                    title="Age"
                    content={
                      <div>
                        <div className={`${uiWeightStrong} ${colourTextPrimary}`}>Modifiers</div>
                        <ul className={`${uiUnderLabel} ${uiStackField}`}>
                          <li>Sanctioned Psyker: +{sanctioningAgeIncrease}</li>
                        </ul>
                      </div>
                    }
                  />
                </span>
              )}
            </div>
            {editingAge ? (
              <input
                type="text"
                id="background-age"
                inputMode="numeric"
                aria-label="Age"
                value={ageDraft}
                onChange={(e) => {
                  if (e.target.value === "" || /^[1-9]\d*$/.test(e.target.value))
                    setAgeDraft(e.target.value);
                }}
                onBlur={() => {
                  if (ageDraft === "" || /^[1-9]\d*$/.test(ageDraft)) {
                    updateHeaderField("age", ageDraft === "" ? undefined : Number(ageDraft));
                  }
                  setEditingAge(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") setEditingAge(false);
                }}
                placeholder="e.g. 25"
                className={`${editableInputClass(editable)} ${uiTouchHeight}`}
                autoComplete="off"
              />
            ) : (
              <button
                type="button"
                id="background-age"
                disabled={!editable}
                aria-label="Age"
                onClick={() => {
                  setAgeDraft(header.age !== undefined ? String(header.age) : "");
                  setEditingAge(true);
                }}
                className={`${editableInputClass(editable)} ${uiTouchHeight} ${uiFieldButtonFeedback(editable)} text-left`}
              >
                {displayedAge !== undefined ? (
                  displayedAge
                ) : (
                  <span className={uiTextPlaceholder}>e.g. 25</span>
                )}
              </button>
            )}
          </div>
          <div className="flex flex-col">
            <FormLabel htmlFor="background-height" className={uiFieldLabelGap}>
              Height
            </FormLabel>
            <UnitInput
              id="background-height"
              type="text"
              inputMode="decimal"
              unit="m"
              disabled={!editable}
              aria-label="Height"
              value={heightDraft}
              onChange={(e) => handleHeight(e.target.value)}
              onBlur={commitHeight}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              placeholder="e.g. 1.90"
            />
          </div>
          <div className="flex flex-col">
            <FormLabel htmlFor="background-weight" className={uiFieldLabelGap}>
              Weight
            </FormLabel>
            <UnitInput
              id="background-weight"
              type="text"
              inputMode="numeric"
              unit="kg"
              disabled={!editable}
              aria-label="Weight"
              value={weightDraft}
              onChange={(e) => handleWeight(e.target.value)}
              onBlur={commitWeight}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              placeholder="e.g. 65"
            />
          </div>
        </div>

        <Divider />

        <div className={`${uiTwoColumnFieldGrid} sm:grid-cols-4 ${uiFieldGroupBeforeDivider}`}>
          {[
            { label: "Gender", value: header.gender, open: () => setShowGenderPicker(true) },
            { label: "Skin", value: header.skin, open: () => setShowSkinPicker(true) },
            { label: "Hair", value: header.hair, open: () => setShowHairPicker(true) },
            { label: "Eyes", value: header.eyes, open: () => setShowEyesPicker(true) },
          ].map(({ label, value, open }) => (
            <PickerField
              key={label}
              label={label}
              ariaLabel={editable ? `${value ? "Change" : "Select"} ${label}` : undefined}
              value={value}
              placeholder={`Select ${label.toLowerCase()}`}
              disabled={!editable}
              onClick={open}
            />
          ))}
        </div>

        <Divider />

        <div>
          <div className={`${uiSplitRow} ${uiFieldLabelGap}`}>
            <FormLabel as="span">Quirks</FormLabel>
            {editable && (
              <AddButton
                label="Add Quirk"
                primary
                size="sm"
                onClick={() => setShowQuirkPicker(true)}
              />
            )}
          </div>
          {sortedQuirks.length === 0 ? (
            <EmptyListMessage flush>No quirks yet.</EmptyListMessage>
          ) : (
            <div className={uiChipRow}>
              {sortedQuirks.map((quirk) =>
                editable ? (
                  <RemovableChip
                    key={quirk}
                    name={quirk}
                    size="control"
                    confirmation={{ kind: "Quirk" }}
                    onRemove={() => handleRemoveQuirk(quirk)}
                  />
                ) : (
                  <Chip key={quirk} colour="slate" size="control">
                    {quirk}
                  </Chip>
                )
              )}
            </div>
          )}
        </div>

        <Divider />

        <FormField
          label="Detailed Appearance"
          value={header.description ?? ""}
          onChange={handleDescription}
          editable={editable}
          type="textarea"
          rows={4}
          debounceMs={600}
          placeholder="Use this space to describe your character’s appearance in more detail."
        />
      </section>
    </div>
  );

  const backgroundSection = (
    <div>
      <RuledHeading>Background</RuledHeading>
      <section className={`${uiStackBody} ${uiAfterHeadingGap}`}>
        <BackgroundSetupFields
          header={header}
          talents={talents}
          editable={editable}
          backgroundComplete={backgroundComplete}
          cybernetics={cybernetics}
          gear={gear}
          experience={experience}
          insanity={insanity}
          onUpdateCharacter={onUpdateCharacter}
        />

        <Divider />

        <PickerField
          label="Divination"
          ariaLabel={header.divination ? "Change Divination" : "Select Divination"}
          value={selectedDivination?.result ?? header.divination}
          metadata={
            selectedDivination && (
              <>
                <RollChip>{selectedDivination.roll}</RollChip>
                <Chip colour={sourceChipColour(selectedDivination.source)}>
                  {selectedDivination.source}
                </Chip>
              </>
            )
          }
          placeholder="Select divination"
          onClick={editable ? () => setShowDivinationPicker(true) : undefined}
          labelAction={
            <span className={uiInfoModalWrapper}>
              <InfoModal
                title="Divination"
                content={
                  <p className={uiTextDescription}>
                    Many folk look to the Imperial Tarot as an instrument of the Emperor’s divine
                    guidance. On entrance to the service of the Inquisition, many Acolytes take part
                    in strange and terrible divination rites, in order to learn more of their part in
                    the Throne’s great plan. In smoke-filled rooms, blind robe-clad seers peer into
                    their horologic decks, proclaiming sage advice for those who would serve at the
                    left hand of the Emperor. Sometimes these divinations point to the death and
                    undoing of a soul, other times they are stout words to live by. In some cases,
                    they have a bitter irony only discovered in hindsight.
                  </p>
                }
              />
            </span>
          }
          valueAction={
            selectedDivination && (
              <InfoModal
                title={selectedDivination.result}
                content={<DivinationInfoContent divination={selectedDivination} />}
              />
            )
          }
        />

        <Divider />

        <FormField
          label="Personal History"
          value={talents.homeworldNotes ?? ""}
          onChange={handleBackgroundNotes}
          editable={editable}
          type="textarea"
          rows={3}
          debounceMs={600}
          placeholder="What shaped your character, and how did they come to serve the Inquisition?"
        />
      </section>
    </div>
  );

  return (
    <div className={`${uiStackPageShell} ${colourTextPrimary}`}>
      {/* IDENTITY */}
      <div>
        <RuledHeading>Identity</RuledHeading>
        <section className={`${uiStackBody} ${uiAfterHeadingGap}`}>
          <FormField
            label="Character Name"
            value={header.characterName ?? ""}
            onChange={handleCharacterName}
            editable={editable}
            debounceMs={600}
            placeholder="e.g. Brother Corvus"
          />
          <FormField
            label="Player Name"
            value={playerName ?? ""}
            onChange={handlePlayerName}
            editable={editable && !hasLivePlayerName && !playerNameProfileUnresolved}
            debounceMs={600}
            placeholder="Set from the player's account"
          />
        </section>
      </div>

      {/* Mobile: tab switcher between Appearance and Background */}
      <div ref={containerRef} className="lg:hidden">
        <SegmentedTabs
          id={BACKGROUND_TABS_ID}
          ariaLabel="Background section groups"
          options={BACKGROUND_TABS}
          value={activeSectionGroup}
          onChange={switchTo}
        />

        <section
          key={activeSectionGroup}
          id={segmentedTabPanelId(BACKGROUND_TABS_ID, activeSectionGroup)}
          aria-labelledby={segmentedTabId(BACKGROUND_TABS_ID, activeSectionGroup)}
          className={[uiBelowTabsGap, uiSwipeableTabPanel, transitionClass].join(" ")}
          role="tabpanel"
        >
          {activeSectionGroup === "appearance" ? appearanceSection : backgroundSection}
        </section>
      </div>

      {/* Desktop: side by side */}
      <div className={`${uiDesktopColumns} lg:grid-cols-2`}>
        {appearanceSection}
        <div className={uiDesktopColumnDivider}>{backgroundSection}</div>
      </div>

      {showDivinationPicker && (
        <DivinationPicker
          selected={header.divination}
          onSelect={handleDivinationSelect}
          onClose={() => setShowDivinationPicker(false)}
        />
      )}

      {showGenderPicker && (
        <GenderPicker
          selected={header.gender}
          onSelect={(value) => {
            updateHeaderField("gender", value, { optimistic: true });
            setShowGenderPicker(false);
          }}
          onClose={() => setShowGenderPicker(false)}
        />
      )}

      {showSkinPicker && (
        <AppearanceTraitPicker
          title="Skin"
          options={SKIN_OPTIONS}
          selected={header.skin}
          onSelect={(value) => {
            updateHeaderField("skin", value, { optimistic: true });
            setShowSkinPicker(false);
          }}
          onClose={() => setShowSkinPicker(false)}
        />
      )}

      {showHairPicker && (
        <AppearanceTraitPicker
          title="Hair"
          options={HAIR_OPTIONS}
          selected={header.hair}
          onSelect={(value) => {
            updateHeaderField("hair", value, { optimistic: true });
            setShowHairPicker(false);
          }}
          onClose={() => setShowHairPicker(false)}
        />
      )}

      {showEyesPicker && (
        <AppearanceTraitPicker
          title="Eyes"
          options={EYE_OPTIONS}
          selected={header.eyes}
          onSelect={(value) => {
            updateHeaderField("eyes", value, { optimistic: true });
            setShowEyesPicker(false);
          }}
          onClose={() => setShowEyesPicker(false)}
        />
      )}

      {showQuirkPicker && (
        <QuirkPicker
          existing={header.quirks ?? []}
          onSelect={(quirk) => {
            updateHeaderField("quirks", [...(header.quirks ?? []), quirk], { optimistic: true });
          }}
          onClose={() => setShowQuirkPicker(false)}
        />
      )}
    </div>
  );
}
