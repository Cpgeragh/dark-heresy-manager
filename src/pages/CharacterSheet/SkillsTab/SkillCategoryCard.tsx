import { PickerCard } from "../../../ui/pickers/PickerCard";
import { Chip } from "../../../ui/chips/Chip";
import { characteristicChipColour, sourceChipColour } from "../../../ui/styles/sourceStyles";
import type { SkillSource } from "../../../types/SkillSource";
import {
  CHAR_LABEL,
  getSkillGroupCharacteristics,
  type SkillWithComputed,
} from "./skillsConstants";

/** The pop-up row for one skill family, which opens the list of its skills. */
export function SkillCategoryCard({
  category,
  skills,
  onOpen,
}: {
  category: string;
  skills: readonly SkillWithComputed[];
  onOpen: () => void;
}) {
  const sources = skills.map((skill) => skill.source).filter((s): s is SkillSource => Boolean(s));
  return (
    <PickerCard
      name={category}
      opensScreen
      onSelect={onOpen}
      chips={
        <>
          {[...new Set(sources)].map((source) => (
            <Chip key={source} colour={sourceChipColour(source)} className="font-code shrink-0">
              {source}
            </Chip>
          ))}
          {getSkillGroupCharacteristics(skills).map((characteristic) => (
            <Chip
              key={characteristic}
              colour={characteristicChipColour(characteristic)}
              className="font-code shrink-0"
            >
              {CHAR_LABEL[characteristic]}
            </Chip>
          ))}
          {skills[0].advanced && (
            <Chip colour="purple" className="shrink-0">
              Advanced
            </Chip>
          )}
        </>
      }
    />
  );
}
