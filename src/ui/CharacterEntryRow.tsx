import type { ReactNode } from "react";
import { colourNoticeAmber } from "./styles/colourTokens";
import {
  uiInactiveItem,
  uiInfoModalWrapper,
  uiItemName,
  uiNoticeBox,
  uiRoundedDividedSurface,
  uiOverlayPeerHoverText,
  uiSplitRow,
  uiStackField,
  uiSplitRowTop,
  uiInlineRowEnd,
  uiCardHeaderPadding,
} from "./styles/editableStyles";
import { uiLayerLocal } from "./styles/layerStyles";
import { uiTextSizeBody } from "./styles/textSizeStyles";
import { uiSpaceBeside } from "./styles/marginStyles";
import { uiGapPair } from "./styles/gapStyles";

interface CharacterEntryRowContentProps {
  name: ReactNode;
  badge?: ReactNode;
  info?: ReactNode;
  leading?: ReactNode;
  beforeMetadata?: ReactNode;
  metadata?: ReactNode;
  afterMetadata?: ReactNode;
  actions?: ReactNode;
  removeAction?: ReactNode;
  /** Centres the trailing actions against the row and places Remove after the other actions. */
  centreActions?: boolean;
  expandControl?: ReactNode;
  children?: ReactNode;
  nameClassName?: string;
  interactive?: boolean;
}

interface CharacterEntryRowProps extends CharacterEntryRowContentProps {
  tone?: "default" | "archeotech";
  inactive?: boolean;
}

/** Shared internal layout for flat rows and interactive card headers. */
export function CharacterEntryRowContent({
  name,
  badge,
  info,
  leading,
  beforeMetadata,
  metadata,
  afterMetadata,
  actions,
  removeAction,
  centreActions = false,
  expandControl,
  children,
  nameClassName = uiItemName,
  interactive = false,
}: CharacterEntryRowContentProps) {
  return (
    <div
      className={`w-full ${interactive ? `${uiSplitRow} relative ${uiLayerLocal} pointer-events-none ${uiOverlayPeerHoverText}` : uiSplitRowTop}`}
    >
      {leading && <div className="shrink-0">{leading}</div>}
      <div className={`min-w-0 flex-1 ${uiStackField}`}>
        <div className={`flex min-w-0 items-center ${uiGapPair}`}>
          <div className={`${nameClassName} break-words`}>{name}</div>
          {badge}
          {info && (
            <span
              className={`${uiInfoModalWrapper} ${interactive ? `relative ${uiLayerLocal} pointer-events-auto` : ""}`}
            >
              {info}
            </span>
          )}
        </div>
        {beforeMetadata}
        {metadata}
        {afterMetadata}
        {children}
      </div>
      {(removeAction || actions || expandControl) && (
        <div className={`${uiInlineRowEnd} shrink-0 ${centreActions ? "self-center" : "flex-wrap"}`}>
          {centreActions && actions}
          {removeAction && (
            <div
              className={interactive ? `relative ${uiLayerLocal} pointer-events-auto` : undefined}
            >
              {removeAction}
            </div>
          )}
          {!centreActions && actions}
          {expandControl && <div className={uiSpaceBeside}>{expandControl}</div>}
        </div>
      )}
    </div>
  );
}

/** Shared presentation for one owned entry on a character sheet. */
export function CharacterEntryRow({
  name,
  badge,
  info,
  leading,
  tone = "default",
  inactive = false,
  beforeMetadata,
  metadata,
  afterMetadata,
  actions,
  removeAction,
  centreActions,
  expandControl,
  children,
  nameClassName,
  interactive,
}: CharacterEntryRowProps) {
  const containerClass =
    tone === "archeotech"
      ? `${uiNoticeBox} ${colourNoticeAmber} ${uiCardHeaderPadding}`
      : `${uiRoundedDividedSurface} ${uiCardHeaderPadding}`;

  return (
    <div className={`${containerClass} ${inactive ? uiInactiveItem : ""} ${uiTextSizeBody}`}>
      <CharacterEntryRowContent
        name={name}
        badge={badge}
        info={info}
        leading={leading}
        beforeMetadata={beforeMetadata}
        metadata={metadata}
        afterMetadata={afterMetadata}
        actions={actions}
        removeAction={removeAction}
        centreActions={centreActions}
        expandControl={expandControl}
        nameClassName={nameClassName}
        interactive={interactive}
      >
        {children}
      </CharacterEntryRowContent>
    </div>
  );
}
