import type { SegmentedTabOption } from "../SegmentedTabs";

export type UnlockedAllTab = "unlocked" | "all";

export const UNLOCKED_ALL_TABS = ["unlocked", "all"] as const satisfies readonly UnlockedAllTab[];

export const UNLOCKED_ALL_TAB_OPTIONS = [
  { value: "unlocked", label: "Unlocked", tone: "violet" },
  { value: "all", label: "All", tone: "fuchsia" },
] as const satisfies readonly SegmentedTabOption<UnlockedAllTab>[];

export const UNLOCKED_ALL_TABS_ID = "unlocked-all";
