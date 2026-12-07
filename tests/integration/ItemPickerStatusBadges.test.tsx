// tests/integration/ItemPickerStatusBadges.test.tsx
import type { ReactElement } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { GearPicker } from "../../src/pages/CharacterSheet/GearTab/GearPicker";
import { ConsumablePicker } from "../../src/pages/CharacterSheet/GearTab/ConsumablePicker";
import { DrugPicker } from "../../src/pages/CharacterSheet/DrugsTab/DrugPicker";
import { ImplantPicker } from "../../src/pages/CharacterSheet/CyberneticsTab/ImplantPicker";
import { ArcheotechPickerModal } from "../../src/pages/CharacterSheet/ArcheotechTab/ArcheotechPickerModal";

function customItem(name: string, status: "draft" | "published") {
  return {
    id: `custom-${name}`,
    name,
    status,
    category: "gear",
    creator: { userId: "u1" },
    latestVersionId: "v1",
    draftVersionId: status === "draft" ? "v1" : null,
    publishedVersionId: status === "published" ? "v1" : null,
    data: { name },
  };
}

const pickers: { kind: string; element: (status: "draft" | "published") => ReactElement }[] = [
  {
    kind: "Gear",
    element: (status) => (
      <GearPicker
        customItems={[customItem("Homebrew Gear", status)] as never}
        onSelect={vi.fn()}
        onCustom={vi.fn()}
        onClose={vi.fn()}
      />
    ),
  },
  {
    kind: "Consumable",
    element: (status) => (
      <ConsumablePicker
        customItems={[customItem("Homebrew Gear", status)] as never}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    ),
  },
  {
    kind: "Drug",
    element: (status) => (
      <DrugPicker
        customItems={[customItem("Homebrew Gear", status)] as never}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    ),
  },
  {
    kind: "Implant",
    element: (status) => (
      <ImplantPicker
        customItems={[customItem("Homebrew Gear", status)] as never}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    ),
  },
  {
    kind: "Archeotech",
    element: (status) => (
      <ArcheotechPickerModal
        customItems={[customItem("Homebrew Gear", status)] as never}
        onSelect={vi.fn()}
        onCustom={vi.fn()}
        onClose={vi.fn()}
      />
    ),
  },
];

// The Gear picker draws a full card for each of its 165 reference items, so a test takes about 2 seconds alone and longer while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });

describe("custom item cards in the item pickers", () => {
  it.each(pickers)("$kind picker shows the Draft word on a draft custom item", ({ element }) => {
    render(element("draft"));

    const card = screen
      .getByRole("button", { name: "Select Homebrew Gear" })
      .closest<HTMLElement>(".overflow-hidden")!;
    expect(card).toHaveTextContent("draft");
  });

  it.each(pickers)(
    "$kind picker shows the Published word on a published custom item",
    ({ element }) => {
      render(element("published"));

      const card = screen
        .getByRole("button", { name: "Select Homebrew Gear" })
        .closest<HTMLElement>(".overflow-hidden")!;
      expect(card).toHaveTextContent("published");
    }
  );
});
