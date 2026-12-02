// src/pages/CharacterSheet/ArmourTab/ArmourQualitiesContent.tsx

import { ARMOUR_SPECIAL_RULES } from "../../../data/reference/armourSpecialRules";
import { uiStackBody } from "../../../ui/styles/editableStyles";
import { InfoParagraph, InfoSection } from "../../../ui/InfoSection";

/** The rule names and descriptions behind the Qualities line of an armour piece or force field. */
export function ArmourQualitiesContent({ qualities }: { qualities: string[] }) {
  return (
    <div className={uiStackBody}>
      {qualities.map((name) => {
        const desc = ARMOUR_SPECIAL_RULES[name];
        if (!desc) return null;
        return (
          <InfoSection key={name} heading={name}>
            <InfoParagraph>{desc}</InfoParagraph>
          </InfoSection>
        );
      })}
    </div>
  );
}
