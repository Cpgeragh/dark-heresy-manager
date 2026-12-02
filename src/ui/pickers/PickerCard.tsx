// src/ui/pickers/PickerCard.tsx

import type { ReactNode } from "react";
import { InfoModal } from "../../components/InfoModal";
import type { CustomItemStatus } from "../../types/CustomItems";
import { AccordionCard } from "../AccordionCard";
import { StatusBadge } from "../chips/StatusBadge";
import { uiChipRow } from "../styles/editableStyles";

interface PickerCardProps {
  /** The name shown on the card, and the accessible name read as "Select <label>". */
  name: string;
  /** The accessible name of the card; it is the name itself unless this says otherwise. */
  selectLabel?: string;
  /** The status of a custom item, shown as its status badge after the name. */
  status?: CustomItemStatus;
  badges?: ReactNode;
  /** Titles the information window and shows its icon, always, with the empty message when `information` is missing. */
  infoTitle?: string;
  information?: ReactNode;
  /** The chips under the name. */
  chips?: ReactNode;
  /** Labelled lines or other content under the chips. */
  children?: ReactNode;
  /** A chosen or not chosen card of a pick-one list; leave it out for a card that simply acts. */
  selected?: boolean;
  /** Choosing the card opens another screen, so it shows the forward arrow. */
  opensScreen?: boolean;
  /** The card cannot be chosen right now, so it is dimmed. */
  disabled?: boolean;
  /** With no handler the card only displays. A handler that returns a promise keeps the card busy until it settles. */
  onSelect?: () => unknown;
}

/** One entry of a picker list: the shared card in its flat choose form, where a tap anywhere chooses it. */
export function PickerCard({
  name,
  selectLabel,
  status,
  badges,
  infoTitle,
  information,
  chips,
  children,
  selected,
  opensScreen,
  disabled,
  onSelect,
}: PickerCardProps) {
  return (
    <AccordionCard
      flat
      name={name}
      label={name}
      selectLabel={selectLabel ?? name}
      expanded={false}
      onToggle={() => undefined}
      selected={selected}
      opensScreen={opensScreen}
      disabled={disabled}
      onSelect={onSelect}
      badge={
        status || badges ? (
          <>
            {status && <StatusBadge status={status} />}
            {badges}
          </>
        ) : undefined
      }
      info={
        infoTitle !== undefined ? <InfoModal title={infoTitle} content={information} /> : undefined
      }
      metadata={
        chips ? (
          <div className={`${uiChipRow} items-center empty:hidden [&>*]:shrink-0`}>{chips}</div>
        ) : undefined
      }
    >
      {children}
    </AccordionCard>
  );
}
