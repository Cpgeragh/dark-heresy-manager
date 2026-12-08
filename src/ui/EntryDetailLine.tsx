import type { ReactNode } from "react";
import {
  uiInfoModalWrapper,
  uiTextBody,
  uiTextLabel,
  uiTextPlaceholder,
} from "./styles/editableStyles";
import { uiTextSizeSmall } from "./styles/textSizeStyles";
import { uiGapPair } from "./styles/gapStyles";

interface EntryDetailLineProps {
  label: string;
  value?: ReactNode;
  info?: ReactNode;
}

/** One labelled line inside a character entry, such as Qualities, Rules or Craftsmanship. */
export function EntryDetailLine({ label, value, info }: EntryDetailLineProps) {
  const hasValue = value !== undefined && value !== "";
  return (
    <div className={`flex items-center ${uiGapPair}`}>
      <span className={`${uiTextLabel} shrink-0`}>{label}</span>
      {hasValue && <span className={`${uiTextSizeSmall} ${uiTextBody}`}>{value}</span>}
      {info && <span className={uiInfoModalWrapper}>{info}</span>}
      {!hasValue && !info && <span className={`${uiTextSizeSmall} ${uiTextPlaceholder}`}>-</span>}
    </div>
  );
}
