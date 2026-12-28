import { useState } from "react";
import { PickerCard } from "../../ui/pickers/PickerCard";
import { CAREER_LIST, type CareerData, type CareerRankData } from "shared-rules";
import type { HomeworldData } from "../../data/reference/homeworldData";
import { Chip } from "../../ui/chips/Chip";
import { InfoListSection, InfoSection, InfoTextSection } from "../../ui/InfoSection";
import {
  uiTextBody,
  uiTextDescription,
  uiStackBody,
  uiStackList,
  uiLinedRow,
  uiUnderLabel,
} from "../../ui/styles/editableStyles";
import { PickerList, PickerModal } from "../../ui/pickers/PickerModal";
import { sourceChipColour } from "../../ui/styles/sourceStyles";
import { colourMetadataLabelText } from "../../ui/styles/colourTokens";
import { uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiLineParagraph } from "../../ui/styles/typographyStyles";
import { uiLineIndent } from "../../ui/styles/paddingStyles";
import { uiSpaceBelowTight } from "../../ui/styles/marginStyles";
import { uiAccentBar } from "../../ui/styles/borderStyles";

/** Split the reference's comma-separated entries while keeping choices and parenthetical notes together. */
function splitStartingBenefits(text: string): string[] {
  const items: string[] = [];
  let start = 0;
  let parentheses = 0;

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character === "(") {
      parentheses++;
    } else if (character === ")") {
      parentheses--;
    } else if (character === "," && parentheses === 0) {
      items.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }

  const last = text.slice(start).trim().replace(/\.$/, "");
  if (last) items.push(items.length ? last.replace(/^and\s+/i, "") : last);
  return items;
}

export function CareerInfoContent({
  career,
  homeworld,
}: {
  career: CareerData;
  homeworld?: HomeworldData;
}) {
  const homeworldCareer = homeworld?.careers.find(
    (entry) => (entry.careerName ?? entry.name) === career.name
  );

  return (
    <div className={uiStackBody}>
      <blockquote className={`${uiAccentBar} ${uiLineIndent}`}>
        <p className={`${uiTextBody} ${uiLineParagraph}`}>“{career.quote}”</p>
        <footer className={`${uiUnderLabel} ${uiTextSizeSmall} ${uiTextBody}`}>
          — {career.attribution}
        </footer>
      </blockquote>

      <p className={uiTextDescription}>{career.description}</p>

      {career.requirements?.length && (
        <InfoTextSection heading="Requirements" text={career.requirements.join(" ")} />
      )}

      {homeworld && homeworldCareer && (
        <InfoTextSection
          heading={`${homeworld.name} Background`}
          text={homeworldCareer.description}
        />
      )}

      <InfoListSection
        heading="Starting Skills"
        items={splitStartingBenefits(career.startingSkills)}
      />
      <InfoListSection
        heading="Starting Talents"
        items={splitStartingBenefits(career.startingTalents)}
      />
      <InfoListSection heading="Starting Gear" items={splitStartingBenefits(career.startingGear)} />

      {career.startingPsychicPowers && (
        <InfoTextSection heading="Starting Psychic Powers" text={career.startingPsychicPowers} />
      )}

      {career.startingWealth && (
        <InfoTextSection heading="Starting Wealth" text={career.startingWealth} />
      )}

      {career.monthlyIncome && (
        <InfoTextSection heading="Monthly Income" text={career.monthlyIncome} />
      )}

      {career.traits?.map((trait) => (
        <section key={trait.name} className={uiStackBody}>
          <InfoTextSection heading={`Trait: ${trait.name}`} text={trait.description} />
          {trait.sections?.map((section) => (
            <InfoTextSection key={section.title} heading={section.title} text={section.content} />
          ))}
        </section>
      ))}

      {career.specialTable && (
        <InfoSection heading={career.specialTable.title}>
          <div className={uiStackList}>
            {career.specialTable.rows.map((row) => (
              <div key={row.result} className={uiLinedRow}>
                <p className={`${uiTextSizeSmall} ${colourMetadataLabelText} ${uiSpaceBelowTight}`}>
                  {row.result}
                </p>
                <p className={uiTextDescription}>{row.effect}</p>
              </div>
            ))}
          </div>
        </InfoSection>
      )}
    </div>
  );
}

export function RankInfoContent({ career, rank }: { career: CareerData; rank: CareerRankData }) {
  return (
    <div className={uiStackBody}>
      <InfoTextSection heading="Career" text={career.name} />
      <InfoTextSection heading="Rank" text={`Rank ${rank.tier}`} />
      <InfoTextSection heading="XP Level" text={rank.xpLevel} />
      {rank.paths?.length && (
        <InfoTextSection
          heading={rank.paths.length > 1 ? "Career Paths" : "Career Path"}
          text={rank.paths.join(" or ")}
        />
      )}
    </div>
  );
}

export function CareerPicker({
  selected,
  homeworld,
  onSelect,
  onClose,
}: {
  selected?: string;
  homeworld: HomeworldData;
  onSelect: (career: CareerData) => void | Promise<boolean | void>;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const careers = CAREER_LIST.filter(
    (career) =>
      homeworld.careers.some(
        (homeworldCareer) => (homeworldCareer.careerName ?? homeworldCareer.name) === career.name
      ) && career.name.toLowerCase().includes(normalizedQuery)
  ).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <PickerModal
      title="Career"
      placeholder="Search careers…"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
      isEmpty={careers.length === 0}
    >
      <PickerList>
        {careers.map((career) => (
          <PickerCard
            key={career.id}
            name={career.name}
            selected={career.name === selected}
            onSelect={() => onSelect(career)}
            infoTitle={career.name}
            information={<CareerInfoContent career={career} homeworld={homeworld} />}
            chips={<Chip colour={sourceChipColour(career.source)}>{career.source}</Chip>}
          />
        ))}
      </PickerList>
    </PickerModal>
  );
}
