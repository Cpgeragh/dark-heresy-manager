import { useRef, type KeyboardEvent } from "react";
import {
  segmentedTabId,
  segmentedTabPanelId,
  uiEqualColumns,
  uiSegmentedTabBar,
} from "./styles/segmentedTabStyles";
import {
  colourFillPanel,
  colourHoverTextOnFill,
  colourSegmentedTab,
  colourTextBody,
  colourTextOnFill,
} from "./styles/colourTokens";
import { uiFocusRing, uiPressFeedback } from "./styles/buttonStyles";
import { uiCorner } from "./styles/shapeStyles";

export interface SegmentedTabOption<T extends string> {
  value: T;
  label: string;
  tone?: keyof typeof colourSegmentedTab;
  ariaLabel?: string;
}

interface SegmentedTabsProps<T extends string> {
  id: string;
  ariaLabel: string;
  options: readonly SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

const tabButtonBase = `${uiCorner} px-3 lg:px-4 py-1.5 lg:py-2 text-xs lg:text-sm font-cinzel font-semibold tracking-wide transition`;
const tabButtonBaseNarrow = `${uiCorner} px-2 lg:px-4 py-1.5 lg:py-2 text-xs lg:text-sm font-cinzel font-semibold tracking-wide transition`;
const tabButtonBaseCompact = `${uiCorner} px-1 py-1.5 text-[11px] font-cinzel font-semibold tracking-wide transition`;

function tabButtonClass(optionCount: number) {
  if (optionCount <= 2) return tabButtonBase;
  if (optionCount === 3) return tabButtonBaseNarrow;
  return tabButtonBaseCompact;
}

export function SegmentedTabs<T extends string>({
  id,
  ariaLabel,
  options,
  value,
  onChange,
  className = "",
}: SegmentedTabsProps<T>) {
  const buttonRefs = useRef(new Map<T, HTMLButtonElement>());

  const selectAndFocus = (index: number) => {
    if (options.length === 0) return;
    const next = options[(index + options.length) % options.length];
    onChange(next.value);
    buttonRefs.current.get(next.value)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") nextIndex = index + 1;
    if (event.key === "ArrowLeft") nextIndex = index - 1;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = options.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    selectAndFocus(nextIndex);
  };

  return (
    <div
      className={`${uiSegmentedTabBar} ${className}`.trim()}
      style={uiEqualColumns(options.length)}
      role="tablist"
      aria-label={ariaLabel}
      aria-orientation="horizontal"
    >
      {options.map((option, index) => {
        const active = value === option.value;
        const tone = colourSegmentedTab[option.tone ?? "sky"];
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element) buttonRefs.current.set(option.value, element);
              else buttonRefs.current.delete(option.value);
            }}
            id={segmentedTabId(id, option.value)}
            type="button"
            role="tab"
            aria-label={option.ariaLabel}
            aria-selected={active}
            aria-controls={segmentedTabPanelId(id, option.value)}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={[
              tabButtonClass(options.length),
              uiPressFeedback(),
              uiFocusRing,
              active
                ? `${tone.active} ${colourTextOnFill}`
                : `${colourFillPanel} ${tone.hover} ${colourTextBody} ${colourHoverTextOnFill}`,
            ].join(" ")}
          >
            <span className="inline-block max-w-full break-words">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
