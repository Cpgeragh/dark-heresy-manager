// src/ui/pickers/PickerModal.tsx
// Shared reference-picker layout: header, search input, scrollable list, and footer.

import { useLayoutEffect, useRef } from "react";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import {
  uiChipRow,
  uiDividerTop,
  uiInlineRow,
  uiPanelEdgePadding,
  uiTextPlaceholder,
  uiStackBody,
} from "../styles/editableStyles";
import { DividedList } from "../DividedList";
import { PickerListContext } from "./PickerListContext";
import { ModalHeader } from "../modals/ModalHeader";
import { ModalShell } from "../modals/ModalShell";
import {
  uiDisabledControl,
  uiFocusRing,
  uiPressFeedback,
  uiButtonSizes,
} from "../styles/buttonStyles";
import { recordComponentRender } from "../../performance/performanceMetrics";
import { CHARACTER_SAVE_JOBS } from "../../context/wakeJobs";
import { useWakeServer } from "../../context/useServerWake";
import { colourPickerCustomAction } from "../styles/colourTokens";
import { uiCorner } from "../styles/shapeStyles";
import { uiWidthLarge } from "../styles/widthStyles";
import { uiTextSizeBody } from "../styles/textSizeStyles";
import { uiWeightBold } from "../styles/typographyStyles";
import {
  uiPanelBodyPadding,
  uiMessageBlock,
  uiPageGutter,
  uiCompactPickerListPadding,
  uiPickerListPadding,
  uiPopupHeaderLineGap,
} from "../styles/paddingStyles";

import { uiPopupMaxHeight, uiPopupFixedHeight } from "../styles/sizeStyles";
import { uiBorderLine } from "../styles/borderStyles";
import { fieldControlClass } from "../styles/fieldStyles";
export function PickerBody({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`${uiPanelBodyPadding} ${uiStackBody} ${className}`.trim()} {...props} />;
}

/** The padded stack that holds a picker's rows. */
export function PickerList({
  className = "",
  compact = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & { compact?: boolean }) {
  const padding = compact ? uiCompactPickerListPadding : uiPickerListPadding;
  return (
    <PickerListContext.Provider value>
      <DividedList followsHeading={false} className={`${padding} ${className}`.trim()} {...props} />
    </PickerListContext.Provider>
  );
}

/** The message a picker shows in place of its rows when nothing matches. */
export function PickerEmptyMessage({ children = "No matches." }: { children?: ReactNode }) {
  return (
    <p
      className={`${uiMessageBlock} ${uiPageGutter} ${uiTextSizeBody} ${uiTextPlaceholder} text-center`}
    >
      {children}
    </p>
  );
}

const pickerFixedHeight = uiPopupFixedHeight;

function PickerDivider() {
  return (
    <div className={uiPageGutter} aria-hidden="true">
      <div className={uiDividerTop} />
    </div>
  );
}

export type PickerCustomActionProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function PickerCustomAction({
  children,
  className = "",
  type = "button",
  ...props
}: PickerCustomActionProps) {
  return (
    <button
      type={type}
      className={`group ${uiInlineRow} w-full justify-center ${uiCorner} ${uiBorderLine} ${colourPickerCustomAction} ${uiButtonSizes.md} transition ${uiDisabledControl} ${uiPressFeedback(!props.disabled)} ${uiFocusRing} ${className}`.trim()}
      {...props}
    >
      <span className={uiWeightBold} style={{ WebkitTextStroke: "0.35px currentColor" }}>
        {children}
      </span>
    </button>
  );
}

interface Props {
  title: string;
  headerTitle?: ReactNode;
  /** Mandatory flows can use the same shell without offering backdrop, Escape or header dismissal. */
  dismissible?: boolean;
  placeholder?: string;
  query: string;
  onQueryChange: (q: string) => void;
  onClose: () => void;
  /** True when the filtered list is empty: renders the empty-state message. */
  isEmpty: boolean;
  emptyMessage?: string;
  /** Show the shared Back button when returning from a nested picker step. */
  backNavigation?: boolean;
  /**
   * When true the search input row is hidden.
   * Use for a second "form" step that replaces the search list.
   */
  hideSearch?: boolean;
  /**
   * Optional row rendered between the search input and the list.
   * Use for discipline/category filter chips (e.g. PsychicTab).
   */
  filterRow?: ReactNode;
  /**
   * Optional footer rendered below the list.
   * Use for "Add Custom …" buttons or specialisation confirm forms.
   */
  footer?: ReactNode;
  /** Replaces the footer's own padding, for a compact pop-up with room above and below its buttons. */
  footerClassName?: string;
  /** Override the container max-height. Defaults to the shared pop-up height. */
  maxHeight?: string;
  /** Keeps the pop-up the same height on every tab, so switching tabs never resizes it. */
  fixedHeight?: boolean;
  /** Override the container max-width. Defaults to the wider picker-list width. */
  maxWidth?: string;
  /** Optional form-lifetime scroll position used when a sub-picker temporarily replaces this modal. */
  scrollPositionRef?: { current: number };
  /** Keep the picker mounted without displaying its dialog or backdrop. */
  suspended?: boolean;
  /** The list rows. */
  children: ReactNode;
}

/**
 * Modal shell for all searchable reference pickers.
 * Callers keep their own query state and filtering logic;
 * this component owns the backdrop, header, search box, empty state, and list frame.
 */
export function PickerModal({
  title,
  headerTitle,
  dismissible = true,
  placeholder = "Search…",
  query,
  onQueryChange,
  onClose,
  isEmpty,
  emptyMessage = "No matches.",
  backNavigation = false,
  hideSearch = false,
  filterRow,
  footer,
  footerClassName = "",
  maxHeight = uiPopupMaxHeight,
  fixedHeight = false,
  maxWidth = uiWidthLarge,
  scrollPositionRef,
  suspended = false,
  children,
}: Props) {
  recordComponentRender("PickerModal");
  useWakeServer(CHARACTER_SAVE_JOBS);
  const listRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (listRef.current && scrollPositionRef) {
      listRef.current.scrollTop = scrollPositionRef.current;
    }
  }, [scrollPositionRef]);

  return (
    <ModalShell
      ariaLabel={title}
      onClose={onClose}
      closeOnBackdrop={dismissible}
      closeOnEscape={dismissible}
      suspended={suspended}
      viewportAware
      className={`min-h-0 ${maxWidth} flex flex-col overflow-hidden ${maxHeight}${
        fixedHeight ? ` ${pickerFixedHeight}` : ""
      }`}
    >
      <ModalHeader
        title={headerTitle ?? title}
        onBack={dismissible && backNavigation ? onClose : undefined}
        onClose={dismissible && !backNavigation ? onClose : undefined}
      />

      {/* Search */}
      {!hideSearch && (
        <>
          {/* ModalHeader supplies the matching gap above the field. */}
          <div className={`${uiPageGutter} ${uiPopupHeaderLineGap}`}>
            <input
              type="search"
              name="picker-search"
              placeholder={placeholder}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className={`block ${fieldControlClass({ editable: true, softOutline: true })}`}
            />
          </div>
          <PickerDivider />
        </>
      )}

      {/* Optional filter row (e.g. discipline chips) */}
      {filterRow && (
        <>
          <div className={`${uiPanelEdgePadding} ${uiChipRow} justify-center`}>{filterRow}</div>
          <PickerDivider />
        </>
      )}

      {/* Scrollable list */}
      <div
        ref={listRef}
        onScroll={
          scrollPositionRef
            ? (event) => {
                scrollPositionRef.current = event.currentTarget.scrollTop;
              }
            : undefined
        }
        className="min-h-0 overflow-y-auto flex-1"
      >
        {isEmpty && <PickerEmptyMessage>{emptyMessage}</PickerEmptyMessage>}
        {children}
      </div>

      {/* Optional footer (e.g. "Add Custom" button or specialisation form) */}
      {footer && (
        <div>
          <PickerDivider />
          <div className={`${uiPanelEdgePadding} ${footerClassName}`.trim()}>{footer}</div>
        </div>
      )}
    </ModalShell>
  );
}
