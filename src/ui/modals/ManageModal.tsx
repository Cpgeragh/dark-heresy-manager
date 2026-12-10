// src/ui/modals/ManageModal.tsx
// The settings window opened by a gear button: a header, then one ManageActionRow per action.

import type { ReactNode } from "react";
import { DividedList } from "../DividedList";
import { PendingOverlay } from "../PendingOverlay";
import { uiManageList } from "../styles/editableStyles";
import { uiPopupHeaderLineGap } from "../styles/paddingStyles";
import { ModalHeader } from "./ModalHeader";
import { ModalShell } from "./ModalShell";
import { uiWidthMedium } from "../styles/widthStyles";

import { uiPopupMaxHeight } from "../styles/sizeStyles";
interface ManageModalProps {
  title: string;
  ariaLabel: string;
  onClose: () => void;
  /** Hides the window behind another one that was opened from it. */
  suspended?: boolean;
  /** Covers the window with the loading overlay while an action prepares. */
  pending?: boolean;
  children: ReactNode;
}

export function ManageModal({
  title,
  ariaLabel,
  onClose,
  suspended = false,
  pending = false,
  children,
}: ManageModalProps) {
  return (
    <ModalShell
      ariaLabel={ariaLabel}
      onClose={onClose}
      suspended={suspended}
      className={`relative min-h-0 ${uiPopupMaxHeight} ${uiWidthMedium} flex flex-col overflow-hidden`}
      viewportAware
    >
      <ModalHeader title={title} onClose={onClose} />
      <div className={uiManageList}>
        <div className={uiPopupHeaderLineGap}>
          <DividedList followsHeading={false}>{children}</DividedList>
        </div>
      </div>
      <PendingOverlay active={pending} />
    </ModalShell>
  );
}
