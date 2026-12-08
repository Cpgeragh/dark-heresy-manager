import type { ReactNode } from "react";
import { uiTextError } from "./styles/editableStyles";
import { uiTextSizeBody } from "./styles/textSizeStyles";

interface ErrorStateProps {
  children: ReactNode;
  className?: string;
}

export function ErrorState({ children, className = "" }: ErrorStateProps) {
  return (
    <p role="alert" className={`${uiTextSizeBody} ${uiTextError} ${className}`.trim()}>
      {children}
    </p>
  );
}
