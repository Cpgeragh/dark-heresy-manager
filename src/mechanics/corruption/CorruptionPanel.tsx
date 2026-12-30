// src/mechanics/corruption/CorruptionPanel.tsx

import { NoFloating } from "../../ui/FloatingSpot";
import { ScreenAddButton } from "../../ui/ScreenAction";
import { useCallback, useMemo, useState } from "react";
import { FormField } from "../../components/FormField";
import { InfoModal } from "../../components/InfoModal";
import { DESKTOP_LAYOUT_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { COUNTER_PATCH_OPTIONS, type PatchOptions } from "../../hooks/useOptimisticOverlay";
import type {
  CorruptionBlock,
  CorruptionMalignancyEntry,
  CorruptionMutationEntry,
} from "../../types/Character";
import {
  uiDesktopColumns,
  uiSplitRow,
  uiTextDescription,
  uiStackList,
  uiStackPage,
  uiDesktopColumnDivider,
} from "../../ui/styles/editableStyles";
import { SectionHeader } from "../../ui/SectionHeader";
import type { SegmentedTabOption } from "../../ui/SegmentedTabs";
import { PointsTracker, type TrackerMilestone } from "../../ui/PointsTracker";
import { PointsTrackerTabs } from "../../ui/PointsTrackerTabs";
import { CorruptionMalignancyPicker } from "./CorruptionMalignancyPicker";
import { CorruptionEntryRow } from "./CorruptionEntryRow";
import { MutationPicker } from "./MutationPicker";
import { mutationDisplayName } from "./mutationDisplay";
import {
  CORRUPTION_RULE_TEXT,
  getCorruptionMalignancyRef,
  getCorruptionTrackEntry,
  getNextCorruptionTrackEntry,
  getNextMalignancyTestPoints,
} from "./corruptionReference";
import {
  CORRUPTION_TIMELINE_SEGMENTS,
  CORRUPTION_TIMELINE_TOTAL_WIDTH,
  corruptionDegreeChipColour,
  corruptionMutationLevelLabel,
  corruptionStepperClass,
} from "./corruptionUi";
import { EmptyListMessage } from "../../ui/EmptyListMessage";

interface CorruptionPanelProps {
  corruption?: CorruptionBlock;
  editable: boolean;
  onUpdate: (next: CorruptionBlock, options?: PatchOptions) => void;
}

type EntryGroup = "malignancies" | "minorMutations" | "majorMutations";
type CorruptionTab = "tracker" | EntryGroup;
const ENTRY_GROUPS = [
  "malignancies",
  "minorMutations",
  "majorMutations",
] as const satisfies readonly EntryGroup[];

const GROUP_LABELS: Record<EntryGroup, string> = {
  malignancies: "Malignancies",
  minorMutations: "Minor Mutations",
  majorMutations: "Major Mutations",
};

const GROUP_TAB_TONE = {
  malignancies: "sky",
  minorMutations: "emerald",
  majorMutations: "orange",
} as const;

const CORRUPTION_TABS = [
  { value: "tracker", label: "Status", tone: "rose" },
  ...ENTRY_GROUPS.map((group) => ({
    value: group,
    tone: GROUP_TAB_TONE[group],
    label: GROUP_LABELS[group],
  })),
] satisfies readonly SegmentedTabOption<CorruptionTab>[];
const CORRUPTION_TABS_ID = "corruption-entry-groups";

function CorruptionTracker({
  points,
  editable,
  onChange,
}: {
  points: number;
  editable: boolean;
  onChange: (points: number) => void;
}) {
  const entry = getCorruptionTrackEntry(points);
  const nextDegree = getNextCorruptionTrackEntry(points);
  const nextMalignancyTest = getNextMalignancyTestPoints(points);
  const milestones: TrackerMilestone[] = [];

  if (nextDegree) {
    milestones.push({ label: nextDegree.degree, points: nextDegree.min });
  }
  if (nextMalignancyTest !== undefined) {
    milestones.push({
      label: "Malignancy Test",
      points: nextMalignancyTest,
      info: (
        <InfoModal
          title="The Malignancy Test"
          iconSize="sm"
          content={<p className={uiTextDescription}>{CORRUPTION_RULE_TEXT.malignancyTest}</p>}
        />
      ),
    });
  }
  return (
    <PointsTracker
      label="Corruption Points"
      points={points}
      editable={editable}
      onChange={onChange}
      rules={<p className={uiTextDescription}>{CORRUPTION_RULE_TEXT.degree}</p>}
      stepperTone={corruptionStepperClass(entry)}
      segments={CORRUPTION_TIMELINE_SEGMENTS}
      totalWidth={CORRUPTION_TIMELINE_TOTAL_WIDTH}
      degree={entry.degree}
      degreeColour={corruptionDegreeChipColour(entry)}
      details={
        entry.terminal
          ? { terminalMessage: "Character removed from play" }
          : {
              effects: [
                {
                  label: "Malignancy Test Modifier",
                  value: entry.malignancyModifier,
                  emphasiseNumber: entry.malignancyModifier.startsWith("-"),
                },
                {
                  label: "Mutation Level",
                  value: corruptionMutationLevelLabel(entry),
                  info: (
                    <InfoModal
                      title="Mutation"
                      iconSize="sm"
                      content={<p className={uiTextDescription}>{CORRUPTION_RULE_TEXT.mutation}</p>}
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

function GroupHeader({
  label,
  singular,
  showHeading,
  editable,
  onAdd,
}: {
  label: string;
  singular: string;
  showHeading: boolean;
  editable: boolean;
  onAdd: () => void;
}) {
  const action = (
    <ScreenAddButton
      editable={editable}
      add={`Add ${singular}`}
      view={`View ${label}`}
      onClick={onAdd}
    />
  );

  return showHeading ? (
    <div className={uiSplitRow}>
      <SectionHeader>{label}</SectionHeader>
      {action}
    </div>
  ) : (
    action
  );
}

function malignancyDisplayName(malignancy: CorruptionMalignancyEntry): string {
  return getCorruptionMalignancyRef(malignancy.referenceId)?.name ?? malignancy.name ?? "";
}

function MalignanciesList({
  malignancies,
  legacyMalignancies,
  editable,
  onRemove,
  onUpdateRolls,
  onLegacyChange,
}: {
  malignancies: CorruptionMalignancyEntry[];
  legacyMalignancies: string;
  editable: boolean;
  onRemove: (id: string) => unknown;
  onUpdateRolls: (id: string, rolledModifiers: Record<string, number>) => void;
  onLegacyChange: (notes: string) => void;
}) {
  if (malignancies.length > 0) {
    return (
      <div className={uiStackList}>
        {[...malignancies]
          .sort((a, b) => malignancyDisplayName(a).localeCompare(malignancyDisplayName(b)))
          .map((malignancy) => (
            <CorruptionEntryRow
              key={malignancy.id}
              kind="Malignancy"
              entry={malignancy}
              editable={editable}
              onRemove={() => onRemove(malignancy.id)}
              onUpdateRolls={(rolledModifiers) => onUpdateRolls(malignancy.id, rolledModifiers)}
            />
          ))}
        {legacyMalignancies.trim() && (
          <FormField
            label="Malignancy Notes"
            value={legacyMalignancies}
            onChange={onLegacyChange}
            editable={editable}
            type="textarea"
            rows={2}
            placeholder="Additional malignancy notes..."
          />
        )}
      </div>
    );
  }

  if (legacyMalignancies.trim()) {
    return (
      <FormField
        label="Legacy Malignancy Notes"
        value={legacyMalignancies}
        onChange={onLegacyChange}
        editable={editable}
        type="textarea"
        rows={2}
        placeholder="List any malignancies..."
      />
    );
  }

  return <EmptyListMessage flush>No malignancies recorded.</EmptyListMessage>;
}

function MutationsList({
  mutations,
  editable,
  onRemove,
  onUpdateRolls,
  emptyLabel,
}: {
  mutations: CorruptionMutationEntry[];
  editable: boolean;
  onRemove: (id: string) => unknown;
  onUpdateRolls: (id: string, rolledModifiers: Record<string, number>) => void;
  emptyLabel: string;
}) {
  if (mutations.length === 0) {
    return <EmptyListMessage flush>{emptyLabel}</EmptyListMessage>;
  }
  return (
    <div className={uiStackList}>
      {[...mutations]
        .sort((a, b) => mutationDisplayName(a).localeCompare(mutationDisplayName(b)))
        .map((mutation) => (
          <CorruptionEntryRow
            key={mutation.id}
            kind="Mutation"
            entry={mutation}
            editable={editable}
            onRemove={() => onRemove(mutation.id)}
            onUpdateRolls={(rolledModifiers) => onUpdateRolls(mutation.id, rolledModifiers)}
          />
        ))}
    </div>
  );
}

export function CorruptionPanel({ corruption, editable, onUpdate }: CorruptionPanelProps) {
  const isDesktopLayout = useMediaQuery(DESKTOP_LAYOUT_QUERY);
  const value = useMemo(() => corruption ?? { points: 0, malignancies: [] }, [corruption]);
  const [showMalignancyPicker, setShowMalignancyPicker] = useState(false);
  const [showMinorMutationPicker, setShowMinorMutationPicker] = useState(false);
  const [showMajorMutationPicker, setShowMajorMutationPicker] = useState(false);

  const structuredMalignancies = useMemo(
    () => (Array.isArray(value.malignancies) ? value.malignancies : []),
    [value.malignancies]
  );
  const legacyMalignancies =
    typeof value.malignancies === "string" ? value.malignancies : (value.malignancyNotes ?? "");
  const existingMalignancyReferenceIds = new Set(
    structuredMalignancies.map((m) => m.referenceId).filter((id): id is string => Boolean(id))
  );

  const minorMutations = useMemo(() => value.minorMutations ?? [], [value.minorMutations]);
  const existingMinorMutationReferenceIds = new Set(
    minorMutations.map((m) => m.referenceId).filter((id): id is string => Boolean(id))
  );
  const majorMutations = useMemo(() => value.majorMutations ?? [], [value.majorMutations]);
  const existingMajorMutationReferenceIds = new Set(
    majorMutations.map((m) => m.referenceId).filter((id): id is string => Boolean(id))
  );

  const [activeTab, setActiveTab] = useState<CorruptionTab>("tracker");

  const handlePointsChange = useCallback(
    (points: number) => onUpdate({ ...value, points }, COUNTER_PATCH_OPTIONS),
    [value, onUpdate]
  );

  const handleLegacyMalignanciesChange = useCallback(
    (notes: string) =>
      onUpdate(
        Array.isArray(value.malignancies)
          ? { ...value, malignancyNotes: notes }
          : { ...value, malignancies: notes }
      ),
    [value, onUpdate]
  );

  const handleAddMalignancy = useCallback(
    (entry: CorruptionMalignancyEntry) =>
      onUpdate(
        {
          ...value,
          malignancies: [...structuredMalignancies, entry],
          malignancyNotes: legacyMalignancies.trim() ? legacyMalignancies : value.malignancyNotes,
        },
        { optimistic: true }
      ),
    [value, structuredMalignancies, legacyMalignancies, onUpdate]
  );

  const handleRemoveMalignancy = useCallback(
    (id: string) =>
      onUpdate({
        ...value,
        malignancies: structuredMalignancies.filter((entry) => entry.id !== id),
      }),
    [value, structuredMalignancies, onUpdate]
  );

  const handleUpdateMalignancyRolls = useCallback(
    (id: string, rolledModifiers: Record<string, number>) =>
      onUpdate(
        {
          ...value,
          malignancies: structuredMalignancies.map((entry) =>
            entry.id === id ? { ...entry, rolledModifiers } : entry
          ),
        },
        { optimistic: true }
      ),
    [value, structuredMalignancies, onUpdate]
  );

  const handleAddMinorMutation = useCallback(
    (entry: CorruptionMutationEntry) =>
      onUpdate({ ...value, minorMutations: [...minorMutations, entry] }, { optimistic: true }),
    [value, minorMutations, onUpdate]
  );

  const handleRemoveMinorMutation = useCallback(
    (id: string) =>
      onUpdate({ ...value, minorMutations: minorMutations.filter((entry) => entry.id !== id) }),
    [value, minorMutations, onUpdate]
  );

  const handleUpdateMinorMutationRolls = useCallback(
    (id: string, rolledModifiers: Record<string, number>) =>
      onUpdate(
        {
          ...value,
          minorMutations: minorMutations.map((entry) =>
            entry.id === id ? { ...entry, rolledModifiers } : entry
          ),
        },
        { optimistic: true }
      ),
    [value, minorMutations, onUpdate]
  );

  const handleAddMajorMutation = useCallback(
    (entry: CorruptionMutationEntry) =>
      onUpdate({ ...value, majorMutations: [...majorMutations, entry] }, { optimistic: true }),
    [value, majorMutations, onUpdate]
  );

  const handleRemoveMajorMutation = useCallback(
    (id: string) =>
      onUpdate({ ...value, majorMutations: majorMutations.filter((entry) => entry.id !== id) }),
    [value, majorMutations, onUpdate]
  );

  const handleUpdateMajorMutationRolls = useCallback(
    (id: string, rolledModifiers: Record<string, number>) =>
      onUpdate(
        {
          ...value,
          majorMutations: majorMutations.map((entry) =>
            entry.id === id ? { ...entry, rolledModifiers } : entry
          ),
        },
        { optimistic: true }
      ),
    [value, majorMutations, onUpdate]
  );

  function renderGroup(group: EntryGroup, showHeading = true) {
    if (group === "malignancies") {
      return (
        <>
          <GroupHeader
            label="Malignancies"
            singular="Malignancy"
            showHeading={showHeading}
            editable={editable}
            onAdd={() => setShowMalignancyPicker(true)}
          />
          <MalignanciesList
            malignancies={structuredMalignancies}
            legacyMalignancies={legacyMalignancies}
            editable={editable}
            onRemove={handleRemoveMalignancy}
            onUpdateRolls={handleUpdateMalignancyRolls}
            onLegacyChange={handleLegacyMalignanciesChange}
          />
        </>
      );
    }
    if (group === "minorMutations") {
      return (
        <>
          <GroupHeader
            label="Minor Mutations"
            singular="Minor Mutation"
            showHeading={showHeading}
            editable={editable}
            onAdd={() => setShowMinorMutationPicker(true)}
          />
          <MutationsList
            mutations={minorMutations}
            editable={editable}
            onRemove={handleRemoveMinorMutation}
            onUpdateRolls={handleUpdateMinorMutationRolls}
            emptyLabel="No minor mutations recorded."
          />
        </>
      );
    }
    return (
      <>
        <GroupHeader
          label="Major Mutations"
          singular="Major Mutation"
          showHeading={showHeading}
          editable={editable}
          onAdd={() => setShowMajorMutationPicker(true)}
        />
        <MutationsList
          mutations={majorMutations}
          editable={editable}
          onRemove={handleRemoveMajorMutation}
          onUpdateRolls={handleUpdateMajorMutationRolls}
          emptyLabel="No major mutations recorded."
        />
      </>
    );
  }

  const tracker = (
    <CorruptionTracker points={value.points} editable={editable} onChange={handlePointsChange} />
  );

  return (
    <div className={uiStackPage}>
      {isDesktopLayout ? (
        <>
          {tracker}
          <NoFloating>
            <div className={`${uiDesktopColumns} lg:grid-cols-3`}>
              <section className={uiStackList}>{renderGroup("malignancies")}</section>
              <section className={`${uiStackList} ${uiDesktopColumnDivider}`}>
                {renderGroup("minorMutations")}
              </section>
              <section className={`${uiStackList} ${uiDesktopColumnDivider}`}>
                {renderGroup("majorMutations")}
              </section>
            </div>
          </NoFloating>
        </>
      ) : (
        <PointsTrackerTabs
          id={CORRUPTION_TABS_ID}
          ariaLabel="Corruption views"
          options={CORRUPTION_TABS}
          value={activeTab}
          onChange={setActiveTab}
        >
          {activeTab === "tracker" ? tracker : renderGroup(activeTab, false)}
        </PointsTrackerTabs>
      )}

      {showMalignancyPicker && (
        <CorruptionMalignancyPicker
          existingReferenceIds={existingMalignancyReferenceIds}
          editable={editable}
          onAdd={handleAddMalignancy}
          onClose={() => setShowMalignancyPicker(false)}
        />
      )}
      {showMinorMutationPicker && (
        <MutationPicker
          tier="minor"
          existingReferenceIds={existingMinorMutationReferenceIds}
          editable={editable}
          onAdd={handleAddMinorMutation}
          onClose={() => setShowMinorMutationPicker(false)}
        />
      )}
      {showMajorMutationPicker && (
        <MutationPicker
          tier="major"
          existingReferenceIds={existingMajorMutationReferenceIds}
          editable={editable}
          onAdd={handleAddMajorMutation}
          onClose={() => setShowMajorMutationPicker(false)}
        />
      )}
    </div>
  );
}
