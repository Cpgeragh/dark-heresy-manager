// src/mechanics/insanity/InsanityPanel.tsx

import { NoFloating } from "../../ui/FloatingSpot";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { InfoModal } from "../../components/InfoModal";
import { DESKTOP_LAYOUT_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { COUNTER_PATCH_OPTIONS, type PatchOptions } from "../../hooks/useOptimisticOverlay";
import type {
  InsanityBlock,
  InsanityDisorderEntry,
  InsanityDisorderSeverity,
  InsanityTraumaEntry,
  TalentsAndTraitsBlock,
} from "../../types/Character";
import { getTalentInsanityModifierSources } from "../talents/talentEffects";
import { getTraitInsanityModifierSources } from "../traits/traitEffects";
import {
  uiDesktopColumns,
  uiTextDescription,
  uiStackField,
  uiStackPage,
  uiStackList,
  uiDesktopColumnDivider,
} from "../../ui/styles/editableStyles";
import { InfoTextSection } from "../../ui/InfoSection";
import { PointsTracker, type TrackerMilestone } from "../../ui/PointsTracker";
import { PointsTrackerTabs } from "../../ui/PointsTrackerTabs";
import type { SegmentedTabOption } from "../../ui/SegmentedTabs";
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
  insanityDisorderLevelLabel,
  insanityStepperClass,
} from "./insanityUi";

interface InsanityPanelProps {
  insanity?: InsanityBlock;
  editable: boolean;
  onUpdate: (next: InsanityBlock, options?: PatchOptions) => void | Promise<boolean | void>;
  talents?: TalentsAndTraitsBlock;
  career?: string;
}

type EntryGroup = "trauma" | "disorders";
type InsanityTab = "tracker" | EntryGroup;
const INSANITY_TABS = [
  { value: "tracker", label: "Status", tone: "rose" },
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
] as const satisfies readonly SegmentedTabOption<InsanityTab>[];
const INSANITY_TABS_ID = "insanity-entry-groups";

function InsanityTracker({
  points,
  editable,
  onChange,
  adjustmentInfo,
}: {
  points: number;
  editable: boolean;
  onChange: (points: number) => void;
  adjustmentInfo?: ReactNode;
}) {
  const entry = getInsanityTrackEntry(points);
  const nextTraumaTest = getNextInsanityTrackEntry(points);
  const nextDegree = getNextInsanityDegreeEntry(points);
  const milestones: TrackerMilestone[] = [];

  if (nextTraumaTest) {
    milestones.push({
      label: "Trauma Test",
      points: nextTraumaTest.min,
      info: (
        <InfoModal
          title="Mental Trauma"
          iconSize="sm"
          content={<p className={uiTextDescription}>{INSANITY_RULE_TEXT.trauma}</p>}
        />
      ),
    });
  }
  if (nextDegree) {
    milestones.push({ label: nextDegree.degree, points: nextDegree.min });
  }

  return (
    <PointsTracker
      label="Insanity Points"
      points={points}
      editable={editable}
      onChange={onChange}
      rules={
        <>
          <InfoTextSection heading="Degree of Madness" text={INSANITY_RULE_TEXT.degree} />
          <InfoTextSection heading="Mental Trauma" text={INSANITY_RULE_TEXT.trauma} />
          <InfoTextSection heading="Gaining Disorders" text={INSANITY_RULE_TEXT.disorders} />
        </>
      }
      labelActions={adjustmentInfo}
      stepperTone={insanityStepperClass(entry)}
      segments={INSANITY_TIMELINE_SEGMENTS}
      totalWidth={INSANITY_TIMELINE_TOTAL_WIDTH}
      degree={entry.degree}
      degreeColour={insanityDegreeChipColour(entry)}
      details={
        entry.terminal
          ? { terminalMessage: "Character retires from play" }
          : {
              effects: [
                {
                  label: "Trauma Modifier",
                  value: entry.traumaModifier,
                  emphasiseNumber: Boolean(Number(entry.traumaModifier)),
                },
                {
                  label: "Disorder Level",
                  value: insanityDisorderLevelLabel(entry),
                  info: (
                    <InfoModal
                      title="Gaining Disorders"
                      iconSize="sm"
                      content={<p className={uiTextDescription}>{INSANITY_RULE_TEXT.disorders}</p>}
                    />
                  ),
                },
              ],
              milestones,
            }
      }
    />
  );
}

export function InsanityPanel({
  insanity,
  editable,
  onUpdate,
  talents,
  career,
}: InsanityPanelProps) {
  const isDesktopLayout = useMediaQuery(DESKTOP_LAYOUT_QUERY);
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

  const [activeTab, setActiveTab] = useState<InsanityTab>("tracker");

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

  function renderGroup(group: EntryGroup, showHeading = true) {
    return group === "trauma" ? (
      <>
        <TraumaHeader
          editable={editable}
          showHeading={showHeading}
          onAdd={() => setShowTraumaPicker(true)}
        />
        <TraumaList trauma={structuredTrauma} editable={editable} onRemove={handleRemoveTrauma} />
      </>
    ) : (
      <>
        <DisordersHeader
          editable={editable}
          showHeading={showHeading}
          onAdd={() => setShowDisorderPicker(true)}
        />
        <DisordersList
          disorders={structuredDisorders}
          legacyDisorders={legacyDisorders}
          editable={editable}
          onRemove={handleRemoveDisorder}
          onEscalate={handleEscalateDisorder}
          onLegacyChange={handleLegacyDisordersChange}
        />
      </>
    );
  }

  const tracker = (
    <InsanityTracker
      points={effectivePoints}
      editable={editable}
      onChange={handlePointsChange}
      adjustmentInfo={
        recordedSources.length > 0 ? (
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
        ) : undefined
      }
    />
  );

  return (
    <div className={uiStackPage}>
      {isDesktopLayout ? (
        <>
          {tracker}
          <NoFloating>
            <div className={`${uiDesktopColumns} lg:grid-cols-2`}>
              <section className={uiStackList}>{renderGroup("trauma")}</section>
              <section className={`${uiStackList} ${uiDesktopColumnDivider}`}>
                {renderGroup("disorders")}
              </section>
            </div>
          </NoFloating>
        </>
      ) : (
        <PointsTrackerTabs
          id={INSANITY_TABS_ID}
          ariaLabel="Insanity views"
          options={INSANITY_TABS}
          value={activeTab}
          onChange={setActiveTab}
        >
          {activeTab === "tracker" ? tracker : renderGroup(activeTab, false)}
        </PointsTrackerTabs>
      )}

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
