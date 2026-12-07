import { useContext, type ReactNode } from "react";
import { FloatingSpotContext } from "../context/FloatingSpotContext";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiSwipeableTabPanel,
} from "./styles/segmentedTabStyles";

interface SwipeTabPanelProps {
  /** The id given to the matching `SegmentedTabs`. */
  groupId: string;
  /** The tab value this panel belongs to. */
  value: string;
  active: boolean;
  /** The fade class returned by `useSwipeableTabs`. */
  transitionClass: string;
  /** Large screens show every panel side by side, so an inactive panel stays visible there. */
  showOnLarge?: boolean;
  /** Layout classes for the panel, such as a stack gap. */
  className?: string;
  as?: "div" | "section";
  children: ReactNode;
}

/**
 * One tab's panel in a swipeable group. Every panel stays built; only the active one is
 * shown, so switching tabs never builds a list while the fade runs.
 */
export function SwipeTabPanel({
  groupId,
  value,
  active,
  transitionClass,
  showOnLarge = false,
  className = "",
  as: Element = "div",
  children,
}: SwipeTabPanelProps) {
  const spot = useContext(FloatingSpotContext);
  const stateClass = active
    ? `${uiSwipeableTabPanel} ${transitionClass}`
    : showOnLarge
      ? "hidden lg:block"
      : "hidden";

  return (
    <Element
      id={segmentedTabPanelId(groupId, value)}
      aria-labelledby={segmentedTabId(groupId, value)}
      role="tabpanel"
      className={[className, stateClass].filter(Boolean).join(" ")}
    >
      <FloatingSpotContext.Provider value={active ? spot : null}>
        {children}
      </FloatingSpotContext.Provider>
    </Element>
  );
}
