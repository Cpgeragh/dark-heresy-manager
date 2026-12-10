import { useId, type ReactNode } from "react";
import { CustomFormFooter } from "./CustomFormFooter";
import { PickerBody, PickerModal } from "../pickers/PickerModal";
import { uiStackBody } from "../styles/editableStyles";
import {
  uiCompactPopupBottomInset,
  uiCompactPopupFooterPadding,
  uiCompactPopupTopPadding,
} from "../styles/paddingStyles";

import { uiPopupMaxHeight } from "../styles/sizeStyles";
interface CustomFormShellProps {
  title: string;
  children: ReactNode;
  canSubmit: boolean;
  submitLabel: string;
  onSubmit: () => void | Promise<void>;
  onClose: () => void;
  onCancel?: () => void;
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
  children,
  canSubmit,
  submitLabel,
  onSubmit,
  onClose,
  onCancel = onClose,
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
  return (
    <PickerModal
      title={title}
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
          onSubmit={onSubmit}
          onCancel={onCancel}
          saving={saving}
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
            if (canSubmit && !saving) void onSubmit();
          }}
          onKeyDown={(event) => {
            if (
              event.key !== "Enter" ||
              event.shiftKey ||
              event.nativeEvent.isComposing ||
              event.target instanceof HTMLTextAreaElement ||
              // A button with focus takes Enter itself: it is pressed, and the form is not sent.
              event.target instanceof HTMLButtonElement
            ) {
              return;
            }
            event.preventDefault();
            if (canSubmit && !saving) void onSubmit();
          }}
        >
          {children}
        </form>
      </PickerBody>
    </PickerModal>
  );
}
