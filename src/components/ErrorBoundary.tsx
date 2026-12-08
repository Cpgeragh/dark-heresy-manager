// src/components/ErrorBoundary.tsx

import React, { Component, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "../ui/buttons/Button";
import { DisclosureButton } from "../ui/buttons/DisclosureButton";
import { WarningIcon } from "../ui/icons/WarningIcon";
import {
  uiPageTitle,
  uiSection,
  uiTextError,
  uiTextBody,
  uiTextPlaceholder,
  uiStackBody,
  uiStackList,
} from "../ui/styles/editableStyles";
import { colourPageBackground, colourStateRed } from "../ui/styles/colourTokens";
import { uiLayerBackdrop } from "../ui/styles/layerStyles";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiWidthContent } from "../ui/styles/widthStyles";
import { uiTextSizeSmall, uiTextSizeTiny } from "../ui/styles/textSizeStyles";
import { uiFontMono, uiWeightStrong } from "../ui/styles/typographyStyles";
import { uiSpaceAbove } from "../ui/styles/marginStyles";

import { uiAvatarSize } from "../ui/styles/sizeStyles";
import { uiCornerRound } from "../ui/styles/shapeStyles";
import { uiBorderLine } from "../ui/styles/borderStyles";
interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

/** The development-only stack trace, hidden until the chevron button is pressed. */
function StackTrace({ stack }: { stack: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={uiSpaceAbove}>
      <DisclosureButton expanded={open} onClick={() => setOpen((current) => !current)}>
        Stack trace
      </DisclosureButton>
      {open && (
        <pre className={`${uiSpaceAbove} ${uiTextSizeTiny} ${uiTextPlaceholder} overflow-x-auto`}>
          {stack}
        </pre>
      )}
    </div>
  );
}

class ErrorBoundaryImplementation extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error);
    console.error("Error info:", errorInfo);

    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return <ErrorFallback error={this.state.error} onReset={this.handleReset} />;
    }

    return this.props.children;
  }
}

export function ErrorBoundary(props: Props) {
  return <ErrorBoundaryImplementation {...props} />;
}

interface ErrorFallbackProps {
  error: Error | null;
  onReset: () => void;
}

function ErrorFallback({ error, onReset }: ErrorFallbackProps) {
  const isDev = import.meta.env.DEV;

  return (
    <div
      className={`fixed inset-0 ${uiLayerBackdrop} flex overflow-y-auto ${colourPageBackground} p-4 pt-14`}
    >
      <div className={`m-auto w-full ${uiWidthContent} ${uiStackBody}`}>
        {/* Error Icon */}
        <div className="flex justify-center">
          <div
            className={`${uiAvatarSize} ${uiCornerRound} ${colourStateRed} ${uiBorderLine} flex items-center justify-center`}
          >
            <WarningIcon className={`${uiIconSize.px32} ${uiTextError}`} />
          </div>
        </div>

        {/* Error Message */}
        <div className={`text-center ${uiStackList}`}>
          <h1 className={uiPageTitle}>Something Went Wrong</h1>
          <p className={uiTextError}>The application encountered an unexpected error.</p>
        </div>

        {/* Error Details (Dev Only) */}
        {isDev && error && (
          <div className={`${uiSection} ${uiStackList}`}>
            <div className={`${uiTextSizeSmall} ${uiFontMono} ${uiTextError} ${uiWeightStrong}`}>
              {error.name}
            </div>
            <div className={`${uiTextSizeSmall} ${uiFontMono} ${uiTextBody}`}>{error.message}</div>
            {error.stack && <StackTrace stack={error.stack} />}
          </div>
        )}

        {/* Actions */}
        <div className={`flex flex-col ${uiStackList}`}>
          <Button fullWidth onClick={onReset}>
            Try Again
          </Button>
          <Button variant="secondary" fullWidth onClick={() => (window.location.href = "/")}>
            Go to Home
          </Button>
        </div>

        {/* Help Text */}
        <p className={`${uiTextSizeSmall} text-center ${uiTextPlaceholder}`}>
          If this problem persists, please contact support or refresh the page.
        </p>
      </div>
    </div>
  );
}
