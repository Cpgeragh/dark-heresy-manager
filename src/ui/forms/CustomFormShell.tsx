import { useId, type ReactNode } from "react";
import { CustomFormFooter } from "./CustomFormFooter";
import type { ButtonVariant } from "../buttons/Button";
import { PickerBody, PickerModal } from "../pickers/PickerModal";
import { usePendingAction } from "../usePendingClick";
import { uiStackBody } from "../styles/editableStyles";
import {
  uiCompactPopupBottomInset,
  uiCompactPopupFooterPadding,
  uiCompactPopupTopPadding,
} from "../styles/paddingStyles";

import { uiPopupMaxHeight } from "../styles/sizeStyles";
interface CustomFormShellProps {
  title: string;
  headerTitle?: ReactNode;
  children: ReactNode;
  canSubmit: boolean;
  submitLabel: string;
  onSubmit: () => unknown;
  submitVariant?: ButtonVariant;
  onClose: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
  dismissible?: boolean;
  saving?: boolean;
  savingLabel?: string;
  /** Keeps the scroll place of a long form while a sub-picker replaces it. */
  scrollPositionRef?: { current: number };
  maxHeight?: string;
  maxWidth?: string;
  bodyClassName?: string;
  /** Keeps the form mounted but hidden while another pop-up stands in front of it. */
  suspended?: boolean;
  /** Switch off for a form where nothing typed is required. */
  showRequiredNote?: boolean;
}

/**
 * Shared pop-up for a form: the window, the scrollable body, Enter to submit and the footer with
 * the Required note, the submit button and Cancel. Custom item forms and the account, campaign
 * and character pop-ups all use it.
 */
export function CustomFormShell({
  title,
  headerTitle,
  children,
  canSubmit,
  submitLabel,
  onSubmit,
  submitVariant,
  onClose,
  onCancel = onClose,
  cancelLabel,
  dismissible = true,
  saving = false,
  savingLabel,
  scrollPositionRef,
  maxHeight = uiPopupMaxHeight,
  maxWidth,
  bodyClassName = "",
  suspended = false,
  showRequiredNote,
}: CustomFormShellProps) {
  const formId = useId();
  const { pending, handleAction } = usePendingAction(onSubmit);
  const busy = saving || pending;

  function submit() {
    if (canSubmit && !busy) handleAction?.();
  }

  return (
    <PickerModal
      title={title}
      headerTitle={headerTitle}
      dismissible={dismissible}
      suspended={suspended}
      scrollPositionRef={scrollPositionRef}
      query=""
      onQueryChange={() => {}}
      onClose={onClose}
      isEmpty={false}
      hideSearch
      footerClassName={uiCompactPopupFooterPadding}
      maxHeight={maxHeight}
      maxWidth={maxWidth}
      footer={
        <CustomFormFooter
          canSubmit={canSubmit}
          submitLabel={submitLabel}
          submitVariant={submitVariant}
          cancelLabel={cancelLabel}
          onSubmit={onSubmit}
          onCancel={onCancel}
          saving={busy}
          savingLabel={savingLabel}
          formId={formId}
          showRequiredNote={showRequiredNote}
        />
      }
    >
      <PickerBody className={`${uiCompactPopupTopPadding} ${bodyClassName}`.trim()}>
        <form
          id={formId}
          className={`${uiStackBody} ${uiCompactPopupBottomInset}`}
          onSubmit={(event) => {
            event.preventDefault();
            if (event.currentTarget.contains(event.target as Node)) submit();
          }}
          onKeyDown={(event) => {
            if (
              event.key !== "Enter" ||
              event.shiftKey ||
              event.nativeEvent.isComposing ||
              !event.currentTarget.contains(event.target as Node) ||
              event.target instanceof HTMLTextAreaElement ||
              // A button with focus takes Enter itself: it is pressed, and the form is not sent.
              event.target instanceof HTMLButtonElement
            ) {
              return;
            }
            event.preventDefault();
            submit();
          }}
        >
          {children}
        </form>
      </PickerBody>
    </PickerModal>
  );
}
