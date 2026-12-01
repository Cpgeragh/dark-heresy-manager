import { useMemo, useRef, useState, type ReactNode } from "react";
import type { AlternateRankSelection, TalentEntry } from "../../types/Character";
import { makeCurrentRankPurchase, type TalentData } from "shared-rules";
import type { TraitData } from "../../data/reference/traitData";
import type { SkillSource } from "../../types/SkillSource";
import {
  editableInputClass,
  uiTextError,
  uiTextPlaceholder,
  uiStackBody,
} from "../../ui/styles/editableStyles";
import { Button } from "../../ui/buttons/Button";
import { Chip } from "../../ui/chips/Chip";
import { TALENT_DESCRIPTIONS } from "../../data/reference/talentDescriptions";
import { TRAIT_DESCRIPTIONS } from "../../data/reference/traitDescriptions";
import { sourceChipColour } from "../../ui/styles/sourceStyles";
import { recordComponentRender } from "../../performance/performanceMetrics";
import {
  getNextTalentCost,
  getNextTalentPurchase,
  getRemainingTalentSlots,
  getTalentRankChips,
  hasAnyUnlockedTalentOption,
} from "../experience/talentAdvanceCosts";
import type { CampaignCustomItem } from "../../types/CustomItems";
import {
  PickerBody,
  PickerCustomAction,
  PickerEmptyMessage,
  PickerList,
  PickerModal,
  PickerRow,
} from "../../ui/pickers/PickerModal";
import { PickerRowChips, PickerRowLine, PickerRowName } from "../../ui/pickers/PickerRowParts";
import { InfoParagraph } from "../../ui/InfoSection";
import { OptionPickerScreen, type PickerOption } from "../../ui/pickers/OptionPickerScreen";
import { PickerField } from "../../ui/pickers/PickerField";
import { ArrowLeft } from "../../ui/icons/PickerArrows";
import {
  sanitizeNonNegativeIntegerInput,
  sanitizePositiveIntegerInput,
} from "../../utils/formInput";
import {
  getAvailableTalentChoices,
  getTalentBehaviour,
  hasTalentChoice,
  isTalentAvailableInPicker,
  makeTalentEntry,
  normaliseSources,
} from "./talentUtils";
import { getFaithTalentGroupChip } from "./faithTalentGroups";
import { XpCostForm } from "../../ui/forms/XpCostForm";
import { useSwipeableTabs } from "../../hooks/useSwipeableTabs";
import { SegmentedTabs } from "../../ui/SegmentedTabs";
import { SwipeTabPanel } from "../../ui/SwipeTabPanel";
import {
  UNLOCKED_ALL_TAB_OPTIONS,
  UNLOCKED_ALL_TABS,
  UNLOCKED_ALL_TABS_ID,
  type UnlockedAllTab,
} from "../../ui/pickers/unlockedAllTabs";

export type AnyListItem = TalentData | TraitData;

type DetailChoice = { detailLabel: string; displayPrefix?: string } | null;

/** An "Unlocked" tab shown ahead of the full list, whose rows the caller supplies. */
export interface UnlockedTalentTab {
  render: (query: string) => { rows: ReactNode; isEmpty: boolean };
  /** Whether the Unlocked tab already offers this Talent, or this choice of it. */
  isUnlocked: (talentId: string, specialisation?: string) => boolean;
}

/** Whether picking a Talent opens a list of choices or a text entry screen before it can be bought. */
function talentPickKind(row: TalentData, useTalentBehaviours: boolean) {
  const itemBehaviour = useTalentBehaviours ? getTalentBehaviour(row) : null;
  const usesChoicePicker =
    itemBehaviour?.kind === "fixed-repeatable" ||
    itemBehaviour?.kind === "fixed-single" ||
    itemBehaviour?.kind === "hybrid" ||
    (!useTalentBehaviours && (row.specialisationOptions?.length ?? 0) > 0);
  const usesTextEntry = row.hasSpecialisation || itemBehaviour?.kind === "repeatable-free-text";
  return { usesChoicePicker, usesTextEntry };
}

export function TalentPickerModal({
  title,
  listData,
  overflowListData,
  entries,
  useTalentBehaviours = false,
  editable = true,
  isDM = false,
  onAdd,
  onClose,
  suspended = false,
  customItems = [],
  onSelectCustomItem,
  onCustomAction,
  customActionLabel,
  unlockedAllTabs = false,
  initialShowOverflow = false,
  overflowBackCloses = false,
  career,
  rank,
  alternateRanks = [],
  unlockedTab,
}: {
  title: string;
  listData: readonly AnyListItem[];
  overflowListData?: readonly AnyListItem[];
  entries: readonly TalentEntry[];
  useTalentBehaviours?: boolean;
  editable?: boolean;
  isDM?: boolean;
  onAdd: (entry: TalentEntry) => void | Promise<boolean | void>;
  onClose: () => void;
  suspended?: boolean;
  customItems?: readonly CampaignCustomItem<"trait">[];
  onSelectCustomItem?: (item: CampaignCustomItem<"trait">) => void | Promise<boolean | void>;
  onCustomAction?: () => void;
  customActionLabel?: string;
  /** Splits the list into Unlocked and All tabs when the character has a career: Unlocked holds what the career sells, All holds everything else for a DM to buy with a typed cost. */
  unlockedAllTabs?: boolean;
  initialShowOverflow?: boolean;
  overflowBackCloses?: boolean;
  career?: string;
  rank?: string;
  alternateRanks?: readonly AlternateRankSelection[];
  /** Splits the full list into an "Unlocked" tab, built by the caller, and an "All" tab that leaves out what Unlocked offers. */
  unlockedTab?: UnlockedTalentTab;
}) {
  recordComponentRender("TalentPickerModal");
  const [query, setQuery] = useState("");
  const [showOverflow, setShowOverflow] = useState(initialShowOverflow);
  const [picked, setPicked] = useState<AnyListItem | null>(null);
  const [specialisation, setSpecialisation] = useState("");
  const [showChoicePicker, setShowChoicePicker] = useState(false);
  const [detailChoice, setDetailChoice] = useState<DetailChoice>(null);
  const [pendingManualCost, setPendingManualCost] = useState<{
    talent: AnyListItem;
    specialisation?: string;
    returnToChoicePicker?: boolean;
  } | null>(null);
  const [manualCostInput, setManualCostInput] = useState("");
  const listScrollPositionRef = useRef(0);
  const detailScrollPositionRef = useRef(0);
  const overflowScrollPositionRef = useRef(0);
  const [unlockedPane, setUnlockedPane] = useState<UnlockedAllTab>("unlocked");
  const {
    containerRef: paneRef,
    transitionClass: paneTransitionClass,
    switchTo: switchPane,
  } = useSwipeableTabs(UNLOCKED_ALL_TABS, unlockedPane, setUnlockedPane);
  const modalTitle = editable ? title : title.replace(/^Add\b/, "View");
  const canMakeManualPurchase = editable && isDM;
  const allListData = overflowListData ?? listData;
  const builtInTabs = unlockedAllTabs && career !== undefined && unlockedTab === undefined;
  const overflowMode = builtInTabs ? unlockedPane === "all" : showOverflow;

  const filtered = useMemo(() => {
    const seen = new Set<string>();
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return [...listData]
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        const owned = entries.filter((entry) => entry.talentId === item.id);
        if (useTalentBehaviours) {
          if (!isTalentAvailableInPicker(item as TalentData, entries)) return false;
        } else if (
          (!item.repeatable && owned.length > 0) ||
          ("maxPurchases" in item &&
            item.maxPurchases !== undefined &&
            owned.length >= item.maxPurchases)
        ) {
          return false;
        }
        if (career && !hasAnyUnlockedTalentOption(career, rank, item.id, entries, alternateRanks)) {
          return false;
        }
        return !normalizedQuery || item.name.toLocaleLowerCase().includes(normalizedQuery);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [alternateRanks, career, entries, listData, query, rank, useTalentBehaviours]);

  const unlockedIds = useMemo(() => new Set(filtered.map((item) => item.id)), [filtered]);

  const overflowFiltered = useMemo(() => {
    const seen = new Set<string>();
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return [...allListData]
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        if (unlockedTab || builtInTabs) {
          const { usesChoicePicker, usesTextEntry } = talentPickKind(
            item as TalentData,
            useTalentBehaviours
          );
          const offeredByUnlocked = unlockedTab
            ? unlockedTab.isUnlocked(item.id)
            : unlockedIds.has(item.id);
          if (!usesChoicePicker && !usesTextEntry && offeredByUnlocked) return false;
        }
        const owned = entries.filter((entry) => entry.talentId === item.id);
        if (useTalentBehaviours) {
          if (!isTalentAvailableInPicker(item as TalentData, entries)) return false;
        } else if (
          (!item.repeatable && owned.length > 0) ||
          ("maxPurchases" in item &&
            item.maxPurchases !== undefined &&
            owned.length >= item.maxPurchases)
        ) {
          return false;
        }
        return !normalizedQuery || item.name.toLocaleLowerCase().includes(normalizedQuery);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allListData, builtInTabs, entries, query, unlockedIds, unlockedTab, useTalentBehaviours]);

  const filteredCustom = useMemo(
    () =>
      customItems
        .filter((item) => item.status !== "archived")
        .filter((item) => !entries.some((entry) => entry.customLibraryId === item.id))
        .filter(
          (item) =>
            !query.trim() ||
            item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [customItems, entries, query]
  );

  const talentData = picked as TalentData | null;
  const traitData = !useTalentBehaviours ? (picked as TraitData | null) : null;
  const ownedForPicked = picked ? entries.filter((entry) => entry.talentId === picked.id) : [];
  const behaviour = talentData && useTalentBehaviours ? getTalentBehaviour(talentData) : null;
  const isNumeric = talentData?.specialisationMin !== undefined;
  const choiceOptions: readonly PickerOption[] = talentData
    ? useTalentBehaviours
      ? (() => {
          const values = getAvailableTalentChoices(talentData, ownedForPicked);
          if (!career) {
            return unlockedTab && overflowMode
              ? values.filter((value) => !unlockedTab.isUnlocked(talentData.id, value))
              : values;
          }
          return values
            .map((value) => {
              const hybridOption =
                behaviour?.kind === "hybrid"
                  ? behaviour.options.find((option) => option.label === value)
                  : undefined;
              const lookupValue =
                hybridOption && !("value" in hybridOption) ? hybridOption.displayPrefix : value;
              return {
                value,
                label: value,
                cost: getNextTalentCost(
                  career,
                  rank,
                  talentData.id,
                  lookupValue,
                  entries,
                  alternateRanks
                ),
                rankChips: getTalentRankChips(career, talentData.id, lookupValue, alternateRanks),
              };
            })
            .filter((option) => overflowMode || option.cost !== undefined)
            .filter(
              (option) =>
                !(
                  overflowMode &&
                  (unlockedTab?.isUnlocked(talentData.id, option.value) ||
                    (builtInTabs && option.cost !== undefined))
                )
            );
        })()
      : (() => {
          if (!traitData) return [];
          const trait = traitData;
          const atPurchaseLimit =
            (!trait.repeatable && ownedForPicked.length > 0) ||
            (trait.maxPurchases !== undefined && ownedForPicked.length >= trait.maxPurchases);
          if (atPurchaseLimit) return [];
          const base = (trait.specialisationOptions ?? [])
            .filter((option) => {
              if (trait.repeatableSpecialisation) return true;
              const value = typeof option === "string" ? option : option.value;
              return !hasTalentChoice(ownedForPicked, value);
            })
            .map((option) => {
              const value = typeof option === "string" ? option : option.value;
              const label = typeof option === "string" ? option : option.label;
              if (!trait.repeatableSpecialisation) return option;
              const ownedCount = ownedForPicked.filter(
                (entry) =>
                  entry.specialisation?.trim().toLocaleLowerCase() === value.toLocaleLowerCase()
              ).length;
              return { value, label, ownedCount };
            });
          if (!career) return base;
          return base
            .map((option) => {
              const value = typeof option === "string" ? option : option.value;
              const label = typeof option === "string" ? option : option.label;
              const ownedCount =
                typeof option !== "string" && "ownedCount" in option
                  ? option.ownedCount
                  : undefined;
              return {
                value,
                label,
                ...(ownedCount !== undefined ? { ownedCount } : {}),
                cost: getNextTalentCost(career, rank, trait.id, value, entries, alternateRanks),
                rankChips: getTalentRankChips(career, trait.id, value, alternateRanks),
              };
            })
            .filter((option) => overflowMode || option.cost !== undefined)
            .filter((option) => !(builtInTabs && overflowMode && option.cost !== undefined));
        })()
    : [];
  const choicePickerUnavailable = showChoicePicker && picked !== null && choiceOptions.length === 0;
  const composedSpecialisation = detailChoice?.displayPrefix
    ? `${detailChoice.displayPrefix}: ${specialisation.trim()}`
    : specialisation.trim();
  const duplicateChoice =
    composedSpecialisation.length > 0 &&
    !traitData?.repeatableSpecialisation &&
    hasTalentChoice(ownedForPicked, composedSpecialisation);

  const numericValid = () => {
    if (!talentData) return false;
    const value = Number(specialisation.trim());
    if (!Number.isInteger(value)) return false;
    if (talentData.specialisationMin !== undefined && value < talentData.specialisationMin)
      return false;
    if (talentData.specialisationMax !== undefined && value > talentData.specialisationMax)
      return false;
    return true;
  };

  const canAdd =
    !!picked && !duplicateChoice && (isNumeric ? numericValid() : specialisation.trim().length > 0);

  const resetPicked = () => {
    setPicked(null);
    setSpecialisation("");
    setDetailChoice(null);
    setShowChoicePicker(false);
  };

  const returnToChoicePicker = () => {
    setSpecialisation("");
    setDetailChoice(null);
    setShowChoicePicker(true);
  };

  const attemptOverflowAdd = (
    item: AnyListItem,
    itemSpecialisation?: string,
    shouldReturnToChoicePicker = false
  ) => {
    if (!canMakeManualPurchase) return;
    setPendingManualCost({
      talent: item,
      specialisation: itemSpecialisation,
      returnToChoicePicker: shouldReturnToChoicePicker,
    });
    setManualCostInput("");
  };

  const attemptRealAdd = async (
    item: AnyListItem,
    itemSpecialisation?: string,
    shouldReturnToChoicePicker = false
  ) => {
    if (!career) {
      const saved = await onAdd(makeTalentEntry(item as TalentData, itemSpecialisation));
      if (saved === false) return saved;
      if (shouldReturnToChoicePicker) returnToChoicePicker();
      else resetPicked();
      return;
    }
    const purchase = getNextTalentPurchase(
      career,
      rank,
      item.id,
      itemSpecialisation,
      entries,
      alternateRanks
    );
    if (!purchase) return;
    const saved = await onAdd({
      ...makeTalentEntry(item as TalentData, itemSpecialisation),
      xpPurchase: purchase,
    });
    if (saved === false) return saved;
    if (shouldReturnToChoicePicker) returnToChoicePicker();
    else resetPicked();
  };

  const handleSpecAdd = () => {
    if (!talentData || !canAdd) return;
    const shouldReturnToChoicePicker = behaviour?.kind === "hybrid" && detailChoice !== null;
    return (overflowMode ? attemptOverflowAdd : attemptRealAdd)(
      talentData,
      composedSpecialisation,
      shouldReturnToChoicePicker
    );
  };

  const handleChoiceSelect = (value: string) => {
    if (!talentData) return;
    const add = overflowMode ? attemptOverflowAdd : attemptRealAdd;
    if (behaviour?.kind === "hybrid") {
      const option = behaviour.options.find((entry) => entry.label === value);
      if (!option) return;
      if ("value" in option) {
        return add(talentData, option.value, true);
      }
      setDetailChoice({
        detailLabel: option.detailLabel,
        displayPrefix: option.displayPrefix,
      });
      setSpecialisation("");
      setShowChoicePicker(false);
      return;
    }
    return add(talentData, value, true);
  };

  const allIsEmpty = overflowFiltered.length === 0 && filteredCustom.length === 0;
  const allRows = (
    <PickerList>
      {filteredCustom.map((item) => (
        <PickerRow
          key={item.id}
          interactive={editable}
          onClick={() => {
            if (editable) return onSelectCustomItem?.(item);
          }}
        >
          <PickerRowName
            name={item.name}
            status={item.status}
            infoTitle={item.name}
            information={
              item.data.description ? (
                <InfoParagraph>{item.data.description}</InfoParagraph>
              ) : undefined
            }
          />
        </PickerRow>
      ))}
      {overflowFiltered.map((item) => {
        const row = item as TalentData;
        const sources = normaliseSources(item.source as SkillSource | SkillSource[]);
        const faithGroupChip = getFaithTalentGroupChip(row);
        const { usesChoicePicker, usesTextEntry } = talentPickKind(row, useTalentBehaviours);
        const ownedCount = entries.filter((entry) => entry.talentId === item.id).length;
        return (
          <PickerRow
            key={item.id}
            interactive={canMakeManualPurchase}
            opensScreen={usesChoicePicker}
            onClick={() => {
              if (!canMakeManualPurchase) return;
              if (usesChoicePicker) {
                setPicked(item);
                setShowChoicePicker(true);
              } else if (usesTextEntry) {
                setPicked(item);
              } else {
                attemptOverflowAdd(item);
              }
            }}
          >
            <PickerRowName
              name={item.name}
              infoTitle={item.name}
              information={TALENT_DESCRIPTIONS[item.id] ?? TRAIT_DESCRIPTIONS[item.id]}
            />
            <PickerRowChips>
              {sources.map((source) => (
                <Chip key={source} colour={sourceChipColour(source)} className="font-code">
                  {source}
                </Chip>
              ))}
              {faithGroupChip && <Chip colour={faithGroupChip.colour}>{faithGroupChip.label}</Chip>}
              {ownedCount > 0 && <Chip colour="amber">Owned: {ownedCount}</Chip>}
            </PickerRowChips>
            {row.prerequisites && <PickerRowLine label="Prerequisites" value={row.prerequisites} />}
          </PickerRow>
        );
      })}
    </PickerList>
  );

  const unlockedRows = unlockedTab ? unlockedTab.render(query) : null;

  if (pendingManualCost && canMakeManualPurchase) {
    const cost = Number(manualCostInput);
    return (
      <XpCostForm
        title={`Buy ${pendingManualCost.talent.name}`}
        submitLabel={`Buy ${pendingManualCost.talent.name}`}
        cost={manualCostInput}
        onCostChange={(value) => setManualCostInput(sanitizeNonNegativeIntegerInput(value))}
        onClose={() => setPendingManualCost(null)}
        onSubmit={async () => {
          const shouldReturnToChoicePicker = pendingManualCost.returnToChoicePicker === true;
          const saved = await onAdd({
            ...makeTalentEntry(
              pendingManualCost.talent as TalentData,
              pendingManualCost.specialisation,
              cost
            ),
            xpPurchase: makeCurrentRankPurchase(career, rank, cost),
          });
          if (saved === false) return;
          setPendingManualCost(null);
          if (shouldReturnToChoicePicker) returnToChoicePicker();
          else resetPicked();
        }}
      />
    );
  }

  if (showOverflow && ((!picked && !showChoicePicker) || choicePickerUnavailable)) {
    return (
      <PickerModal
        title={modalTitle}
        placeholder="Search…"
        query={query}
        onQueryChange={setQuery}
        onClose={() => (overflowBackCloses ? onClose() : setShowOverflow(false))}
        closeLabel={unlockedTab ? undefined : <ArrowLeft />}
        closeAriaLabel={unlockedTab ? "Close" : "Back"}
        suspended={suspended}
        scrollPositionRef={overflowScrollPositionRef}
        isEmpty={unlockedTab ? false : allIsEmpty}
        fixedHeight={unlockedTab !== undefined}
        filterRow={
          unlockedTab && (
            <SegmentedTabs
              id={UNLOCKED_ALL_TABS_ID}
              ariaLabel="Elite list"
              options={UNLOCKED_ALL_TAB_OPTIONS}
              value={unlockedPane}
              onChange={switchPane}
              className="w-full"
            />
          )
        }
        footer={
          onCustomAction &&
          customActionLabel && (
            <PickerCustomAction onClick={onCustomAction}>{customActionLabel}</PickerCustomAction>
          )
        }
      >
        {unlockedRows ? (
          <div ref={paneRef}>
            <SwipeTabPanel
              groupId={UNLOCKED_ALL_TABS_ID}
              value="unlocked"
              active={unlockedPane === "unlocked"}
              transitionClass={paneTransitionClass}
            >
              {unlockedRows.isEmpty && <PickerEmptyMessage />}
              {unlockedRows.rows}
            </SwipeTabPanel>
            <SwipeTabPanel
              groupId={UNLOCKED_ALL_TABS_ID}
              value="all"
              active={unlockedPane === "all"}
              transitionClass={paneTransitionClass}
            >
              {allIsEmpty && <PickerEmptyMessage />}
              {allRows}
            </SwipeTabPanel>
          </div>
        ) : (
          allRows
        )}
      </PickerModal>
    );
  }

  if (showChoicePicker && talentData && !choicePickerUnavailable) {
    return (
      <OptionPickerScreen
        title={talentData.specialisationLabel ?? "Choice"}
        options={choiceOptions}
        selected=""
        onSelect={handleChoiceSelect}
        onClose={resetPicked}
      />
    );
  }

  if (picked && talentData && !choicePickerUnavailable) {
    return (
      <PickerModal
        title={detailChoice?.detailLabel ?? talentData.specialisationLabel ?? "Specialisation"}
        query=""
        onQueryChange={() => undefined}
        onClose={resetPicked}
        suspended={suspended}
        isEmpty={false}
        hideSearch
        maxWidth="max-w-lg"
        scrollPositionRef={detailScrollPositionRef}
      >
        <PickerBody>
          <div className={uiStackBody}>
            {choiceOptions.length > 0 && !detailChoice ? (
              <PickerField
                id="talent-choice-picker"
                ariaLabel={talentData.specialisationLabel ?? "Choice"}
                placeholder={`${talentData.specialisationLabel ?? "Choice"}…`}
                onClick={() => setShowChoicePicker(true)}
              />
            ) : isNumeric ? (
              <>
                <input
                  type={traitData?.positiveIntegerInput ? "text" : "number"}
                  inputMode="numeric"
                  value={specialisation}
                  onChange={(event) => {
                    const next = event.target.value;
                    if (traitData?.positiveIntegerInput) {
                      setSpecialisation(sanitizePositiveIntegerInput(next));
                    } else if (/^\d*$/.test(next)) {
                      setSpecialisation(next);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && canAdd) handleSpecAdd();
                  }}
                  min={talentData.specialisationMin}
                  max={talentData.specialisationMax}
                  step={1}
                  placeholder={
                    traitData?.specialisationPlaceholder ??
                    talentData.specialisationLabel ??
                    "Value…"
                  }
                  className={editableInputClass(true)}
                  autoComplete="off"
                />
                {!traitData?.hideSpecialisationHelp && (
                  <p className={`text-xs ${uiTextPlaceholder}`}>
                    {talentData.specialisationMax !== undefined
                      ? `Whole number ${talentData.specialisationMin}–${talentData.specialisationMax}.`
                      : `Whole number, ${talentData.specialisationMin} or higher.`}
                  </p>
                )}
              </>
            ) : (
              <input
                type="text"
                value={specialisation}
                onChange={(event) => setSpecialisation(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && canAdd) handleSpecAdd();
                }}
                placeholder={`Enter ${(
                  detailChoice?.detailLabel ??
                  talentData.specialisationLabel ??
                  "specialisation"
                ).toLocaleLowerCase()}…`}
                className={editableInputClass(true)}
                autoComplete="off"
              />
            )}
            {duplicateChoice && (
              <p className={`text-xs lg:text-sm ${uiTextError}`}>That choice is already owned.</p>
            )}
            <Button fullWidth onClick={handleSpecAdd} disabled={!canAdd}>
              Add {picked.name}
            </Button>
          </div>
        </PickerBody>
      </PickerModal>
    );
  }

  const mainList = (
    <PickerList data-testid="talent-picker-card-list">
      {filtered.map((item) => {
        const row = item as TalentData;
        const sources = normaliseSources(item.source as SkillSource | SkillSource[]);
        const faithGroupChip = getFaithTalentGroupChip(row);
        const ownedCount = entries.filter((entry) => entry.talentId === item.id).length;
        const itemBehaviour = useTalentBehaviours ? getTalentBehaviour(row) : null;
        const showsOwnedCount =
          ownedCount > 0 &&
          (itemBehaviour?.kind === "ranked" ||
            itemBehaviour?.kind === "fixed-repeatable" ||
            itemBehaviour?.kind === "hybrid" ||
            itemBehaviour?.kind === "repeatable-free-text" ||
            itemBehaviour?.kind === "psychic-purchase" ||
            (!useTalentBehaviours && row.repeatable === true) ||
            (itemBehaviour?.kind === "ordinary" && row.repeatable === true));
        const ownedLabel = showsOwnedCount
          ? itemBehaviour?.kind === "ranked" && itemBehaviour.maxPurchases !== undefined
            ? `Owned: ${ownedCount}/${itemBehaviour.maxPurchases}`
            : `Owned: ${ownedCount}`
          : null;
        const { usesChoicePicker, usesTextEntry } = talentPickKind(row, useTalentBehaviours);
        const cost =
          career && !usesChoicePicker && !usesTextEntry
            ? getNextTalentCost(career, rank, item.id, undefined, entries, alternateRanks)
            : undefined;
        const slotCounts =
          career && !usesChoicePicker && !usesTextEntry
            ? getRemainingTalentSlots(career, rank, item.id, undefined, entries, alternateRanks)
            : [];
        const slotsLeft = slotCounts.reduce((total, slot) => total + slot.count, 0);
        const rankChips =
          career && !usesChoicePicker && !usesTextEntry
            ? getTalentRankChips(career, item.id, undefined)
            : undefined;
        return (
          <PickerRow
            key={item.id}
            interactive={editable}
            opensScreen={usesChoicePicker}
            onClick={() => {
              if (!editable) return;
              const itemTalent = item as TalentData;
              if (usesChoicePicker) {
                setPicked(item);
                setShowChoicePicker(true);
              } else if (usesTextEntry) {
                setPicked(item);
              } else {
                return attemptRealAdd(itemTalent);
              }
            }}
          >
            <PickerRowName
              name={item.name}
              infoTitle={item.name}
              information={TALENT_DESCRIPTIONS[item.id] ?? TRAIT_DESCRIPTIONS[item.id]}
            />
            <PickerRowChips>
              {sources.map((source) => (
                <Chip key={source} colour={sourceChipColour(source)} className="font-code">
                  {source}
                </Chip>
              ))}
              {faithGroupChip && <Chip colour={faithGroupChip.colour}>{faithGroupChip.label}</Chip>}
              {ownedLabel && <Chip colour="amber">{ownedLabel}</Chip>}
              {slotsLeft > 1
                ? slotCounts.map((slot) => (
                    <Chip key={slot.cost} colour="amber">
                      {slot.cost} XP: {slot.count} left
                    </Chip>
                  ))
                : cost !== undefined && <Chip colour="amber">{cost} XP</Chip>}
            </PickerRowChips>
            {rankChips && rankChips.length > 0 && (
              <PickerRowChips>
                {rankChips.map((rankName) => (
                  <Chip key={rankName} colour="fuchsia" className="font-code">
                    {rankName}
                  </Chip>
                ))}
              </PickerRowChips>
            )}
            {row.prerequisites && <PickerRowLine label="Prerequisites" value={row.prerequisites} />}
          </PickerRow>
        );
      })}
    </PickerList>
  );

  return (
    <PickerModal
      title={modalTitle}
      placeholder="Search…"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      suspended={suspended}
      scrollPositionRef={listScrollPositionRef}
      isEmpty={builtInTabs ? false : filtered.length === 0}
      fixedHeight={builtInTabs}
      filterRow={
        builtInTabs ? (
          <SegmentedTabs
            id={UNLOCKED_ALL_TABS_ID}
            ariaLabel="Unlocked and All lists"
            options={UNLOCKED_ALL_TAB_OPTIONS}
            value={unlockedPane}
            onChange={switchPane}
            className="w-full"
          />
        ) : undefined
      }
      footer={
        onCustomAction &&
        customActionLabel && (
          <PickerCustomAction onClick={onCustomAction}>{customActionLabel}</PickerCustomAction>
        )
      }
    >
      {builtInTabs ? (
        <div ref={paneRef}>
          <SwipeTabPanel
            groupId={UNLOCKED_ALL_TABS_ID}
            value="unlocked"
            active={unlockedPane === "unlocked"}
            transitionClass={paneTransitionClass}
          >
            {filtered.length === 0 && <PickerEmptyMessage />}
            {mainList}
          </SwipeTabPanel>
          <SwipeTabPanel
            groupId={UNLOCKED_ALL_TABS_ID}
            value="all"
            active={unlockedPane === "all"}
            transitionClass={paneTransitionClass}
          >
            {allIsEmpty && <PickerEmptyMessage />}
            {allRows}
          </SwipeTabPanel>
        </div>
      ) : (
        mainList
      )}
    </PickerModal>
  );
}
