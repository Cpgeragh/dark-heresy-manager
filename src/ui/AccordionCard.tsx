// src/ui/AccordionCard.tsx

import { useContext, type MouseEvent, type ReactNode } from "react";
import { CardOverlayButton } from "./buttons/CardOverlayButton";
import { ExpandButton } from "./buttons/ExpandButton";
import { CharacterEntryRowContent } from "./CharacterEntryRow";
import { DividedListRow } from "./DividedList";
import { PickerListContext } from "./pickers/PickerListContext";
import { ExpandChevron } from "./icons/ExpandChevron";
import { ArrowRight } from "./icons/PickerArrows";
import { uiCardTapHeader } from "./styles/buttonStyles";
import {
  colourNoticeAmber,
  colourNoticePink,
  colourNoticeRed,
  colourPickerSelected,
} from "./styles/colourTokens";
import {
  uiCardHeaderPadding,
  uiInactiveItem,
  uiNoticeBox,
  uiOverlayItemNameHover,
  uiSectionShell,
  uiSpinner,
  uiStackSection,
  uiCardBodyPadding,
  uiDividerTopSkipFirst,
} from "./styles/editableStyles";
import { uiLayerLocal } from "./styles/layerStyles";
import { usePendingClick } from "./usePendingClick";
import { uiIconSize } from "./styles/iconStyles";

const CARD_SHELL = {
  default: uiSectionShell,
  amber: `${uiNoticeBox} ${colourNoticeAmber}`,
  pink: `${uiNoticeBox} ${colourNoticePink}`,
  red: `${uiNoticeBox} ${colourNoticeRed}`,
  /** A row inside another card: a thin line above it in place of a box of its own. */
  row: uiDividerTopSkipFirst,
} as const;

interface AccordionCardProps {
  name: ReactNode;
  /** Plain text for the accessible name, read as "Expand <label> details". */
  label: string;
  expanded: boolean;
  onToggle: () => void;
  tone?: keyof typeof CARD_SHELL;
  /** Dims the card, for an entry that is not worn, installed or active. */
  inactive?: boolean;
  badge?: ReactNode;
  info?: ReactNode;
  metadata?: ReactNode;
  removeAction?: ReactNode;
  actions?: ReactNode;
  /** In a picker a tap on the card chooses it, and the chevron button expands it. */
  onSelect?: () => unknown;
  selectLabel?: string;
  /** Shows the body with no overlay button and no chevron. */
  forceExpanded?: boolean;
  /**
   * A card with nothing to open, drawn in a picker: the whole card chooses, there is no chevron, and
   * its body is always shown. With no `onSelect` it only displays.
   */
  flat?: boolean;
  /** A chosen or not chosen card of a pick-one list, shown highlighted when chosen. */
  selected?: boolean;
  /** Choosing the flat card opens another screen, so it shows the forward arrow. */
  opensScreen?: boolean;
  /** A flat card that cannot be chosen right now, shown dimmed. */
  disabled?: boolean;
  bodyId?: string;
  /** A callback defers detail construction until open; keep hooks in the parent card. */
  children?: ReactNode | (() => ReactNode);
}

/** The one expandable card: a tappable header holding the shared entry row, and a body beneath it. */
export function AccordionCard({
  name,
  label,
  expanded,
  onToggle,
  tone = "default",
  inactive = false,
  badge,
  info,
  metadata,
  removeAction,
  actions,
  onSelect,
  selectLabel,
  forceExpanded = false,
  flat = false,
  selected,
  opensScreen = false,
  disabled = false,
  bodyId,
  children,
}: AccordionCardProps) {
  const inPickerList = useContext(PickerListContext);
  const pickerRow = tone === "default" && (flat || inPickerList);
  const toggleLabel = `${expanded ? "Collapse" : "Expand"} ${label} details`;
  const open = expanded || forceExpanded || flat;
  const tappable = flat ? Boolean(onSelect) && !disabled : !forceExpanded;
  const { pending: selecting, handleClick: handleSelect } = usePendingClick(
    onSelect ? (_event: MouseEvent<HTMLButtonElement>) => onSelect() : undefined
  );
  const dimmed = inactive || (flat && disabled);

  const expandControl = flat ? (
    selecting ? (
      <span
        className={`${uiSpinner} relative ${uiLayerLocal} ${uiIconSize.px16}`}
        aria-hidden="true"
      />
    ) : opensScreen ? (
      <ArrowRight />
    ) : undefined
  ) : forceExpanded ? undefined : onSelect ? (
    selecting ? (
      <span
        className={`${uiSpinner} relative ${uiLayerLocal} ${uiIconSize.px16}`}
        aria-hidden="true"
      />
    ) : (
      <ExpandButton expanded={expanded} label={toggleLabel} onClick={onToggle} />
    )
  ) : (
    <ExpandChevron expanded={expanded} />
  );

  const bodyBesideActions =
    (flat || forceExpanded) && Boolean(removeAction || actions || expandControl);
  const body =
    open && children ? (
      <div
        id={bodyId}
        className={`${uiStackSection} ${bodyBesideActions ? "pointer-events-auto pt-2 lg:pt-3" : uiCardBodyPadding}`}
      >
        {typeof children === "function" ? children() : children}
      </div>
    ) : null;

  const className = `overflow-hidden${dimmed ? ` ${uiInactiveItem}` : ""}${
    selected ? ` ${colourPickerSelected}` : ""
  }`;

  const contents = (
    <PickerListContext.Provider value={false}>
      <div className={`${tappable ? uiCardTapHeader : ""} relative w-full ${uiCardHeaderPadding}`}>
        {tappable && (
          <CardOverlayButton
            label={onSelect ? (selectLabel ?? `Select ${label}`) : toggleLabel}
            expanded={flat || onSelect ? undefined : expanded}
            aria-pressed={selected}
            pending={selecting}
            aria-controls={bodyId}
            onClick={onSelect ? handleSelect : onToggle}
          />
        )}
        <CharacterEntryRowContent
          interactive
          name={name}
          nameClassName={uiOverlayItemNameHover}
          badge={badge}
          info={info}
          metadata={metadata}
          removeAction={removeAction}
          actions={actions}
          expandControl={expandControl}
        >
          {bodyBesideActions ? body : null}
        </CharacterEntryRowContent>
      </div>
      {bodyBesideActions ? null : body}
    </PickerListContext.Provider>
  );

  return pickerRow ? (
    <DividedListRow padded={false} className={className}>
      {contents}
    </DividedListRow>
  ) : (
    <div className={`${CARD_SHELL[tone]} ${className}`}>{contents}</div>
  );
}
