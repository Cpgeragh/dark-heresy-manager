// src/ui/styles/paddingStyles.ts
// The paddings shared by more than one screen. The card paddings (`uiCardHeaderPadding` and
// `uiCardBodyPadding`) and the window edge bar (`uiPanelEdgePadding`) are in editableStyles.ts, and
// the padding of each button size is in `uiButtonSizes` in buttonStyles.ts.

/** The padding inside the body of a pop-up, and inside a card body on the welcome screen. */
export const uiPanelBodyPadding = "p-4 lg:p-5";

/** Extra room under the content of a compact pop-up, which balances the room under its header line. */
export const uiCompactPopupBottomInset = "pb-2.5";

/** The room above and below a message that stands in the middle of an area: an error or an empty list. */
export const uiMessageBlock = "py-10";

/** The indent after a vertical line, such as the quote bar on a career or the divider beside thresholds. */
export const uiLineIndent = "pl-3";

/** The card padding beside an upright line, for the column before it and the column after it. */
export const uiColumnPaddingBeforeLine = "pr-3 lg:pr-4";
export const uiColumnPaddingAfterLine = "pl-3 lg:pl-4";

/** The padding of a small characteristic or movement value box. */
export const uiCompactCellPadding = "py-1 lg:py-1.5 px-0.5 lg:px-1";

/** The padding of one of the three experience totals. */
export const uiSummaryCellPadding = "p-2 sm:p-3 lg:p-4";

/** The extra room above a row of buttons or inputs that sits under a group of fields. */
export const uiRowBelowFields = "pt-1";

/** Adds 4px below a labelled field group before a divider to balance the space above the label text. */
export const uiFieldGroupBeforeDivider = "pb-1";

/** The side inset of each column in the chat window: the messages, the buttons and the input. */
export const uiChatColumnPadding = "px-4";

/** Keeps the conversation centred even when the browser reserves room for a scrollbar. */
export const uiChatScrollbarGutter = "[scrollbar-gutter:stable_both-edges]";

/** The padding of a large text box, and of a chat bubble, which sits beside one. */
export const uiFieldPaddingLarge = "px-3 lg:px-4 py-2 lg:py-2.5";

/** Multiline fields have 12px horizontal and 8px vertical padding at every screen size. */
export const uiMultilineFieldPadding = "px-3 py-2";

/** The side padding of the page, shared by the top bar and the content under it. */
export const uiPageGutter = "px-4 lg:px-6";

/** The picker list aligns with the title divider and keeps room above and below its rows. */
export const uiPickerListPadding = `${uiPageGutter} py-3 lg:py-4`;

/** The padding of a control-sized chip, and of the small boxes that match one. */
export const uiChipControlPadding = "px-2.5 py-1 lg:px-3 lg:py-1.5";

/** The padding of the smallest box that holds a value or a label: the extra small button, the count badge and a stat box. */
export const uiTinyBoxPadding = "px-2 py-0.5";

/** The vertical inset of a list, a container or a short row that has no padding of its own. */
export const uiInsetY = "py-2";

/** The room above and below the label of a tab button: 8px on a phone, 12px from the small screen step up. */
export const uiTabButtonInsetY = "py-2 sm:py-3";

/** The room above the heading of a title bar, on a page and in a pop-up header: 14px. */
export const uiTitleBarTopPadding = "pt-3.5";

/** The room under the heading of a title bar, before its line: 14px. */
export const uiTitleBarBottomPadding = "pb-3.5";

/** The room between a pop-up header's line and the content under it, before the body's own top padding: 18px. */
export const uiPopupHeaderLineGap = "pb-[18px]";

/** The side inset of the text in an information pop-up, which sets it 8px inside each end of the header line. */
export const uiPopupTextInset = "px-2 lg:px-3";

/** The top padding of a pop-up body: the top part of `uiPanelBodyPadding`, for a body that sets its own sides. */
export const uiPanelBodyPaddingTop = "pt-4 lg:pt-5";

/** The top padding of a compact pop-up, a form or the Reveal Code window: with the header line gap it leaves 24px, or 28px on a wide screen. */
export const uiCompactPopupTopPadding = "pt-1.5 lg:pt-2.5";

/** Short option lists match the compact gap below the header line at the bottom of the list. */
export const uiCompactPickerListPadding = `${uiPageGutter} ${uiCompactPopupTopPadding} pb-6 lg:pb-7`;

/** The room above and below the buttons in the footer strip of a compact confirmation pop-up: 24px, or 28px on a wide screen, the same as under its header line. */
export const uiCompactPopupFooterPadding = "py-6 lg:py-7";

/** The padding of a tab button in a bar of one or two tabs. */
export const uiTabButtonPadding = `px-3 lg:px-4 ${uiTabButtonInsetY}`;

/** The padding of a tab button in a bar of three or more tabs, which have less room side to side. */
export const uiTabButtonPaddingCompact = `px-1 ${uiTabButtonInsetY}`;
