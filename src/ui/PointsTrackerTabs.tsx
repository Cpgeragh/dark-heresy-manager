import { useMemo, type ReactNode } from "react";
import { useSwipeableTabs } from "../hooks/useSwipeableTabs";
import { SegmentedTabs, type SegmentedTabOption } from "./SegmentedTabs";
import { uiStackList, uiStackPage } from "./styles/editableStyles";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiSwipeableTabPanel,
} from "./styles/segmentedTabStyles";
import { uiTextSizeCompactTab } from "./styles/textSizeStyles";

/** Mobile tabs for the status tracker and its associated entry lists. */
export function PointsTrackerTabs<T extends string>({
  id,
  ariaLabel,
  options,
  value,
  onChange,
  children,
}: {
  id: string;
  ariaLabel: string;
  options: readonly SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  children: ReactNode;
}) {
  const keys = useMemo(() => options.map((option) => option.value), [options]);
  const { containerRef, transitionClass, switchTo } = useSwipeableTabs(keys, value, onChange);

  return (
    <div ref={containerRef} className={uiStackPage}>
      <SegmentedTabs
        id={id}
        ariaLabel={ariaLabel}
        options={options}
        value={value}
        onChange={switchTo}
        className={options.length > 3 ? "max-[440px]:!grid-cols-2" : undefined}
        labelClassName={`${uiTextSizeCompactTab} tracking-normal`}
      />
      <section
        key={value}
        id={segmentedTabPanelId(id, value)}
        aria-labelledby={segmentedTabId(id, value)}
        className={[uiStackList, uiSwipeableTabPanel, transitionClass].join(" ")}
        role="tabpanel"
      >
        {children}
      </section>
    </div>
  );
}
