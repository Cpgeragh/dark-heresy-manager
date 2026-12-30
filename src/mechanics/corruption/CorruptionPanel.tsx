// src/mechanics/corruption/CorruptionPanel.tsx

import { NoFloating } from "../../ui/FloatingSpot";
import { ScreenAddButton } from "../../ui/ScreenAction";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { FormField } from "../../components/FormField";
import { InfoModal } from "../../components/InfoModal";
import { Stepper } from "../../components/Stepper";
import { COUNTER_PATCH_OPTIONS, type PatchOptions } from "../../hooks/useOptimisticOverlay";
import { useSwipeableTabs } from "../../hooks/useSwipeableTabs";
import type {
  CorruptionBlock,
  CorruptionMalignancyEntry,
  CorruptionMutationEntry,
} from "../../types/Character";
import { chipTextColours, colourTerminalText, colourTextPrimary } from "../../ui/styles/colourTokens";
import {
  uiDividerLeft,
  uiDividerTop,
  uiDividedList,
  uiDesktopColumns,
  uiSplitRow,
  uiRoleLabel,
  uiRuledHeadingRow,
  uiTextBody,
  uiTextDescription,
  uiStackSection,
  uiStackList,
  uiStackPage,
  uiStackBody,
  uiDesktopColumnDivider,
} from "../../ui/styles/editableStyles";
import { SectionHeader } from "../../ui/SectionHeader";
import { SegmentedTabs, type SegmentedTabOption } from "../../ui/SegmentedTabs";
import { SegmentedTimeline } from "../../ui/SegmentedTimeline";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiSwipeableTabPanel,
} from "../../ui/styles/segmentedTabStyles";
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
import { FormLabel } from "../../ui/forms/FormLabel";
import { uiWidthContent, uiWidthSummary } from "../../ui/styles/widthStyles";
import { uiTextSizeBody, uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { EmptyListMessage } from "../../ui/EmptyListMessage";
import { uiCapsLabel, uiWeightBold, uiWeightStrong } from "../../ui/styles/typographyStyles";
import { uiInsetY } from "../../ui/styles/paddingStyles";
import { uiGapPair } from "../../ui/styles/gapStyles";

interface CorruptionPanelProps {
  corruption?: CorruptionBlock;
  editable: boolean;
  onUpdate: (next: CorruptionBlock, options?: PatchOptions) => void;
}

type EntryGroup = "malignancies" | "minorMutations" | "majorMutations";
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

const CORRUPTION_TABS = ENTRY_GROUPS.map((group) => ({
  value: group,
  tone: GROUP_TAB_TONE[group],
  label: GROUP_LABELS[group],
})) satisfies readonly SegmentedTabOption<EntryGroup>[];
const CORRUPTION_TABS_ID = "corruption-entry-groups";

const summaryColumn = "px-2";
const summaryList = `grid grid-cols-[minmax(0,1fr)_fit-content(55%)] ${uiDividedList} ${uiTextSizeSmall} ${uiTextBody}`;
const summaryRow = "col-span-2 grid grid-cols-subgrid";
const summaryLabel = `flex min-w-0 items-center justify-center break-words px-1 text-center ${uiGapPair} ${uiInsetY}`;
const summaryValue = `grid content-center break-words text-center ${uiInsetY}`;
const summaryValueInset = `px-1.5 ${uiDividerLeft}`;
const summaryNumber = `${uiTextSizeBody} ${uiWeightBold} ${colourTextPrimary}`;

function CorruptionSummary({ points }: { points: number }) {
  const safePoints = Math.max(0, Math.floor(points || 0));
  const entry = getCorruptionTrackEntry(safePoints);
  const modifierStyle = entry.malignancyModifier.startsWith("-")
    ? summaryNumber
    : `${uiWeightStrong} ${colourTextPrimary}`;
  const nextDegree = getNextCorruptionTrackEntry(safePoints);
  const nextMalignancyTest = getNextMalignancyTestPoints(safePoints);
  const milestones: { label: string; points: number; info?: ReactNode }[] = [];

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
  milestones.sort((a, b) => a.points - b.points);

  return (
    <div className={`w-full ${uiWidthSummary} ${uiStackPage}`}>
      <div className={`mx-auto ${uiWidthContent}`}>
        <SegmentedTimeline
          value={safePoints}
          segments={CORRUPTION_TIMELINE_SEGMENTS}
          totalWidth={CORRUPTION_TIMELINE_TOTAL_WIDTH}
        />
      </div>

      <div className={entry.terminal ? uiStackSection : "space-y-2 lg:space-y-1.5"}>
        <div className={`mx-auto ${uiWidthContent} ${uiRuledHeadingRow}`}>
          <span aria-hidden="true" className={`flex-1 ${uiDividerTop}`} />
          <FormLabel as="span">
            <span className={`${uiTextSizeBody} ${chipTextColours[corruptionDegreeChipColour(entry)]}`}>
              {entry.degree}
            </span>
          </FormLabel>
          <span aria-hidden="true" className={`flex-1 ${uiDividerTop}`} />
        </div>

        {entry.terminal ? (
          <p className={`text-center ${uiTextSizeSmall} ${uiCapsLabel} ${colourTerminalText}`}>
            Character removed from play
          </p>
        ) : (
          <div className="relative grid grid-cols-2">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-1/2 ${uiDividerLeft}`}
            />
            <div className={summaryColumn}>
              <h2 className={`text-center ${uiRoleLabel}`}>Current effects</h2>
              <dl className={summaryList}>
                <div className={summaryRow}>
                  <dt className={summaryLabel}>
                    <span className="min-w-0">Malignancy Test Modifier</span>
                  </dt>
                  <dd className={summaryValue}>
                    <span className={`${summaryValueInset} ${modifierStyle}`}>
                      {entry.malignancyModifier}
                    </span>
                  </dd>
                </div>
                <div className={summaryRow}>
                  <dt className={summaryLabel}>
                    <span className="min-w-0">Mutation Level</span>
                    <InfoModal
                      title="Mutation"
                      iconSize="sm"
                      content={<p className={uiTextDescription}>{CORRUPTION_RULE_TEXT.mutation}</p>}
                    />
                  </dt>
                  <dd className={`${summaryValue} ${uiWeightStrong} ${colourTextPrimary}`}>
                    <span className={summaryValueInset}>{corruptionMutationLevelLabel(entry)}</span>
                  </dd>
                </div>
              </dl>
            </div>
            <div className={summaryColumn}>
              <h2 className={`text-center ${uiRoleLabel}`}>Next milestones</h2>
              <dl className={summaryList}>
                {milestones.map(({ label, points: milestonePoints, info }) => {
                  const remaining = milestonePoints - safePoints;
                  return (
                    <div key={label} className={summaryRow}>
                      <dt className={summaryLabel}>
                        <span className="min-w-0">{label}</span>
                        {info}
                      </dt>
                      <dd className={summaryValue}>
                        <span className={summaryValueInset}>
                          <span className={summaryNumber}>{remaining}</span>{" "}
                          {remaining === 1 ? "point away" : "points away"}
                        </span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function GroupHeader({
  label,
  singular,
  editable,
  onAdd,
}: {
  label: string;
  singular: string;
  editable: boolean;
  onAdd: () => void;
}) {
  return (
    <div className={`${uiSplitRow}`}>
      <SectionHeader>{label}</SectionHeader>
      <ScreenAddButton
        editable={editable}
        add={`Add ${singular}`}
        view={`View ${label}`}
        onClick={onAdd}
      />
    </div>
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

  const [activeGroup, setActiveGroup] = useState<EntryGroup>(() => {
    if (structuredMalignancies.length > 0) return "malignancies";
    if (minorMutations.length > 0) return "minorMutations";
    if (majorMutations.length > 0) return "majorMutations";
    return "malignancies";
  });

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

  const { containerRef, transitionClass, switchTo } = useSwipeableTabs(
    ENTRY_GROUPS,
    activeGroup,
    setActiveGroup
  );

  function renderGroup(group: EntryGroup) {
    if (group === "malignancies") {
      return (
        <>
          <GroupHeader
            label="Malignancies"
            singular="Malignancy"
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

  return (
    <div className={uiStackPage}>
      <div className={`flex flex-col items-center ${uiStackBody}`}>
        <div className={`inline-flex items-center ${uiGapPair}`}>
          <FormLabel as="span">
            <span className={uiTextSizeBody}>Corruption Points</span>
          </FormLabel>
          <InfoModal
            title="Corruption Points"
            content={<p className={uiTextDescription}>{CORRUPTION_RULE_TEXT.degree}</p>}
          />
        </div>
        <div className="!mt-2.5 flex">
          <Stepper
            value={value.points}
            max={100}
            editable={editable}
            onChange={handlePointsChange}
            dangerClassName={corruptionStepperClass(getCorruptionTrackEntry(value.points))}
          />
        </div>
        <CorruptionSummary points={value.points} />
      </div>

      {/* Mobile: tab switcher between Malignancies / Minor Mutations / Major Mutations */}
      <div ref={containerRef} className={`lg:hidden ${uiStackBody}`}>
        <SegmentedTabs
          id={CORRUPTION_TABS_ID}
          ariaLabel="Corruption entry groups"
          options={CORRUPTION_TABS}
          value={activeGroup}
          onChange={switchTo}
        />

        <section
          key={activeGroup}
          id={segmentedTabPanelId(CORRUPTION_TABS_ID, activeGroup)}
          aria-labelledby={segmentedTabId(CORRUPTION_TABS_ID, activeGroup)}
          className={[uiStackList, uiSwipeableTabPanel, transitionClass].join(" ")}
          role="tabpanel"
        >
          {renderGroup(activeGroup)}
        </section>
      </div>

      {/* Desktop: side by side */}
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
