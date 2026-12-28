// Shared centred header for modal dialogs.

import type { ReactNode } from "react";
import { TitleToolbar } from "../TitleToolbar";
import { IconButton } from "../buttons/IconButton";
import { CloseIcon } from "../icons/CloseIcon";
import { ArrowLeft } from "../icons/PickerArrows";
import { uiIconButtonIconSize } from "../styles/buttonStyles";
import { uiPageGutter, uiPopupHeaderLineGap, uiTitleBarTopPadding } from "../styles/paddingStyles";

interface ModalHeaderProps {
  backLabel?: string;
  className?: string;
  closeLabel?: string;
  onBack?: () => void;
  onClose?: () => void;
  title: ReactNode;
}

export function ModalHeader({
  backLabel = "Back",
  className = "",
  closeLabel = "Close",
  onBack,
  onClose,
  title,
}: ModalHeaderProps) {
  const backButton = onBack && (
    <IconButton
      label={backLabel}
      onClick={onBack}
      icon={<ArrowLeft className={uiIconButtonIconSize.md} />}
    />
  );
  const closeButton = onClose && (
    <IconButton
      label={closeLabel}
      onClick={onClose}
      icon={<CloseIcon className={uiIconButtonIconSize.md} />}
    />
  );

  return (
    <div
      className={`${uiPageGutter} ${uiTitleBarTopPadding} ${uiPopupHeaderLineGap} ${className}`.trim()}
    >
      <TitleToolbar
        title={title}
        variant="modal"
        left={closeButton ? backButton : undefined}
        right={closeButton ?? backButton}
      />
    </div>
  );
}
