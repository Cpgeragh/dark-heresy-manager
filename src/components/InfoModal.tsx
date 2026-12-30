// src/components/InfoModal.tsx

import { useState } from "react";
import type { ReactNode } from "react";
import { InfoIcon } from "../ui/icons/InfoIcon";
import { ModalHeader } from "../ui/modals/ModalHeader";
import { ModalShell } from "../ui/modals/ModalShell";
import { uiInfoButton } from "../ui/styles/buttonStyles";
import { uiTextBody, uiTextPlaceholder, uiStackBody } from "../ui/styles/editableStyles";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiWidthLarge } from "../ui/styles/widthStyles";
import { uiTextSizeBody } from "../ui/styles/textSizeStyles";
import { uiLineFit } from "../ui/styles/typographyStyles";
import {
  uiCompactPopupBottomInset,
  uiCompactPopupTopPadding,
  uiPanelBodyPadding,
  uiPopupTextInset,
} from "../ui/styles/paddingStyles";

import { uiPopupMaxHeight } from "../ui/styles/sizeStyles";
interface InfoModalProps {
  title: string;
  content?: ReactNode;
  as?: "button" | "span";
  /** The small variant reduces the visible icon on mobile while keeping the same hit area. */
  iconSize?: "sm" | "md";
  /** Hides the window while another pop-up opened from it is showing. */
  suspended?: boolean;
}

export function InfoModal({
  title,
  content,
  as = "button",
  iconSize = "md",
  suspended = false,
}: InfoModalProps) {
  const [open, setOpen] = useState(false);

  const triggerClassName = `${uiTextSizeBody} ${uiLineFit} transform-gpu ${uiInfoButton}`;
  const triggerIcon = (
    <InfoIcon
      className={
        iconSize === "sm" ? `${uiIconSize.px16} origin-center scale-75 lg:scale-100` : uiIconSize.px16
      }
    />
  );

  return (
    <>
      {as === "span" ? (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              setOpen(true);
            }
          }}
          aria-label={`Show information about ${title}`}
          className={triggerClassName}
        >
          {triggerIcon}
        </span>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          aria-label={`Show information about ${title}`}
          className={triggerClassName}
        >
          {triggerIcon}
        </button>
      )}

      {open && (
        <ModalShell
          ariaLabel={title}
          suspended={suspended}
          onClose={() => setOpen(false)}
          className={`${uiWidthLarge} ${uiPopupMaxHeight} overflow-hidden whitespace-normal`}
        >
          <div className={`flex flex-col ${uiPopupMaxHeight}`}>
            <ModalHeader title={title} onClose={() => setOpen(false)} className="shrink-0" />
            <div
              className={`min-h-0 overflow-y-auto ${uiPanelBodyPadding} ${uiCompactPopupTopPadding}`}
            >
              <div
                className={`${uiPopupTextInset} ${uiTextSizeBody}${uiTextBody} ${uiStackBody} ${uiCompactPopupBottomInset}`}
              >
                {content ?? <p className={uiTextPlaceholder}>No description recorded.</p>}
              </div>
            </div>
          </div>
        </ModalShell>
      )}
    </>
  );
}
