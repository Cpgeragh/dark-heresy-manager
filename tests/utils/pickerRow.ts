import { within } from "@testing-library/react";

/**
 * The control that chooses one entry of a picker list: the "Select <name>" button of a picker card,
 * or the row button whose own text starts with the name, ignoring prerequisite lines that repeat it.
 */
export function findPickerRow(container: HTMLElement, name: string): HTMLElement | undefined {
  const [card] = within(container).queryAllByRole("button", { name: `Select ${name}` });
  if (card) return card;
  return within(container)
    .queryAllByText(name)
    .map((element) => element.closest("button"))
    .find(
      (button): button is HTMLButtonElement => button?.textContent?.trim().startsWith(name) === true
    );
}

/** The control that chooses one entry of a picker list, or an error that names it. */
export function getPickerRow(container: HTMLElement, name: string): HTMLElement {
  const row = findPickerRow(container, name);
  if (!row) throw new Error(`No picker row starts with "${name}"`);
  return row;
}
