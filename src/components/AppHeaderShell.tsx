import {
  uiDividerBottom,
  uiInlineRow,
  uiThreePartRow,
  uiInlineRowEnd,
} from "../ui/styles/editableStyles";

import type { ReactNode } from "react";
import { colourTextPrimary, colourFillHeader } from "../ui/styles/colourTokens";
import { uiLayerForeground, uiBackdropBlur } from "../ui/styles/layerStyles";
import { uiWidthPage } from "../ui/styles/widthStyles";
import { uiTextSizeLarge } from "../ui/styles/textSizeStyles";
import { uiFontHeading, uiTrackingTitle, uiWeightBold } from "../ui/styles/typographyStyles";
import { uiPageGutter, uiInsetY } from "../ui/styles/paddingStyles";

interface AppHeaderShellProps {
  left?: ReactNode;
  right?: ReactNode;
  /** The page's own heading, shown in place of the app's name. */
  title?: string | null;
}

export function AppHeaderShell({ left, right, title }: AppHeaderShellProps) {
  const nameClass = `min-w-0 break-words text-center ${uiFontHeading} ${uiTextSizeLarge} ${uiWeightBold} ${uiTrackingTitle} ${colourTextPrimary}`;
  return (
    <header
      data-app-header=""
      className={`sticky top-0 ${uiLayerForeground} ${uiDividerBottom} ${colourFillHeader} ${uiBackdropBlur.page}`}
    >
      <div className={`mx-auto ${uiWidthPage} ${uiThreePartRow} ${uiPageGutter} ${uiInsetY}`}>
        <div className={`${uiInlineRow}`}>{left}</div>

        <div className="pointer-events-none flex min-w-0 items-center justify-center">
          {title ? (
            <h1 className={nameClass}>{title}</h1>
          ) : (
            <span className={nameClass}>Dark Heresy Manager</span>
          )}
        </div>

        <div className={uiInlineRowEnd}>{right}</div>
      </div>
    </header>
  );
}
