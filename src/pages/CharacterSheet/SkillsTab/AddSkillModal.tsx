// src/pages/CharacterSheet/SkillsTab/AddSkillModal.tsx

import { useState, useMemo, useRef } from "react";
import type { SkillWithComputed } from "./skillsConstants";
import { groupByCategory, nameWithinCategory } from "./skillCategoryGroups";
import { SkillCategoryCard } from "./SkillCategoryCard";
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

  const listItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return groupByCategory(
      visibleSkills.filter((skill) => skill.name.toLowerCase().includes(query)),
      (skill) => skill
    );
  }, [visibleSkills, search]);
  const openGroup = openCategory
    ? listItems.find((item) => item.type === "group" && item.name === openCategory)
    : undefined;

  if (!isOpen) return null;

  if (openCategory && openGroup?.type === "group") {
    const skills = openGroup.items;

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
                key={item.item.id}
                skill={item.item}
                editable={false}
                preview
                onSelect={editable ? () => handleSelect(item.item) : undefined}
                cost={unlockedCosts?.get(item.item.id)}
              />
            );
          }
          return (
            <SkillCategoryCard
              key={item.name}
              category={item.name}
              skills={item.items}
              onOpen={() => setOpenCategory(item.name)}
            />
          );
        })}
      </PickerList>
    </PickerModal>
  );
}
