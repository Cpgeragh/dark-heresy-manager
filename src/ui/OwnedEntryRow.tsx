import { useState, type ReactNode } from "react";
import { InfoModal } from "../components/InfoModal";
import type { CustomItemLibraryActionProps } from "../types/CustomItemActions";
import { StatusBadge } from "./chips/StatusBadge";
import { AccordionCard } from "./AccordionCard";
import { CharacterEntryRow } from "./CharacterEntryRow";
import { EntryLines, type EntryLine, type OwnedEntryLines } from "./EntryLines";
import { CustomItemActionButtons } from "./forms/CustomItemActionButtons";
import { RemoveEntryButton, type RemoveEntryExtra } from "./RemoveEntryButton";
import { uiChipRow, uiInlineRow, uiStackField } from "./styles/editableStyles";
import { uiLayerLocal } from "./styles/layerStyles";

export type OwnedEntryKind =
  | "Skill"
  | "Talent"
  | "Trait"
  | "Elite Advance"
  | "Mutation"
  | "Malignancy"
  | "Disorder"
  | "Trauma"
  | "Gear Item"
  | "Consumable"
  | "Drug"
  | "Implant"
  | "Armour Piece"
  | "Force Field"
  | "Archeotech Item";

export type { EntryLine, OwnedEntryLines };

export interface OwnedEntryRemoval {
  kind: OwnedEntryKind;
  onRemove: () => unknown;
  hidden?: boolean;
  blockedMessage?: string;
  extra?: RemoveEntryExtra;
}

interface OwnedEntryRowProps {
  name: string;
  /** The name shown in the row when it differs from `name`, which still serves the information window and the Remove pop-up. */
  displayName?: string;
  editable: boolean;
  /** The content of the information icon, which is always shown. */
  information?: ReactNode;
  informationAs?: "button" | "span";
  badge?: ReactNode;
  /** The chips of the entry; the row draws the one chip row around them. */
  chips?: ReactNode;
  lines?: OwnedEntryLines;
  actions?: ReactNode;
  /** Places Remove after the other actions in a flat row. */
  actionsBeforeRemove?: boolean;
  removal?: OwnedEntryRemoval;
  library?: CustomItemLibraryActionProps;
  inactive?: boolean;
  tone?: "default" | "archeotech";
  /** Extra content below the lines, such as Upgrades or Spare Cells. */
  body?: ReactNode;
  /** Draws the entry as a closed card that opens to show its chips and lines. */
  collapsible?: boolean;
  /** Keeps a collapsible entry open, with no chevron, where every detail must show. */
  forceExpanded?: boolean;
  /** The entry is drawn in a picker: a closed card with no Remove, actions, extra body, library buttons or dimming. */
  preview?: boolean;
  /** In a picker a tap on the header chooses the entry, and the chevron opens the card. */
  onSelect?: () => unknown;
  /** Labelled lines only a picker shows, such as Prerequisites; drawn under the chips and above the usual lines. */
  pickerLines?: ReactNode;
}

/** One owned entry on a character sheet: the same layout for every kind, with only the content changing. */
export function OwnedEntryRow({
  name,
  displayName,
  editable,
  information,
  informationAs,
  badge,
  chips,
  lines,
  actions,
  actionsBeforeRemove,
  removal,
  library,
  inactive,
  tone,
  body,
  collapsible = false,
  forceExpanded = false,
  preview = false,
  onSelect,
  pickerLines,
}: OwnedEntryRowProps) {
  const [expanded, setExpanded] = useState(false);
  const libraryItem = library?.libraryItem;
  const badges = (
    <>
      {libraryItem && <StatusBadge status={libraryItem.status} />}
      {badge}
    </>
  );
  const info = <InfoModal title={name} content={information} as={informationAs} />;
  const chipRow = chips ? (
    <div className={`${uiChipRow} items-center empty:hidden [&>*]:shrink-0`}>{chips}</div>
  ) : undefined;
  const labelledLines = lines ? <EntryLines lines={lines} /> : undefined;
  const removeButton =
    !preview && editable && removal && !removal.hidden ? (
      <RemoveEntryButton
        kind={removal.kind}
        name={name}
        onRemove={removal.onRemove}
        blockedMessage={removal.blockedMessage}
        extra={removal.extra}
      />
    ) : undefined;
  const libraryButtons =
    !preview && library?.libraryItem ? (
      <CustomItemActionButtons
        libraryItem={library.libraryItem}
        isDM={library.isDM ?? false}
        canEditDefinition={library.canEditDefinition ?? false}
        busyAction={library.busyAction}
        onEditDefinition={library.onEditDefinition}
        onPublish={library.onPublish}
        onArchive={library.onArchive}
        onUpdateAllCopies={library.onUpdateAllCopies}
      />
    ) : undefined;

  if (preview && !collapsible) {
    return (
      <AccordionCard
        flat
        name={displayName ?? name}
        label={name}
        expanded={false}
        onToggle={() => undefined}
        onSelect={onSelect}
        tone={tone === "archeotech" ? "amber" : "default"}
        badge={badges}
        info={info}
        metadata={chipRow}
      >
        {pickerLines ? (
          <div className={`${uiStackField} empty:hidden`}>{pickerLines}</div>
        ) : undefined}
      </AccordionCard>
    );
  }

  if (collapsible || preview) {
    return (
      <AccordionCard
        name={displayName ?? name}
        label={name}
        expanded={expanded}
        onToggle={() => setExpanded((current) => !current)}
        forceExpanded={forceExpanded}
        onSelect={onSelect}
        tone={tone === "archeotech" ? "amber" : "default"}
        inactive={preview ? false : inactive}
        badge={badges}
        info={info}
        removeAction={removeButton}
        actions={
          actions && !preview ? (
            <div className={`${uiInlineRow} relative ${uiLayerLocal} pointer-events-auto`}>
              {actions}
            </div>
          ) : undefined
        }
      >
        {chipRow}
        {preview && pickerLines ? (
          <div className={`${uiStackField} empty:hidden`}>{pickerLines}</div>
        ) : undefined}
        <div className={`${uiStackField} empty:hidden`}>{labelledLines}</div>
        {preview ? undefined : body}
        {libraryButtons}
      </AccordionCard>
    );
  }

  return (
    <CharacterEntryRow
      name={displayName ?? name}
      inactive={inactive}
      tone={tone}
      actions={actions}
      actionsBeforeRemove={actionsBeforeRemove}
      badge={badges}
      info={info}
      metadata={chipRow}
      afterMetadata={labelledLines}
      removeAction={removeButton}
    >
      {body}
      {libraryButtons}
    </CharacterEntryRow>
  );
}
