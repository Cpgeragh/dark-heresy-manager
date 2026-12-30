import type { ReactNode } from "react";
import { InfoModal } from "../components/InfoModal";
import { Stepper } from "../components/Stepper";
import { FormLabel } from "./forms/FormLabel";
import { SegmentedTimeline, type SegmentedTimelineSegment } from "./SegmentedTimeline";
import {
  chipTextColours,
  colourTerminalText,
  colourTextPrimary,
  type ChipColour,
} from "./styles/colourTokens";
import {
  uiDividedList,
  uiDividerLeft,
  uiDividerTop,
  uiRoleLabel,
  uiRuledHeadingRow,
  uiStackBody,
  uiStackPage,
  uiStackSection,
  uiStackTrackerSummary,
  uiTextBody,
  uiTrackerValueGrid,
} from "./styles/editableStyles";
import { uiGapPair } from "./styles/gapStyles";
import { uiInsetY } from "./styles/paddingStyles";
import { uiTextSizeBody, uiTextSizeSmall, uiTextSizeSummaryRow } from "./styles/textSizeStyles";
import { uiCapsLabel, uiWeightBold, uiWeightStrong } from "./styles/typographyStyles";
import { uiWidthSummary } from "./styles/widthStyles";

export interface TrackerMilestone {
  label: string;
  points: number;
  info?: ReactNode;
}

interface TrackerEffect {
  label: string;
  value: string;
  info?: ReactNode;
  emphasiseNumber?: boolean;
}

type TrackerDetails =
  | { terminalMessage: string }
  | { effects: readonly TrackerEffect[]; milestones: readonly TrackerMilestone[] };

interface PointsTrackerProps {
  label: string;
  points: number;
  editable: boolean;
  onChange: (points: number) => void;
  rules: ReactNode;
  labelActions?: ReactNode;
  stepperTone: string;
  segments: readonly SegmentedTimelineSegment[];
  totalWidth: number;
  degree: string;
  degreeColour: ChipColour;
  details: TrackerDetails;
}

const summaryInset = "px-2";
const summaryList = `${uiTrackerValueGrid} ${uiDividedList} ${uiTextSizeSummaryRow} ${uiTextBody}`;
const summaryLabel = `flex min-w-0 items-center justify-center break-words px-1 text-center ${uiGapPair} ${uiInsetY}`;
const summaryValue = `grid content-center break-words text-center ${uiInsetY}`;
const summaryValueInset = `px-1.5 ${uiDividerLeft}`;
const summaryNumber = `${uiTextSizeBody} ${uiWeightBold} ${colourTextPrimary}`;

function SummaryRow({
  label,
  info,
  valueClassName = "",
  children,
}: {
  label: string;
  info?: ReactNode;
  valueClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="col-span-2 grid grid-cols-subgrid">
      <dt className={summaryLabel}>
        <span className="min-w-0">{label}</span>
        {info}
      </dt>
      <dd className={summaryValue}>
        <span className={`${summaryValueInset} ${valueClassName}`.trim()}>{children}</span>
      </dd>
    </div>
  );
}

/** Shared presentation of a points track, its current effects and upcoming thresholds. */
export function PointsTracker({
  label,
  points,
  editable,
  onChange,
  rules,
  labelActions,
  stepperTone,
  segments,
  totalWidth,
  degree,
  degreeColour,
  details,
}: PointsTrackerProps) {
  const safePoints = Math.max(0, Math.floor(points || 0));
  const terminal = "terminalMessage" in details;

  return (
    <div className={`flex flex-col items-center ${uiStackBody}`}>
      <div className={`inline-flex items-center ${uiGapPair}`}>
        <FormLabel as="span">
          <span className={uiTextSizeBody}>{label}</span>
        </FormLabel>
        <InfoModal title={label} content={rules} />
        {labelActions}
      </div>
      <div className="!mt-2.5 flex">
        <Stepper
          value={points}
          max={100}
          editable={editable}
          onChange={onChange}
          dangerClassName={stepperTone}
        />
      </div>
      <div className={`w-full ${uiWidthSummary} ${uiStackPage}`}>
        <div className={summaryInset}>
          <SegmentedTimeline
            value={safePoints}
            segments={segments}
            totalWidth={totalWidth}
            labelSizeBreakpoint="sm"
          />
        </div>

        <div className={terminal ? uiStackSection : uiStackTrackerSummary}>
          <div className={`${summaryInset} ${uiRuledHeadingRow}`}>
            <span aria-hidden="true" className={`flex-1 ${uiDividerTop}`} />
            <FormLabel as="span">
              <span className={`${uiTextSizeBody} ${chipTextColours[degreeColour]}`}>{degree}</span>
            </FormLabel>
            <span aria-hidden="true" className={`flex-1 ${uiDividerTop}`} />
          </div>

          {terminal ? (
            <p className={`text-center ${uiTextSizeSmall} ${uiCapsLabel} ${colourTerminalText}`}>
              {details.terminalMessage}
            </p>
          ) : (
            <div className="relative grid grid-cols-2">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-1/2 ${uiDividerLeft}`}
              />
              <div className={summaryInset}>
                <h2 className={`text-center ${uiRoleLabel}`}>Current effects</h2>
                <dl className={summaryList}>
                  {details.effects.map(({ label: effectLabel, value, info, emphasiseNumber }) => (
                    <SummaryRow
                      key={effectLabel}
                      label={effectLabel}
                      info={info}
                      valueClassName={
                        emphasiseNumber ? summaryNumber : `${uiWeightStrong} ${colourTextPrimary}`
                      }
                    >
                      {value}
                    </SummaryRow>
                  ))}
                </dl>
              </div>
              <div className={summaryInset}>
                <h2 className={`text-center ${uiRoleLabel}`}>Next milestones</h2>
                <dl className={summaryList}>
                  {[...details.milestones]
                    .sort((a, b) => a.points - b.points)
                    .map((milestone) => {
                      const remaining = milestone.points - safePoints;
                      return (
                        <SummaryRow
                          key={milestone.label}
                          label={milestone.label}
                          info={milestone.info}
                        >
                          <span className={summaryNumber}>{remaining}</span>{" "}
                          {remaining === 1 ? "point away" : "points away"}
                        </SummaryRow>
                      );
                    })}
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
