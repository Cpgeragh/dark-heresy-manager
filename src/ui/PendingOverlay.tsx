import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PENDING_OVERLAY_DELAY_MS } from "../constants/ui";
import { useRouteActive } from "../context/useRouteReady";
import { useBlockBehind } from "../hooks/useBlockBehind";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { LoadingDots } from "./LoadingDots";
import { colourDimming, colourTextPrimary } from "./styles/colourTokens";
import {
  uiBackdropBlur,
  uiDimFadeIn,
  uiLayerBackdrop,
  uiLayerForeground,
  uiLayerLocal,
} from "./styles/layerStyles";
import { uiCorner } from "./styles/shapeStyles";
import { uiTextSizeDisplay } from "./styles/textSizeStyles";
import { uiWeightBold } from "./styles/typographyStyles";

/**
 * What the loading cover lies over. `card` is a rounded card, row or window, `flat` is a
 * square-cornered area inside a window, `page` is everything below the top bar, and `screen` is
 * the whole screen.
 */
export type PendingCover = "card" | "flat" | "page" | "screen";

const coverPlacement: Record<PendingCover, string> = {
  card: `absolute inset-0 ${uiLayerLocal} ${uiCorner}`,
  flat: `absolute inset-0 ${uiLayerLocal}`,
  page: `fixed inset-x-0 bottom-0 ${uiLayerBackdrop} touch-none`,
  screen: `fixed inset-0 ${uiLayerForeground} touch-none`,
};

function useTopBarBottom(enabled: boolean) {
  const [bottom, setBottom] = useState(0);

  useLayoutEffect(() => {
    if (!enabled) return;
    const measure = () => {
      const topBar = document.querySelector("[data-app-header]");
      setBottom(Math.max(0, topBar?.getBoundingClientRect().bottom ?? 0));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [enabled]);

  return bottom;
}

export function PendingOverlay({
  active,
  cover = "card",
}: {
  active: boolean;
  cover?: PendingCover;
}) {
  const [visible, setVisible] = useState(false);
  const coverRef = useRef<HTMLDivElement>(null);
  const pageOnScreen = useRouteActive();

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), PENDING_OVERLAY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [active]);

  const shown = active && visible;
  const fillsScreen = cover === "page" || cover === "screen";
  // A page built out of sight must not stop anyone using the page on screen.
  const blocking = shown && pageOnScreen;

  useBlockBehind(coverRef, blocking, fillsScreen ? cover : "beside");
  useBodyScrollLock(blocking && fillsScreen);
  const topBarBottom = useTopBarBottom(shown && cover === "page");

  if (!shown) return null;

  return (
    <div
      ref={coverRef}
      role="status"
      aria-label="Loading"
      data-loading-cover=""
      // `!m-0` stops a parent's stack gap pushing the cover down and leaving a bright strip.
      className={`${coverPlacement[cover]} !m-0 flex items-center justify-center ${uiTextSizeDisplay} ${uiWeightBold} ${colourDimming} ${uiBackdropBlur.page} ${uiDimFadeIn} ${colourTextPrimary}`}
      style={cover === "page" ? { top: topBarBottom } : undefined}
    >
      <LoadingDots />
    </div>
  );
}
