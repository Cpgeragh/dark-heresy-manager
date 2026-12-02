import { useState } from "react";
import { PickerCard } from "../../ui/pickers/PickerCard";
import {
  DIVINATION_LIST,
  findDivinationByResult,
  type DivinationData,
} from "../../data/reference/divinationData";
import { Chip } from "../../ui/chips/Chip";
import { uiTextDescription } from "../../ui/styles/editableStyles";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { RollChip } from "../../ui/chips/RollChip";
import { sourceChipColour } from "../../ui/styles/sourceStyles";

export function DivinationInfoContent({ divination }: { divination: DivinationData }) {
  return <p className={uiTextDescription}>{divination.effect}</p>;
}

export function DivinationPicker({
  selected,
  onSelect,
  onClose,
}: {
  selected?: string;
  onSelect: (divination: DivinationData) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const selectedId = findDivinationByResult(selected)?.id;
  const divinations = DIVINATION_LIST.filter(
    (divination) =>
      divination.result.toLowerCase().includes(normalizedQuery) ||
      divination.effect.toLowerCase().includes(normalizedQuery) ||
      divination.roll.includes(normalizedQuery)
  );

  return (
    <PickerModal
      title="Divination"
      placeholder="Search divinations…"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      isEmpty={divinations.length === 0}
    >
      <PickerList>
        {divinations.map((divination) => (
          <PickerCard
            key={divination.id}
            name={`“${divination.result}”`}
            selected={divination.id === selectedId}
            onSelect={() => onSelect(divination)}
            infoTitle={divination.result}
            information={<DivinationInfoContent divination={divination} />}
            chips={
              <>
                <RollChip>{divination.roll}</RollChip>
                <Chip colour={sourceChipColour(divination.source)} className="font-code">
                  {divination.source}
                </Chip>
              </>
            }
          />
        ))}
      </PickerList>
    </PickerModal>
  );
}
