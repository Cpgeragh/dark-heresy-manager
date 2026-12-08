// src/components/Toast/ToastItem.tsx

import { useState, useCallback } from "react";
import { useToast, type Toast } from "./ToastContext";
import { COPY_FEEDBACK_DURATION } from "../../constants/ui";
import { CheckIcon } from "../../ui/icons/CheckIcon";
import { CloseIcon } from "../../ui/icons/CloseIcon";
import { CopyIcon } from "../../ui/icons/CopyIcon";
import { ExclamationIcon } from "../../ui/icons/ExclamationIcon";
import { InfoIcon } from "../../ui/icons/InfoIcon";
import { WarningIcon } from "../../ui/icons/WarningIcon";
import {
  colourHoverToastControl,
  colourShadowRaised,
  toastColours,
} from "../../ui/styles/colourTokens";
import { uiFocusRing, uiPressFeedback } from "../../ui/styles/buttonStyles";
import { uiThreePartRow, uiInlineRowEnd } from "../../ui/styles/editableStyles";
import { uiCorner } from "../../ui/styles/shapeStyles";
import { uiIconSize } from "../../ui/styles/iconStyles";
import { uiWidthSmall } from "../../ui/styles/widthStyles";
import { uiTextSizeBody } from "../../ui/styles/textSizeStyles";
import { uiPanelBodyPadding } from "../../ui/styles/paddingStyles";

import { uiSquareButtonSize } from "../../ui/styles/sizeStyles";
import { uiGapBeside } from "../../ui/styles/gapStyles";
import { uiBorderLine } from "../../ui/styles/borderStyles";
import { uiBackdropBlur } from "../../ui/styles/layerStyles";
interface ToastItemProps {
  toast: Toast;
}

export function ToastItem({ toast }: ToastItemProps) {
  const { removeToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(toast.copyText ?? toast.message);
      setCopied(true);
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }, [toast.copyText, toast.message]);

  const handleDismiss = useCallback(() => {
    removeToast(toast.id);
  }, [removeToast, toast.id]);

  const icons = {
    success: <CheckIcon className={uiIconSize.px18} />,
    error: <ExclamationIcon className={uiIconSize.px18} />,
    warning: <WarningIcon className={uiIconSize.px18} />,
    info: <InfoIcon className={uiIconSize.px18} />,
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      aria-atomic="true"
      className={`
        ${toastColours[toast.type]}
        ${uiBorderLine} ${uiCorner} ${uiPanelBodyPadding} ${colourShadowRaised}
        ${uiBackdropBlur.page}
        animate-slide-in-right
        ${uiThreePartRow} ${uiGapBeside} overflow-hidden
        w-full ${uiWidthSmall}
      `}
    >
      {/* Icon */}
      <div className="flex h-8 items-center justify-center">{icons[toast.type]}</div>

      {/* Message */}
      <div className={`min-w-0 whitespace-pre-wrap break-words text-center ${uiTextSizeBody}`}>
        {toast.message}
      </div>

      {/* Actions */}
      <div className={uiInlineRowEnd}>
        {toast.copyText && (
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex ${uiSquareButtonSize} items-center justify-center ${uiCorner} transition ${colourHoverToastControl} ${uiPressFeedback()} ${uiFocusRing}`}
            aria-label="Copy message to clipboard"
            title="Copy to clipboard"
          >
            {copied ? (
              <CheckIcon className={uiIconSize.px18} />
            ) : (
              <CopyIcon className={uiIconSize.px18} />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          className={`inline-flex ${uiSquareButtonSize} items-center justify-center ${uiCorner} transition ${colourHoverToastControl} ${uiPressFeedback()} ${uiFocusRing}`}
          aria-label="Dismiss notification"
          title="Dismiss"
        >
          <CloseIcon className={uiIconSize.px18} />
        </button>
      </div>
    </div>
  );
}
