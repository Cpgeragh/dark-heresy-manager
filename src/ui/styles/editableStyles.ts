// src/ui/styles/editableStyles.ts

import {
  colourPeerHoverTextStrong,
  colourAmberPlain,
  colourBorderSurface,
  colourDivider,
  colourDivideList,
  colourFillCard,
  colourFillInset,
  colourFillModalRow,
  colourFillRow,
  colourSpinnerAccent,
  colourSplashRule,
  colourErrorText,
  colourHeadingAccent,
  colourMetadataLabelText,
  colourTextBody,
  colourTextGMNote,
  colourTextPlaceholder,
  colourTextPrimary,
  colourHeadingRule,
} from "./colourTokens";
import { uiAccentBar, uiAccentBarWidth } from "./borderStyles";
import { fieldControlClass, type FieldWidth } from "./fieldStyles";
import { uiCorner } from "./shapeStyles";
import { uiTouchHeight } from "./sizeStyles";
import { uiWidthContent } from "./widthStyles";
import {
  uiTextSizeBody,
  uiTextSizeHeading,
  uiTextSizeLarge,
  uiTextSizeModalTitle,
  uiTextSizeNumber,
  uiTextSizeSmall,
  uiTextSizeTiny,
  uiTextSizeToolbarTitle,
} from "./textSizeStyles";
import {
  uiCapsLabel,
  uiFontHeading,
  uiLineName,
  uiLineParagraph,
  uiSlashedZero,
  uiWeightBold,
  uiWeightMedium,
  uiWeightStrong,
} from "./typographyStyles";
import { uiPageGutter, uiPanelBodyPaddingTop } from "./paddingStyles";

/**
 * Shared UI styles and tokens.
 *
 * - editableInputClass / editableTextareaClass:
 *   reflect an editable decision already made elsewhere.
 * - uiSection / uiCell / uiCellLabel etc.:
 *   shared layout tokens used across tab components.
 *
 * IMPORTANT: These helpers do NOT decide permissions.
 * They only reflect a decision already made elsewhere.
 */

export function editableInputClass(isEditable: boolean, width?: FieldWidth, invalid = false) {
  return fieldControlClass({ editable: isEditable, width, invalid });
}

/** The larger text box, such as the chat message box, with no width unless one is named. */
export function editableInputLargeClass(isEditable: boolean, width?: FieldWidth) {
  return fieldControlClass({ editable: isEditable, size: "large", width });
}

/** The big centred number box for a total, such as total Wounds. */
export function editableTotalClass() {
  return fieldControlClass({ editable: true, size: "total" });
}

export function editableTextareaClass(isEditable: boolean) {
  return fieldControlClass({ editable: isEditable, size: "multiline" });
}

// ─── Shared UI tokens ─────────────────────────────────────────────────────────
// Use these instead of hardcoding the same Tailwind strings across components.

const uiSectionHeaderPadding = "pl-2";

/** The red capitals of a section heading, without its bar. */
export const uiSectionHeaderText = `${uiTextSizeSmall} ${uiFontHeading} ${uiWeightStrong} uppercase tracking-widest ${colourHeadingAccent}`;

/** Red-accented label at the start of a section. */
export const uiSectionHeader = `${uiAccentBar} ${uiSectionHeaderPadding} ${uiSectionHeaderText}`;

/** Aligns content with the section heading text, including the space taken by the accent bar. */
export const uiSectionHeaderContentInset = `${uiAccentBarWidth} border-transparent ${uiSectionHeaderPadding}`;

/** Standard card shell: bright border and semi-transparent background, without padding. */
export const uiSectionShell = `${uiCorner} border ${colourBorderSurface} ${colourFillCard}`;

/** The padding of a card header, shared by every card that is tapped to open, expand or choose. */
export const uiCardHeaderPadding = "p-3 lg:p-4";

/** The padding of the body of a card, under its header: the same sides and bottom as the header padding. */
export const uiCardBodyPadding = "px-3 pb-3 lg:px-4 lg:pb-4";

/** The padding of a bar that marks the edge of a window, drawer or panel: a title bar, a search or filter row, or a footer. */
export const uiPanelEdgePadding = "px-4 py-3 lg:px-5 lg:py-4";

/** Grey line along the top edge of an element, with no padding under it. */
export const uiDividerTop = `border-t ${colourDivider}`;

/** Grey line along the top edge of each row of a list, with none above the first row. */
export const uiDividerTopSkipFirst = `${uiDividerTop} first:border-t-0`;

/** Grey line along the bottom edge of an element, with no padding above it. */
export const uiDividerBottom = `border-b ${colourDivider}`;

/** Grey line along the left edge of an element, with no padding beside it. */
export const uiDividerLeft = `border-l ${colourDivider}`;

/** Grey line above a section inside a card, with the standard gap under it before the section's content. */
export const uiDividerSection = `${uiDividerTop} pt-2`;

/** Grey line under a section or a bar, with the standard gap above it after the section's content. */
export const uiDividerSectionEnd = `${uiDividerBottom} pb-2`;

/** Grey line above a part of a card, with the card padding under it. */
export const uiCardPartDivider = `${uiDividerTop} pt-3 lg:pt-4`;

/** Items standing side by side, kept apart by a thin upright line instead of a box each. */
export const uiLinedCell = `${uiDividerLeft} first:border-l-0`;

/** A section heading with its running line, and any button after it. */
export const uiRuledHeadingRow = "flex items-center gap-3";

/** The dark red line that runs on from a section heading. */
export const uiHeadingRule = `flex-1 border-t ${colourHeadingRule}`;

/** Items stacked in a list, kept apart by a thin line instead of a box each. */
export const uiLinedRow = `${uiDividerTopSkipFirst} py-2 first:pt-0`;

/** The brighter line, with room under it, that parts one section of a card from the one above. */
export const uiSectionBreak = `border-t ${colourBorderSurface} pt-3`;

/** A list whose entries are separated by a thin grey line instead of each having its own box. */
export const uiDividedList = `divide-y ${colourDivideList}`;

/** The surface of a filled row, including its darker or modal-specific colour. */
export const uiRoundedDividedSurface = `relative shrink-0 ${uiCorner} ${colourFillRow} ${colourFillModalRow}`;

/** A filled row with rounded edges and consistent padding. */
export const uiRoundedDividedEntry = `${uiRoundedDividedSurface} px-3 py-2`;

/** A list of filled rows, kept apart by a small gap. */
export const uiDividedRowList = "flex flex-col gap-1.5 lg:gap-2";

/** The gap between a section heading and what follows it, overriding the stack gap of the section. */
export const uiAfterHeadingGap = "!mt-section-gap";

/** The same gap as top padding, for a list inside a pop-up body. */
export const uiAfterHeadingPadding = "!pt-section-gap";

/** The gap between the sections of a page that shows its name in the top bar. */
export const uiStackPageShell = "space-y-section-gap";

/** Use a smaller top inset when the visible page has a secondary toolbar. */
export const uiMainPadding = `${uiPageGutter} pb-6 pt-page-gap has-[[data-title-toolbar]:not([hidden]_*)]:pt-3.5`;

/** The gap between a row of tabs and the page content under it. */
export const uiBelowTabsGap = "mt-page-gap";

/** The list inside a Manage window: it scrolls and keeps the gap under the window title. */
export const uiManageList = `min-h-0 flex-1 overflow-y-auto ${uiPageGutter} pb-4 lg:pb-5 ${uiPanelBodyPaddingTop}`;

/** A list that scrolls inside its section once it grows taller than 16rem. */
export const uiScrollingList = "max-h-64 overflow-y-auto pr-1";

/** The least height of a row that is also a tap target. */
export const uiRowMinHeight = "min-h-12";

/** The least size of a button that is easy to tap. */
export const uiTouchTarget = `${uiTouchHeight} min-w-11`;

/** One value in a box that is split by thin lines into side by side values. */
export const uiSplitCell = "flex flex-col p-2 text-center lg:p-3";

/** Two values side by side, split by a line. */
export const uiTwoSplitCells = [uiSplitCell, `${uiSplitCell} ${uiDividerLeft}`] as const;

/** Four values: two by two on a narrow screen, and four across from the small breakpoint up. */
export const uiFourSplitCells = [
  uiSplitCell,
  `${uiSplitCell} ${uiDividerLeft}`,
  `${uiSplitCell} ${uiDividerTop} sm:border-l sm:border-t-0`,
  `${uiSplitCell} ${uiDividerLeft} ${uiDividerTop} sm:border-t-0`,
] as const;

/** Standard padded section card. */
export const uiSection = `${uiSectionShell} ${uiCardHeaderPadding}`;

export const uiCell = `${uiCorner} border ${colourBorderSurface} ${colourFillCard}`;

/** Wrapping row of compact chips or chip-shaped controls. */
export const uiChipRow = "flex flex-wrap gap-1.5";

/** Inline row whose contents are vertically centred. */
export const uiInlineRow = "flex items-center gap-2";

/** Inline row with its contents split between the two ends. */
export const uiSplitRow = "flex items-center justify-between gap-2";

/** Split row whose left side runs to several lines, so its right side stays at the top. */
export const uiSplitRowTop = "flex items-start justify-between gap-2";

/**
 * A row of buttons, or of a text box with its button. It moves what does not fit onto a new line,
 * and sets no vertical alignment, so everything on a line is stretched to the same height.
 */
export const uiButtonRow = "flex flex-wrap gap-2";

/** Centred row pushed to the right edge that never wraps, for a top bar, toolbar, card or toast. */
export const uiInlineRowEnd = `${uiInlineRow} justify-end`;

/** Right-hand controls centred against the full content of a flat tile. */
export const uiTileSideActions = `${uiInlineRowEnd} shrink-0 self-center`;

/** The small gap between a form label and the control under it. */
export const uiUnderLabel = "mt-0.5";

/**
 * Three-part row: something on the left, a title or message in the middle, something on the right.
 * The two sides share the leftover room equally, so the middle stays centred whatever they hold,
 * and the middle wraps when space runs out. The caller adds its own gap if it needs one.
 */
export const uiThreePartRow = "grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center";

/** Label column beside a value column, with the baselines of each pair level. */
export const uiLabelValueGrid = "grid min-w-0 grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1";

/** Two-column grid at every width, for form fields or for the buttons of a pop-up or form footer. */
export const uiTwoColumnGrid = "grid grid-cols-2 gap-2";

/** Two-column form grid with extra room between rows to balance the visible space around labels. */
export const uiTwoColumnFieldGrid = "grid grid-cols-2 gap-x-2 gap-y-3";

/** Grid of summary values in a card; the caller sets the column count. */
export const uiSummaryGrid = "grid gap-3";

/** Tracker labels share one column and their values share a fitted column. */
export const uiTrackerValueGrid = "grid grid-cols-[minmax(0,1fr)_fit-content(55%)]";

/** Grid of option buttons; the caller sets the column count. */
export const uiOptionGrid = "grid gap-1.5";

/** Row of three inputs inside a fieldset, such as a damage roll. */
export const uiInputRowGrid = "grid grid-cols-3 gap-2";

/** Grid of compact stat cells; the caller sets the column count. */
export const uiStatGrid = "grid gap-1";

/** Gap and top alignment for sections shown side by side; the caller sets display and column count. */
export const uiSectionColumns = "gap-6 items-start";

/** Sections shown side by side from the wide-screen breakpoint up; the caller sets `lg:grid-cols-N`. */
export const uiDesktopColumns = `${uiSectionColumns} hidden lg:grid`;

/** The grey line down between two columns shown side by side from the wide-screen breakpoint up. */
export const uiDesktopColumnDivider = `lg:self-stretch lg:border-l lg:pl-6 ${colourDivider}`;

/** Keeps side by side columns tall on a short page, so the line between them runs down the screen. */
export const uiDesktopColumnsPageHeight = "min-h-[calc(100vh-12rem)]";

/** Gap between the top-level sections of a tab or page. */
export const uiStackPage = "space-y-6";

/** Gap inside a modal, form, panel or information modal body. */
export const uiStackBody = "space-y-4";

/** Gap between the parts of a card that are separated by a line, matching the card padding. */
export const uiStackCardParts = "space-y-3 lg:space-y-4";

/** Gap between a section heading and its content, and inside an expanded card body. */
export const uiStackSection = "space-y-3";

/** Gap between a tracker degree label and its summary table. */
export const uiStackTrackerSummary = "space-y-2 lg:space-y-1.5";

/** Gap between cards in a list, and inside a bordered detail area of a card. */
export const uiStackList = "space-y-2";

/** Gap between a label and its value or control, and between bullet items. */
export const uiStackField = "space-y-1";

/** A bulleted list, with its items close together. */
export const uiBulletList = `list-disc ${uiStackField} pl-5`;

/** De-emphasised card content that is present but not currently active. */
export const uiInactiveItem = "opacity-60";

/** Adjacent carousel content that is visible only as navigation context. */
export const uiInactivePreview = "pointer-events-none opacity-50";

/** Tinted card shape without a colour: pair with a colourNotice token. */
export const uiNoticeBox = `${uiCorner} border`;

/** Recovery code text: code font, wide tracking, selectable in one tap. */
export const uiCodeText = `${uiSlashedZero} ${uiTextSizeHeading} ${colourTextPrimary} tracking-widest break-all select-all`;

/** Label inside a compact stat cell (tight column grids: Quick View, bonuses, movement). */
export const uiCellLabel = `${uiTextSizeLarge} ${colourMetadataLabelText} ${uiLineName}`;

/** Value inside a compact stat cell, a step smaller than its label. */
export const uiCellValueSm = `${uiTextSizeBody} ${uiWeightStrong} ${colourTextPrimary} ${uiLineName}`;

/** Value inside a standard-width display cell: matches the Stepper value size. */
export const uiCellValue = `${uiTextSizeNumber} ${uiWeightStrong} ${colourTextPrimary}`;

// ─── Shared text tone tokens ─────────────────────────────────────────────────
// Use these to keep real content readable and reserve the dimmest grey for
// placeholders, empty states, and low-priority metadata.

/** Primary readable body text for rules, notes, descriptions, and explanations. */
export const uiTextBody = colourTextBody;

/** Empty-state or placeholder-like text. */
export const uiTextPlaceholder = colourTextPlaceholder;

/** Tiny uppercase label text used beside values. */
export const uiTextLabel = `${uiTextSizeTiny} ${colourMetadataLabelText} ${uiCapsLabel}`;

/** Role label on a campaign plaque, such as Game Master. */
export const uiRoleLabel = `${uiFontHeading} ${uiTextSizeSmall} ${uiWeightStrong} uppercase tracking-widest ${colourMetadataLabelText}`;

/** Name on a campaign plaque. */
export const uiRoleName = `${uiTextSizeHeading} ${colourTextPrimary} break-words`;

/** One campaign plaque: its label above its name, both centred. */
export const uiRolePlaque = "min-w-0 text-center";

/** The row of plaques at the top of the Party page, centred and kept to the content width. */
export const uiPlaqueRow = `mx-auto mb-[22px] lg:mb-[9px] grid ${uiWidthContent}`;

/** Two plaques side by side. */
export const uiPlaqueRowPair = "grid-cols-2 gap-x-5";

/** A lone plaque, only as wide as its text on a wide screen. */
export const uiPlaqueRowSingle = "lg:w-fit";

/** Shared error colour. `uiTextErrorLine` and `uiTextErrorLineBody` add the size. */
export const uiTextError = colourErrorText;
export const uiTextGMNote = colourTextGMNote;

/** Description paragraph inside an info modal, picker detail screen or card body. */
export const uiTextDescription = `${uiTextSizeBody} ${uiTextBody} ${uiLineParagraph}`;

/** Filled box that holds the description on an item detail screen. */
export const uiDescriptionBox = `${uiTextSizeSmall} ${uiTextBody} ${colourFillInset} ${uiCorner} p-3 lg:p-4 ${uiLineParagraph}`;

/** Small supporting line, such as a date, a creator, a count or a helper sentence. */
export const uiTextMeta = `${uiTextSizeSmall} ${colourMetadataLabelText}`;

/** The text block of a campaign row: its name above its supporting lines. */
export const uiCampaignRowTitle = "block min-w-0 flex-1 break-words";

/** The size, weight and line height of a campaign name on a row, with no colour. */
export const uiCampaignRowNameText = `${uiWeightMedium} ${uiLineName} ${uiTextSizeLarge} lg:leading-tight`;

/** The name on a campaign row. */
export const uiCampaignRowName = `block ${uiCampaignRowNameText} ${colourTextPrimary}`;

/** The Inquisitor and Created lines under a campaign row's name. */
export const uiCampaignRowMeta = `mt-0.5 block ${uiTextMeta} ${uiLineName} lg:leading-tight`;
/** Informational note on a page or in a form, in the amber of the app's other notices. */
export const uiTextNotice = `${uiTextSizeSmall} ${colourAmberPlain}`;

/** The same amber note at the body size, for a note that stands as a paragraph on its own. */
export const uiTextNoticeBody = `${uiTextSizeBody} ${colourAmberPlain}`;

/** The same amber note at the large size, for the time shown with a chat or a chat message. */
export const uiTextNoticeLarge = `${uiTextSizeLarge} ${colourAmberPlain}`;

/** An error message under a field or beside a row: the error colour at the small size. */
export const uiTextErrorLine = `${uiTextSizeSmall} ${uiTextError}`;

/** An error message that stands as a paragraph on its own: the error colour at the body size. */
export const uiTextErrorLineBody = `${uiTextSizeBody} ${uiTextError}`;

/** Bold highlighted number inside a sentence, such as the points left before a test. */
export const uiThresholdValue = `${uiTextSizeBody} ${uiWeightBold} ${colourAmberPlain}`;

/**
 * Specialist visual styles stay with the component or token that owns them.
 * Controls need hover, focus, disabled and selected states. Chips and badges
 * use a linked border, fill and text treatment. Mechanical values and warnings
 * use colour to communicate a game state, threshold, reward or danger.
 * Do not replace those styles with a shared text-tone token.
 */

// ─── Shared heading tokens ───────────────────────────────────────────────────

/** Main title shown above a full page of content. */
export const uiPageTitle = `text-center ${uiFontHeading} ${uiTextSizeHeading} ${uiWeightBold} ${colourTextPrimary}`;

const toolbarTitleBase = `px-2 text-center ${uiFontHeading} ${uiWeightBold} ${uiLineName} ${colourHeadingAccent}`;

/** Compact red title used in page toolbars. */
export const uiToolbarTitle = `${toolbarTitleBase} ${uiTextSizeToolbarTitle}`;

/** Red title used in the shared pop-up header. */
export const uiModalToolbarTitle = `${toolbarTitleBase} ${uiTextSizeModalTitle}`;

/** Centred Cinzel title used by modal headers. Size and colour are supplied by the header. */
export const uiModalTitle = `text-center ${uiFontHeading} ${uiWeightBold}`;
export const uiModalTitleAccent = colourHeadingAccent;

/** Plain title used in a side drawer header. */
export const uiDrawerTitle = `${uiWeightStrong} ${colourTextPrimary}`;

/** Cinzel label used for an action row inside a settings-style panel. */
export const uiActionRowLabel = `${uiFontHeading} ${uiTextSizeBody} ${uiWeightStrong} uppercase tracking-wider ${colourTextPrimary}`;

// ─── Form tokens ──────────────────────────────────────────────────────────────

export const uiFormLabel = `${uiTextSizeSmall} ${uiWeightMedium} ${uiCapsLabel} ${colourMetadataLabelText}`;
/** The small hint beside a form label, such as "(optional)". */
export const uiFormLabelHint = `ml-1 normal-case tracking-normal ${colourMetadataLabelText}`;
export const uiInfoModalWrapper = "inline-flex items-center -translate-y-[1.4px]";

/** Small circular loading spinner. Set its size with width and height classes where it is used. */
export const uiSpinner = `rounded-full border-2 ${colourSplashRule} ${colourSpinnerAccent} animate-spin`;
export const uiSubheading = `${uiTextSizeSmall} ${uiWeightStrong} ${colourTextPrimary} ${uiCapsLabel}`;
export const uiItemNameTypography = `${uiTextSizeBody} ${uiWeightMedium}`;
/** Base and hover colour placed on content directly following a CardOverlayButton. */
export const uiOverlayPeerHoverText = `${colourTextPrimary} ${colourPeerHoverTextStrong}`;
export const uiItemName = `${uiItemNameTypography} ${colourTextPrimary}`;
export const uiOverlayItemNameHover = `${uiItemNameTypography} text-inherit`;
/** The title of a card: the same style as an item name. */
export const uiCardTitle = uiItemName;
/** Rule name or section heading inside an info modal. */
export const uiRuleName = `${uiTextSizeBody} ${uiWeightStrong} ${uiCapsLabel} ${colourMetadataLabelText}`;

// ──────────────────────────────────────────────────────────────────────────────
