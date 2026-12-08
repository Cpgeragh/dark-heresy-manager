// src/ui/forms/ConfirmInline.tsx
// Inline confirm affordance: a resting trigger button that arms into a
// "[question] [Yes] [No]" group and owns its own armed state. A permanent delete, which asks for
// DELETE to be typed, uses DeleteConfirmModal instead.
//
// Internal clicks call preventDefault so the component is safe inside a <Link>.

import { useRef, useState } from "react";
import { Button } from "../buttons/Button";
import { colourAmberPlain, colourErrorText } from "../styles/colourTokens";
import { uiTextSizeSmall } from "../styles/textSizeStyles";
import { uiGapPair } from "../styles/gapStyles";
import { uiStackField } from "../styles/editableStyles";

interface ConfirmInlineProps {
  /** Label on the resting trigger button. */
  triggerLabel: string;
  /** Shows the loading style on the resting trigger while its action runs elsewhere. */
  triggerLoading?: boolean;
  /** Label shown with the loading dots on the resting trigger. Defaults to the trigger label. */
  triggerLoadingLabel?: string;
  /** Short question shown when armed (simple confirm), e.g. "Delete?". */
  question?: string;
  /** Runs the action. Returning false leaves the question open. */
  onConfirm: () => unknown;
  /** Red (destructive, default) or amber (reversible, e.g. Archive). */
  variant?: "danger" | "warning";
  /** Shows the loading style and disables the buttons while an action runs. */
  busy?: boolean;
  size?: "xs" | "sm" | "md";
  confirmLabel: string;
  cancelLabel: string;
  /** Label shown with the loading dots on the confirm button. Defaults to the confirm label. */
  busyLabel?: string;
}

export function ConfirmInline({
  triggerLabel,
  triggerLoading = false,
  triggerLoadingLabel,
  question,
  onConfirm,
  variant = "danger",
  busy = false,
  size = "md",
  confirmLabel,
  cancelLabel,
  busyLabel,
}: ConfirmInlineProps) {
  const [armed, setArmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const triggerVariant = variant === "warning" ? "warningOutline" : "danger";
  const confirmVariant = variant === "warning" ? "warningOutline" : "danger";
  const accent = variant === "warning" ? colourAmberPlain : colourErrorText;

  const handle = (fn: () => void | Promise<void>) => (e: React.MouseEvent) => {
    e.preventDefault();
    fn();
  };

  const disarm = () => setArmed(false);
  const arm = () => setArmed(true);

  // Run the action, then collapse back to the resting trigger once it has succeeded. An action
  // that returns false leaves the question armed so it can be tried again or cancelled.
  const runConfirm = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      if ((await onConfirm()) !== false) disarm();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!armed) {
    return (
      <Button
        variant={triggerVariant}
        size={size}
        loading={triggerLoading}
        loadingLabel={triggerLoadingLabel}
        onClick={handle(arm)}
      >
        {triggerLabel}
      </Button>
    );
  }

  const effectiveBusy = busy || submitting;

  return (
    <div
      className={`flex flex-col items-start ${uiStackField}`}
      onClick={(e) => e.preventDefault()}
    >
      <div className={`flex items-center ${uiGapPair}`}>
        {question && <span className={`${uiTextSizeSmall} ${accent}`}>{question}</span>}
        <Button
          variant={confirmVariant}
          size={size}
          disabled={effectiveBusy}
          loading={effectiveBusy}
          loadingLabel={busyLabel}
          onClick={handle(runConfirm)}
        >
          {confirmLabel}
        </Button>
        <Button variant="ghost" size={size} disabled={effectiveBusy} onClick={handle(disarm)}>
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
}
