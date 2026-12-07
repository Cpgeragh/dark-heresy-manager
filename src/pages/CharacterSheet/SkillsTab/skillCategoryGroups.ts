import type { SkillWithComputed } from "./skillsConstants";

export type SkillListItem<T> =
  | { type: "skill"; name: string; item: T }
  | { type: "group"; name: string; items: T[] };

/**
 * A pop-up's skill list: the skills of one family, such as Ciphers, sit behind a single row named
 * after it, and General skills are listed on their own.
 */
export function groupByCategory<T>(
  items: readonly T[],
  skillOf: (item: T) => { name: string; category: string }
): SkillListItem<T>[] {
  const families = new Map<string, T[]>();
  const general: SkillListItem<T>[] = [];

  for (const item of items) {
    const skill = skillOf(item);
    if (skill.category === "General") {
      general.push({ type: "skill", name: skill.name, item });
    } else {
      families.set(skill.category, [...(families.get(skill.category) ?? []), item]);
    }
  }

  return [
    ...general,
    ...[...families.entries()].map(
      ([name, grouped]): SkillListItem<T> => ({ type: "group", name, items: grouped })
    ),
  ].sort((a, b) => a.name.localeCompare(b.name));
}

/** The part of a skill's name after its category, for a skill listed inside its group. */
export function nameWithinCategory(skill: Pick<SkillWithComputed, "name" | "category">): string {
  return (
    skill.name
      .slice(skill.category.length)
      .trim()
      .replace(/^\(|\)$/g, "")
      .trim() || skill.name
  );
}
