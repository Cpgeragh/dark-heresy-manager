import { useId, type ReactNode } from "react";
import { CustomFormFooter } from "./CustomFormFooter";
import { PickerBody, PickerModal } from "../pickers/PickerModal";
import { uiStackBody } from "../styles/editableStyles";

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
  closeLabel?: ReactNode;
  closeAriaLabel?: string;
  maxHeight?: string;
  maxWidth?: string;
  bodyClassName?: string;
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
  closeLabel,
  closeAriaLabel,
  maxHeight = "max-h-[92vh]",
  maxWidth,
  bodyClassName = "",
}: CustomFormShellProps) {
  const formId = useId();
  return (
    <PickerModal
      title={title}
      closeLabel={closeLabel}
      closeAriaLabel={closeAriaLabel}
      scrollPositionRef={scrollPositionRef}
      query=""
      onQueryChange={() => {}}
      onClose={onClose}
      isEmpty={false}
      hideSearch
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
        />
      }
    >
      <PickerBody className={bodyClassName}>
        <form
          id={formId}
          className={uiStackBody}
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit && !saving) void onSubmit();
          }}
          onKeyDown={(event) => {
            if (
              event.key !== "Enter" ||
              event.shiftKey ||
              event.nativeEvent.isComposing ||
              event.target instanceof HTMLTextAreaElement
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
