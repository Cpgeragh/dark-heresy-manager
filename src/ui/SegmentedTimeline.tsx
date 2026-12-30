import {
  colourTextPrimary,
  colourBorderControl,
  colourTimelineMarker,
} from "./styles/colourTokens";
import { uiTextBody, uiUnderLabel } from "./styles/editableStyles";
import {
  uiTextSizeSmall,
  uiTextSizeSmallAtSmall,
  uiTextSizeTiny,
  uiTextSizeTinyAtSmall,
} from "./styles/textSizeStyles";
import { uiWeightNormal, uiWeightStrong } from "./styles/typographyStyles";
import { uiCornerRound } from "./styles/shapeStyles";
import { uiBorderLine } from "./styles/borderStyles";

export interface SegmentedTimelineSegment {
  width: number;
  colourClass: string;
  dimColourClass: string;
}

interface SegmentedTimelineProps {
  value: number;
  segments: readonly SegmentedTimelineSegment[];
  totalWidth: number;
  labelSizeBreakpoint?: "sm" | "lg";
}

export function SegmentedTimeline({
  value,
  segments,
  totalWidth,
  labelSizeBreakpoint = "lg",
}: SegmentedTimelineProps) {
  const progressPct = Math.min(100, (value / totalWidth) * 100);
  const endpointSize = labelSizeBreakpoint === "sm" ? uiTextSizeSmallAtSmall : uiTextSizeSmall;
  const thresholdSize = labelSizeBreakpoint === "sm" ? uiTextSizeTinyAtSmall : uiTextSizeTiny;

  const breakpoints: number[] = [];
  let cumulative = 0;
  for (let index = 0; index < segments.length - 1; index++) {
    cumulative += segments[index].width;
    breakpoints.push(cumulative);
  }

  return (
    <div className="w-full">
      <div className="relative">
        <div
          className={`relative h-2 ${uiCornerRound} overflow-hidden ${uiBorderLine} ${colourBorderControl}`}
        >
          <div className="absolute inset-0 flex">
            {segments.map((segment, index) => (
              <div
                key={index}
                className={segment.dimColourClass}
                style={{ flexGrow: segment.width, flexBasis: 0, flexShrink: 0 }}
              />
            ))}
          </div>
          <div
            className="absolute inset-0 flex"
            style={{ clipPath: `inset(0 ${100 - progressPct}% 0 0)` }}
          >
            {segments.map((segment, index) => (
              <div
                key={index}
                className={segment.colourClass}
                style={{ flexGrow: segment.width, flexBasis: 0, flexShrink: 0 }}
              />
            ))}
          </div>
        </div>
        <div
          className={`absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 ${colourTimelineMarker}`}
          style={{ left: `${progressPct}%` }}
        />
      </div>
      <div
        className={`relative h-4 ${uiUnderLabel} ${endpointSize} ${uiWeightStrong} ${colourTextPrimary}`}
      >
        <span className="absolute left-0 -translate-x-1/2">0</span>
        {breakpoints.map((breakpoint) => (
          <span
            key={breakpoint}
            className={`absolute -translate-x-1/2 ${thresholdSize} ${uiWeightNormal} ${uiTextBody}`}
            style={{ left: `${(breakpoint / totalWidth) * 100}%` }}
          >
            {breakpoint}
          </span>
        ))}
        <span className="absolute left-full -translate-x-1/2">{totalWidth}</span>
      </div>
    </div>
  );
}
