import type { CSSProperties } from "react";

/** Equal-width columns for a row of tabs; the count changes, so this cannot be a fixed class. */
export function uiEqualColumns(count: number): CSSProperties {
  return { gridTemplateColumns: `repeat(${Math.max(count, 1)}, minmax(0, 1fr))` };
}

/** The bar that holds a row of tabs: a small gap between the tabs and an even margin round them. */
export const uiSegmentedTabBar = "grid gap-2 p-[5px]";

export const uiSwipeablePanelMinHeight = "min-h-[45vh] lg:min-h-0";

export const uiSwipeableTabPanel = `${uiSwipeablePanelMinHeight} transition-all duration-150 ease-out motion-reduce:transition-none`;

function idPart(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-");
}

export function segmentedTabId(groupId: string, value: string) {
  return `${groupId}-${idPart(value)}-tab`;
}

export function segmentedTabPanelId(groupId: string, value: string) {
  return `${groupId}-${idPart(value)}-panel`;
}
