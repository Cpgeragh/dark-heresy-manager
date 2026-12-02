// src/pages/CharacterSheet/SkillsTab/AddSkillModal.tsx

import { useState, useMemo, useRef } from "react";
import { PickerCard } from "../../../ui/pickers/PickerCard";
import {
  CHAR_LABEL,
  getSkillGroupCharacteristics,
  type SkillWithComputed,
} from "./skillsConstants";
import type { SkillSource } from "../../../types/SkillSource";
import { characteristicChipColour, sourceChipColour } from "../../../ui/styles/sourceStyles";
import { Chip } from "../../../ui/chips/Chip";
import { PickerList, PickerModal } from "../../../ui/pickers/PickerModal";
import { ArrowLeft } from "../../../ui/icons/PickerArrows";
import { SkillRow } from "./SkillRow";
import { recordComponentRender } from "../../../performance/performanceMetrics";

interface AddSkillModalProps {
  isOpen: boolean;
  title?: string;
  editable?: boolean;
  onClose: () => void;
  untrainedSkills: SkillWithComputed[];
  onAdd: (id: string) => void | Promise<boolean | void>;
  /** Real training cost for whichever skills are unlocked for this character. When omitted, every skill shows with no restriction. */
  unlockedCosts?: Map<string, number>;
}

type ListItem =
  | { type: "skill"; skill: SkillWithComputed }
  | { type: "group"; category: string; skills: SkillWithComputed[] };

function groupSkills(skills: SkillWithComputed[], search: string): ListItem[] {
  const query = search.trim().toLowerCase();
  const filtered = skills.filter((s) => s.name.toLowerCase().includes(query));

  const groups = new Map<string, SkillWithComputed[]>();
  const general: SkillWithComputed[] = [];

  for (const skill of filtered) {
    if (skill.category === "General") {
      general.push(skill);
    } else {
      const arr = groups.get(skill.category) ?? [];
      arr.push(skill);
      groups.set(skill.category, arr);
    }
  }

  const items: ListItem[] = [
    ...general.map((skill): ListItem => ({ type: "skill", skill })),
    ...[...groups.entries()].map(
      ([category, skills]): ListItem => ({ type: "group", category, skills })
    ),
  ];

  return items.sort((a, b) => {
    const aKey = a.type === "skill" ? a.skill.name : a.category;
    const bKey = b.type === "skill" ? b.skill.name : b.category;
    return aKey.localeCompare(bKey);
  });
}

/** The part of a skill's name after its category, for a skill listed inside its group. */
function nameWithinCategory(skill: SkillWithComputed): string {
  return (
    skill.name
      .slice(skill.category.length)
      .trim()
      .replace(/^\(|\)$/g, "")
      .trim() || skill.name
  );
}

export function AddSkillModal({
  isOpen,
  title,
  editable = true,
  onClose,
  untrainedSkills,
  onAdd,
  unlockedCosts,
}: AddSkillModalProps) {
  recordComponentRender("AddSkillModal");
  const [search, setSearch] = useState("");
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const listScrollPositionRef = useRef(0);
  const modalTitle = title ?? (editable ? "Add Skill" : "View Skills");

  const handleClose = () => {
    setSearch("");
    setOpenCategory(null);
    onClose();
  };

  const handleSelect = (skill: SkillWithComputed) => onAdd(skill.id);

  const visibleSkills = unlockedCosts
    ? untrainedSkills.filter((s) => unlockedCosts.has(s.id))
    : untrainedSkills;

  const listItems = useMemo(() => groupSkills(visibleSkills, search), [visibleSkills, search]);
  const openGroup = openCategory
    ? listItems.find(
        (item): item is Extract<ListItem, { type: "group" }> =>
          item.type === "group" && item.category === openCategory && item.skills.length > 0
      )
    : undefined;

  if (!isOpen) return null;

  if (openCategory && openGroup) {
    const skills = openGroup.skills;

    return (
      <PickerModal
        title={openCategory}
        placeholder=""
        query=""
        onQueryChange={() => {}}
        onClose={() => setOpenCategory(null)}
        closeLabel={<ArrowLeft />}
        closeAriaLabel="Back"
        hideSearch
        isEmpty={skills.length === 0}
      >
        <PickerList data-testid="skill-picker-card-list">
          {skills.map((skill) => (
            <SkillRow
              key={skill.id}
              skill={skill}
              editable={false}
              preview
              onSelect={editable ? () => handleSelect(skill) : undefined}
              displayName={nameWithinCategory(skill)}
              cost={unlockedCosts?.get(skill.id)}
            />
          ))}
        </PickerList>
      </PickerModal>
    );
  }

  const renderGroupRow = (item: Extract<ListItem, { type: "group" }>) => (
    <PickerCard
      key={item.category}
      name={item.category}
      opensScreen
      onSelect={() => setOpenCategory(item.category)}
      chips={
        <>
          {[
            ...new Set(
              item.skills.map((skill) => skill.source).filter((s): s is SkillSource => Boolean(s))
            ),
          ].map((source) => (
            <Chip key={source} colour={sourceChipColour(source)} className="font-code shrink-0">
              {source}
            </Chip>
          ))}
          {getSkillGroupCharacteristics(item.skills).map((characteristic) => (
            <Chip
              key={characteristic}
              colour={characteristicChipColour(characteristic)}
              className="font-code shrink-0"
            >
              {CHAR_LABEL[characteristic]}
            </Chip>
          ))}
          {item.skills[0].advanced && (
            <Chip colour="purple" className="shrink-0">
              Advanced
            </Chip>
          )}
        </>
      }
    />
  );

  return (
    <PickerModal
      title={modalTitle}
      placeholder="Search skills…"
      query={search}
      onQueryChange={setSearch}
      onClose={handleClose}
      scrollPositionRef={listScrollPositionRef}
      isEmpty={listItems.length === 0}
      emptyMessage="No skills found."
    >
      <PickerList data-testid="skill-picker-card-list">
        {listItems.map((item) => {
          if (item.type === "skill") {
            return (
              <SkillRow
                key={item.skill.id}
                skill={item.skill}
                editable={false}
                preview
                onSelect={editable ? () => handleSelect(item.skill) : undefined}
                cost={unlockedCosts?.get(item.skill.id)}
              />
            );
          }
          return renderGroupRow(item);
        })}
      </PickerList>
    </PickerModal>
  );
}
