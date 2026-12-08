// src/mechanics/insanity/InsanityPanel.tsx

import { NoFloating } from "../../ui/FloatingSpot";
import { useCallback, useMemo, useState } from "react";
import { InfoModal } from "../../components/InfoModal";
import { Stepper } from "../../components/Stepper";
import { COUNTER_PATCH_OPTIONS, type PatchOptions } from "../../hooks/useOptimisticOverlay";
import { useSwipeableTabs } from "../../hooks/useSwipeableTabs";
import type {
  InsanityBlock,
  InsanityDisorderEntry,
  InsanityDisorderSeverity,
  InsanityTraumaEntry,
  TalentsAndTraitsBlock,
} from "../../types/Character";
import { getTalentInsanityModifierSources } from "../talents/talentEffects";
import { getTraitInsanityModifierSources } from "../traits/traitEffects";
import { Chip } from "../../ui/chips/Chip";
import { colourTerminalText } from "../../ui/styles/colourTokens";
import {
  uiChipRow,
  uiDividerLeft,
  uiDividerSection,
  uiSummaryGrid,
  uiDesktopColumns,
  uiInfoModalWrapper,
  uiTextBody,
  uiTextLabel,
  uiTextDescription,
  uiThresholdValue,
  uiStackSection,
  uiStackField,
  uiStackPage,
  uiStackBody,
  uiStackList,
  uiDesktopColumnDivider,
  uiUnderLabel,
} from "../../ui/styles/editableStyles";
import { SegmentedTabs, type SegmentedTabOption } from "../../ui/SegmentedTabs";
import { SegmentedTimeline } from "../../ui/SegmentedTimeline";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiSwipeableTabPanel,
} from "../../ui/styles/segmentedTabStyles";
import { InsanityDisorderPicker } from "./InsanityDisorderPicker";
import { DisordersHeader, DisordersList, TraumaHeader, TraumaList } from "./InsanityEntryLists";
import { InsanityTraumaPicker } from "./InsanityTraumaPicker";
import {
  getInsanityTrackEntry,
  getNextInsanityDegreeEntry,
  getNextInsanityTrackEntry,
  INSANITY_RULE_TEXT,
} from "./insanityReference";
import {
  INSANITY_TIMELINE_SEGMENTS,
  INSANITY_TIMELINE_TOTAL_WIDTH,
  insanityDegreeChipColour,
  insanityDisorderLevelChipColour,
  insanityDisorderLevelLabel,
  insanityStepperClass,
} from "./insanityUi";
import { FormLabel } from "../../ui/forms/FormLabel";
import { uiWidthContent } from "../../ui/styles/widthStyles";
import { uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiCapsLabel } from "../../ui/styles/typographyStyles";
import { uiLineIndent } from "../../ui/styles/paddingStyles";
import { uiGapPair } from "../../ui/styles/gapStyles";

interface InsanityPanelProps {
  insanity?: InsanityBlock;
  editable: boolean;
  onUpdate: (next: InsanityBlock, options?: PatchOptions) => void | Promise<boolean | void>;
  talents?: TalentsAndTraitsBlock;
  career?: string;
}

type EntryGroup = "trauma" | "disorders";
const ENTRY_GROUPS = ["trauma", "disorders"] as const satisfies readonly EntryGroup[];
const INSANITY_TABS = [
  {
    value: "trauma",
    label: "Temporary Trauma",
    tone: "sky",
  },
  {
    value: "disorders",
    label: "Disorders",
    tone: "rose",
  },
] as const satisfies readonly SegmentedTabOption<EntryGroup>[];
const INSANITY_TABS_ID = "insanity-entry-groups";

function InsanityStatusChips({ points }: { points: number }) {
  const safePoints = Math.max(0, Math.floor(points || 0));
  const entry = getInsanityTrackEntry(safePoints);
  const next = getNextInsanityTrackEntry(safePoints);
  const nextDegree = getNextInsanityDegreeEntry(safePoints);

  return (
    <div className={`w-full ${uiWidthContent} ${uiStackSection}`}>
      <SegmentedTimeline
        value={safePoints}
        segments={INSANITY_TIMELINE_SEGMENTS}
        totalWidth={INSANITY_TIMELINE_TOTAL_WIDTH}
      />

      <div className={`flex justify-center items-center ${uiGapPair}`}>
        <Chip size="lg" colour={insanityDegreeChipColour(entry)}>
          {entry.degree}
        </Chip>
        <span className={uiInfoModalWrapper}>
          <InfoModal
            title="Degree of Madness"
            content={<p className={uiTextDescription}>{INSANITY_RULE_TEXT.degree}</p>}
          />
        </span>
      </div>

      {entry.terminal ? (
        <p
          className={`text-center ${uiTextSizeSmall} ${uiCapsLabel} ${colourTerminalText} ${uiDividerSection}`}
        >
          Character retires from play
        </p>
      ) : (
        <div className={`${uiSummaryGrid} grid-cols-2 ${uiDividerSection}`}>
          <div className={`flex flex-col items-center ${uiStackField}`}>
            <span className={uiTextLabel}>Status</span>
            <div className={`${uiChipRow} justify-center`}>
              <Chip colour={insanityDegreeChipColour(entry)}>
                Trauma Modifier: {entry.traumaModifier}
              </Chip>
              <span className={`inline-flex items-center ${uiGapPair}`}>
                <Chip colour={insanityDisorderLevelChipColour(entry)}>
                  Disorder Level: {insanityDisorderLevelLabel(entry)}
                </Chip>
                <span className={uiInfoModalWrapper}>
                  <InfoModal
                    title="Gaining Disorders"
                    content={<p className={uiTextDescription}>{INSANITY_RULE_TEXT.disorders}</p>}
                  />
                </span>
              </span>
            </div>
          </div>
          <div
            className={`flex flex-col items-center ${uiStackField} ${uiDividerLeft} ${uiLineIndent}`}
          >
            <span className={uiTextLabel}>Thresholds</span>
            <div className={`flex flex-col items-center ${uiStackField}`}>
              {next && (
                <p className={`${uiTextSizeSmall} ${uiTextBody} text-center`}>
                  <span className={uiThresholdValue}>{next.min - safePoints}</span> pt
                  {next.min - safePoints === 1 ? "" : "s"} until Trauma Test{" "}
                  <span onClick={(event) => event.stopPropagation()} className={uiInfoModalWrapper}>
                    <InfoModal
                      title="Mental Trauma"
                      content={<p className={uiTextDescription}>{INSANITY_RULE_TEXT.trauma}</p>}
                    />
                  </span>
                </p>
              )}
              {nextDegree && (
                <p className={`${uiTextSizeSmall} ${uiTextBody} text-center`}>
                  <span className={uiThresholdValue}>{nextDegree.min - safePoints}</span> pt
                  {nextDegree.min - safePoints === 1 ? "" : "s"} until{" "}
                  <span className="whitespace-nowrap">{nextDegree.degree}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function InsanityPanel({
  insanity,
  editable,
  onUpdate,
  talents,
  career,
}: InsanityPanelProps) {
  const value = useMemo(() => insanity ?? { points: 0, disorders: [] }, [insanity]);
  const [showDisorderPicker, setShowDisorderPicker] = useState(false);
  const [showTraumaPicker, setShowTraumaPicker] = useState(false);
  const recordedSources = talents
    ? [
        ...getTalentInsanityModifierSources(talents),
        ...getTraitInsanityModifierSources(talents, career),
      ]
    : [];
  const recordedAdjustment = recordedSources.reduce((total, source) => total + source.amount, 0);
  const effectivePoints = Math.min(100, Math.max(0, value.points + recordedAdjustment));
  const structuredDisorders = useMemo(
    () => (Array.isArray(value.disorders) ? value.disorders : []),
    [value.disorders]
  );
  const existingDisorderReferenceIds = new Set(
    structuredDisorders.map((d) => d.referenceId).filter((id): id is string => Boolean(id))
  );
  const legacyDisorders =
    typeof value.disorders === "string" ? value.disorders : (value.disorderNotes ?? "");
  const structuredTrauma = useMemo(() => value.currentTrauma ?? [], [value.currentTrauma]);
  const existingTraumaReferenceIds = new Set(
    structuredTrauma.map((t) => t.referenceId).filter((id): id is string => Boolean(id))
  );

  const [activeGroup, setActiveGroup] = useState<EntryGroup>(() =>
    structuredTrauma.length === 0 && structuredDisorders.length > 0 ? "disorders" : "trauma"
  );

  const handlePointsChange = useCallback(
    (points: number) =>
      onUpdate(
        { ...value, points: Math.max(0, points - recordedAdjustment) },
        COUNTER_PATCH_OPTIONS
      ),
    [value, onUpdate, recordedAdjustment]
  );

  const handleLegacyDisordersChange = useCallback(
    (notes: string) =>
      onUpdate(
        Array.isArray(value.disorders)
          ? { ...value, disorderNotes: notes }
          : { ...value, disorders: notes }
      ),
    [value, onUpdate]
  );

  const handleAddDisorder = useCallback(
    (entry: InsanityDisorderEntry) =>
      onUpdate(
        {
          ...value,
          disorders: [...structuredDisorders, entry],
          disorderNotes: legacyDisorders.trim() ? legacyDisorders : value.disorderNotes,
        },
        { optimistic: true }
      ),
    [value, structuredDisorders, legacyDisorders, onUpdate]
  );

  const handleRemoveDisorder = useCallback(
    (id: string) =>
      onUpdate({
        ...value,
        disorders: structuredDisorders.filter((entry) => entry.id !== id),
      }),
    [value, structuredDisorders, onUpdate]
  );

  const handleEscalateDisorder = useCallback(
    (id: string, severity: InsanityDisorderSeverity) =>
      onUpdate({
        ...value,
        disorders: structuredDisorders.map((entry) =>
          entry.id === id ? { ...entry, severity } : entry
        ),
      }),
    [value, structuredDisorders, onUpdate]
  );

  const handleAddTrauma = useCallback(
    (entry: InsanityTraumaEntry) =>
      onUpdate({ ...value, currentTrauma: [...structuredTrauma, entry] }, { optimistic: true }),
    [value, structuredTrauma, onUpdate]
  );

  const handleRemoveTrauma = useCallback(
    (id: string) =>
      onUpdate({
        ...value,
        currentTrauma: structuredTrauma.filter((entry) => entry.id !== id),
      }),
    [value, structuredTrauma, onUpdate]
  );

  const { containerRef, transitionClass, switchTo } = useSwipeableTabs(
    ENTRY_GROUPS,
    activeGroup,
    setActiveGroup
  );

  return (
    <div className={uiStackPage}>
      <div className={`flex flex-col items-center ${uiStackSection}`}>
        <div className="inline-flex flex-col items-center">
          <span className={`inline-flex items-center ${uiGapPair}`}>
            <FormLabel as="span">Points</FormLabel>
            {recordedSources.length > 0 && (
              <span className={uiInfoModalWrapper}>
                <InfoModal
                  title="Insanity Point Adjustments"
                  content={
                    <ul className={`${uiStackField} ${uiTextDescription}`}>
                      {recordedSources.map((source, index) => (
                        <li key={index}>
                          {source.name} ({source.type}): +{source.amount}
                        </li>
                      ))}
                    </ul>
                  }
                />
              </span>
            )}
          </span>
          <div className={uiUnderLabel}>
            <Stepper
              value={effectivePoints}
              max={100}
              editable={editable}
              onChange={handlePointsChange}
              dangerClassName={insanityStepperClass(getInsanityTrackEntry(effectivePoints))}
            />
          </div>
        </div>
        <InsanityStatusChips points={effectivePoints} />
      </div>

      {/* Mobile: tab switcher between Temporary Trauma and Disorders */}
      <div ref={containerRef} className={`lg:hidden ${uiStackBody}`}>
        <SegmentedTabs
          id={INSANITY_TABS_ID}
          ariaLabel="Insanity entry groups"
          options={INSANITY_TABS}
          value={activeGroup}
          onChange={switchTo}
        />

        <section
          key={activeGroup}
          id={segmentedTabPanelId(INSANITY_TABS_ID, activeGroup)}
          aria-labelledby={segmentedTabId(INSANITY_TABS_ID, activeGroup)}
          className={[uiStackList, uiSwipeableTabPanel, transitionClass].join(" ")}
          role="tabpanel"
        >
          {activeGroup === "trauma" ? (
            <>
              <TraumaHeader editable={editable} onAdd={() => setShowTraumaPicker(true)} />
              <TraumaList
                trauma={structuredTrauma}
                editable={editable}
                onRemove={handleRemoveTrauma}
              />
            </>
          ) : (
            <>
              <DisordersHeader editable={editable} onAdd={() => setShowDisorderPicker(true)} />
              <DisordersList
                disorders={structuredDisorders}
                legacyDisorders={legacyDisorders}
                editable={editable}
                onRemove={handleRemoveDisorder}
                onEscalate={handleEscalateDisorder}
                onLegacyChange={handleLegacyDisordersChange}
              />
            </>
          )}
        </section>
      </div>

      {/* Desktop: side by side */}
      <NoFloating>
        <div className={`${uiDesktopColumns} lg:grid-cols-2`}>
          <section className={uiStackList}>
            <TraumaHeader editable={editable} onAdd={() => setShowTraumaPicker(true)} />
            <TraumaList
              trauma={structuredTrauma}
              editable={editable}
              onRemove={handleRemoveTrauma}
            />
          </section>

          <section className={`${uiStackList} ${uiDesktopColumnDivider}`}>
            <DisordersHeader editable={editable} onAdd={() => setShowDisorderPicker(true)} />
            <DisordersList
              disorders={structuredDisorders}
              legacyDisorders={legacyDisorders}
              editable={editable}
              onRemove={handleRemoveDisorder}
              onEscalate={handleEscalateDisorder}
              onLegacyChange={handleLegacyDisordersChange}
            />
          </section>
        </div>
      </NoFloating>

      {showDisorderPicker && (
        <InsanityDisorderPicker
          existingReferenceIds={existingDisorderReferenceIds}
          editable={editable}
          onAdd={handleAddDisorder}
          onClose={() => setShowDisorderPicker(false)}
        />
      )}

      {showTraumaPicker && (
        <InsanityTraumaPicker
          existingReferenceIds={existingTraumaReferenceIds}
          editable={editable}
          onAdd={handleAddTrauma}
          onClose={() => setShowTraumaPicker(false)}
        />
      )}
    </div>
  );
}
