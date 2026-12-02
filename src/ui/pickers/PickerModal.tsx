// src/ui/pickers/PickerModal.tsx
// Shared reference-picker layout: header, search input, scrollable list, and footer.

import { useLayoutEffect, useRef } from "react";
import type { ButtonHTMLAttributes, HTMLAttributes, MouseEvent, ReactNode } from "react";
import {
  uiChipRow,
  editableInputClass,
  uiInlineRow,
  uiSectionShell,
  uiSpinner,
  uiTextPlaceholder,
  uiStackBody,
  uiStackList,
} from "../styles/editableStyles";
import { ModalHeader } from "../modals/ModalHeader";
import { ModalShell } from "../modals/ModalShell";
import { ArrowRight } from "../icons/PickerArrows";
import {
  uiDisabledControl,
  uiFocusRing,
  uiHoverSurface,
  uiPressFeedback,
} from "../styles/buttonStyles";
import { recordComponentRender } from "../../performance/performanceMetrics";
import { CHARACTER_SAVE_JOBS } from "../../context/wakeJobs";
import { useWakeServer } from "../../context/useServerWake";
import { usePendingClick } from "../usePendingClick";
import {
  colourDivider,
  colourPickerCustomAction,
  colourPickerSelected,
} from "../styles/colourTokens";
import { uiCorner } from "../styles/shapeStyles";
import { uiIconSize } from "../styles/iconStyles";

export function PickerBody({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`p-4 lg:p-5 ${uiStackBody} ${className}`.trim()} {...props} />;
}

/** The padded stack that holds a picker's rows. */
export function PickerList({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`${uiStackList} p-3 lg:p-4 ${className}`.trim()} {...props} />;
}

/** The message a picker shows in place of its rows when nothing matches. */
export function PickerEmptyMessage({ children = "No matches." }: { children?: ReactNode }) {
  return (
    <p className={`p-4 lg:p-5 text-sm lg:text-base ${uiTextPlaceholder} text-center`}>{children}</p>
  );
}

const pickerFixedHeight = "h-[85vh]";

export type PickerRowProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  interactive?: boolean;
  /** A row that is chosen or not chosen; leave it out for a row that simply acts. */
  selected?: boolean;
  /** Content after the row's main content, such as a drill-down arrow. */
  trailing?: ReactNode;
  /** The row opens another screen, so it shows the drill-down arrow. */
  opensScreen?: boolean;
  /** A handler that returns a promise keeps the row busy, with a spinner, until it settles. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
};

export function PickerRow({
  children,
  className = "",
  disabled = false,
  interactive = true,
  onClick,
  selected,
  opensScreen = false,
  trailing,
  tabIndex,
  type = "button",
  ...props
}: PickerRowProps) {
  recordComponentRender("PickerRow");
  const { pending, handleClick } = usePendingClick(onClick);
  const respondsToInput = interactive && !disabled;

  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      aria-pressed={selected}
      onClick={respondsToInput ? handleClick : undefined}
      tabIndex={respondsToInput ? tabIndex : -1}
      className={`relative w-full text-left ${uiSectionShell} p-3 lg:p-4 transition ${
        respondsToInput ? "group" : ""
      } ${selected ? colourPickerSelected : respondsToInput ? uiHoverSurface : ""} ${
        respondsToInput ? "cursor-pointer" : disabled ? "" : "cursor-default"
      } ${uiPressFeedback(respondsToInput)} ${uiFocusRing} ${
        pending ? "cursor-wait" : uiDisabledControl
      } ${className}`.trim()}
      {...props}
    >
      {trailing || opensScreen ? (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">{children}</div>
          {trailing ?? <ArrowRight />}
        </div>
      ) : (
        children
      )}
      {pending && (
        <span
          className={`${uiSpinner} ${uiIconSize.px16} absolute right-4 top-1/2 -translate-y-1/2`}
          aria-hidden="true"
        />
      )}
    </button>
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
      className={`group ${uiInlineRow} w-full justify-center ${uiCorner} border ${colourPickerCustomAction} py-2.5 text-sm transition ${uiDisabledControl} lg:text-base ${uiPressFeedback(!props.disabled)} ${uiFocusRing} ${className}`.trim()}
      {...props}
    >
      <span className="font-bold" style={{ WebkitTextStroke: "0.35px currentColor" }}>
        {children}
      </span>
    </button>
  );
}

interface Props {
  title: string;
  placeholder?: string;
  query: string;
  onQueryChange: (q: string) => void;
  onClose: () => void;
  /** True when the filtered list is empty: renders the empty-state message. */
  isEmpty: boolean;
  emptyMessage?: string;
  /** Content for a non-close header action, such as a two-step modal's back arrow. */
  closeLabel?: ReactNode;
  /** Accessible label for the close/back button. Defaults to "Close". */
  closeAriaLabel?: string;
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
  /** Override the container max-height. Defaults to "max-h-[85vh]". */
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
  placeholder = "Search…",
  query,
  onQueryChange,
  onClose,
  isEmpty,
  emptyMessage = "No matches.",
  closeLabel,
  closeAriaLabel = "Close",
  hideSearch = false,
  filterRow,
  footer,
  maxHeight = "max-h-[85vh]",
  fixedHeight = false,
  maxWidth = "max-w-lg lg:max-w-2xl",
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
      suspended={suspended}
      viewportAware
      className={`min-h-0 ${maxWidth} flex flex-col overflow-hidden ${maxHeight}${
        fixedHeight ? ` ${pickerFixedHeight}` : ""
      }`}
    >
      <ModalHeader
        title={title}
        onClose={onClose}
        action={closeAriaLabel === "Close" ? undefined : closeLabel}
        actionAriaLabel={closeAriaLabel}
      />

      {/* Search */}
      {!hideSearch && (
        <div className={`px-4 lg:px-5 py-2 lg:py-3 border-b ${colourDivider}`}>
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
            className={editableInputClass(true)}
          />
        </div>
      )}

      {/* Optional filter row (e.g. discipline chips) */}
      {filterRow && (
        <div
          className={`px-4 lg:px-5 py-2 lg:py-3 border-b ${colourDivider} ${uiChipRow} justify-center`}
        >
          {filterRow}
        </div>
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
        <div className={`px-4 lg:px-5 py-3 lg:py-4 border-t ${colourDivider}`}>{footer}</div>
      )}
    </ModalShell>
  );
}
