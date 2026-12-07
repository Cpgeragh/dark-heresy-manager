import { fireEvent, screen, within } from "@testing-library/react";

/** Opens the picker card of one entry and returns the card, so its chips and lines can be read. */
export function openPickerCard(container: HTMLElement, name: string): HTMLElement {
  const [toggle] = within(container).getAllByRole("button", {
    name: new RegExp(`^(Expand|Collapse) ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} details$`),
  });
  if (toggle.getAttribute("aria-label")?.startsWith("Expand")) fireEvent.click(toggle);
  const card = toggle.closest<HTMLElement>(".overflow-hidden");
  if (!card) throw new Error(`No picker card holds "${name}"`);
  return card;
}

/** Opens the closed card of a collapsible owned entry so its chips and lines can be read. */
export function openEntryCard() {
  fireEvent.click(screen.getByRole("button", { name: /^Expand .+ details$/ }));
}

/** Opens every closed collapsible entry card on screen, including the second copy a tab draws for the other width. */
export function openAllEntryCards() {
  for (const button of screen.getAllByRole("button", { name: /^Expand .+ details$/ })) {
    fireEvent.click(button);
  }
}

/** Opens a closed section of a card, such as Ammo or Upgrades, by its title. */
export function openCardSection(title: string) {
  const toggle = screen.getByRole("button", { name: title });
  if (toggle.getAttribute("aria-expanded") === "false") fireEvent.click(toggle);
}
