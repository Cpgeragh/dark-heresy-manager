// src/components/InfoModal.tsx

import { useState } from "react";
import type { ReactNode } from "react";
import { InfoIcon } from "../ui/icons/InfoIcon";
import { ModalHeader } from "../ui/modals/ModalHeader";
import { ModalShell } from "../ui/modals/ModalShell";
import { uiInfoButton } from "../ui/styles/buttonStyles";
import { uiTextBody, uiTextPlaceholder, uiStackBody } from "../ui/styles/editableStyles";
import { colourFillPanel } from "../ui/styles/colourTokens";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiWidthLarge } from "../ui/styles/widthStyles";

interface InfoModalProps {
  title: string;
  content?: ReactNode;
  as?: "button" | "span";
  /** Hides the window while another pop-up opened from it is showing. */
  suspended?: boolean;
}

export function InfoModal({ title, content, as = "button", suspended = false }: InfoModalProps) {
  const [open, setOpen] = useState(false);

  const triggerClassName = `inline-flex h-3.5 w-[18px] shrink-0 items-center justify-center text-sm leading-none transform-gpu ${uiInfoButton}`;
  const triggerIcon = <InfoIcon className={uiIconSize.px10} />;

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
          className={`${uiWidthLarge} max-h-[70vh] lg:max-h-[85vh] overflow-y-auto whitespace-normal`}
        >
          <ModalHeader
            title={title}
            onClose={() => setOpen(false)}
            className={`sticky top-0 ${colourFillPanel}`}
          />
          <div
            className={`px-4 lg:px-5 py-3 lg:py-4 text-sm lg:text-base ${uiTextBody} ${uiStackBody}`}
          >
            {content ?? <p className={uiTextPlaceholder}>No description recorded.</p>}
          </div>
        </ModalShell>
      )}
    </>
  );
}
