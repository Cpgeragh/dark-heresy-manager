// tests/integration/TalentPickerCards.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { OwnedEntryRow } from "../../src/ui/OwnedEntryRow";
import { EntryDetailLine } from "../../src/ui/EntryDetailLine";
import { Chip } from "../../src/ui/chips/Chip";
import { EntryCard } from "../../src/mechanics/talents/TalentEntryCards";
import { EliteSkillCard } from "../../src/mechanics/eliteAdvances/EliteSkillCard";
import type { SkillWithComputed } from "../../src/pages/CharacterSheet/SkillsTab/skillsConstants";
import type { TalentEntry } from "../../src/types/Character";
import type { CampaignCustomItem } from "../../src/types/CustomItems";
import { openPickerCard } from "../utils/entryCard";

const noop = () => undefined;

const talent: TalentEntry = {
  uid: "picker-1",
  talentId: "sound-constitution",
  name: "Sound Constitution",
};

describe("OwnedEntryRow picker lines", () => {
  function renderRow(preview: boolean) {
    render(
      <OwnedEntryRow
        name="Test Item"
        editable={false}
        preview={preview}
        collapsible
        onSelect={preview ? vi.fn() : undefined}
        chips={<span>Chip text</span>}
        pickerLines={<EntryDetailLine label="Prerequisites" value="Fel 30" />}
        lines={{ gainedFrom: "Somewhere" }}
      />
    );
  }

  it("draws the picker-only lines under the chips and above the usual lines in a picker", () => {
    renderRow(true);
    openPickerCard(document.body, "Test Item");

    const chips = screen.getByText("Chip text");
    const prerequisites = screen.getByText("Prerequisites");
    const gainedFrom = screen.getByText("Gained from");
    expect(
      chips.compareDocumentPosition(prerequisites) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      prerequisites.compareDocumentPosition(gainedFrom) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("never draws the picker-only lines on the sheet", async () => {
    const user = userEvent.setup();
    renderRow(false);
    await user.click(screen.getByRole("button", { name: "Expand Test Item details" }));

    expect(screen.queryByText("Prerequisites")).not.toBeInTheDocument();
    expect(screen.getByText("Gained from")).toBeInTheDocument();
  });
});

describe("EntryCard in a picker", () => {
  function renderCard(props: Partial<React.ComponentProps<typeof EntryCard>> = {}) {
    const onSelect = vi.fn();
    const onRemove = vi.fn();
    render(
      <EntryCard
        entry={talent}
        editable={false}
        onRemove={onRemove}
        preview
        onSelect={onSelect}
        {...props}
      />
    );
    return { onSelect, onRemove };
  }

  it("starts closed and shows the extra chips and the picker-only lines once opened", () => {
    renderCard({
      extraChips: <Chip colour="amber">100 XP</Chip>,
      pickerLines: <EntryDetailLine label="Prerequisites" value="Fel 30" />,
    });
    expect(screen.queryByText("100 XP")).not.toBeInTheDocument();
    const card = openPickerCard(document.body, "Sound Constitution");

    expect(within(card).getByText("100 XP")).toBeInTheDocument();
    expect(within(card).getByText("Prerequisites")).toBeInTheDocument();
    expect(within(card).getByText("Fel 30")).toBeInTheDocument();
  });

  it("chooses on a header tap, never opens a Remove, and has no Notes line for a catalogue entry", async () => {
    const user = userEvent.setup();
    const { onSelect, onRemove } = renderCard();
    await user.click(screen.getByRole("button", { name: "Expand Sound Constitution details" }));

    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Notes")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Select Sound Constitution" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onRemove).not.toHaveBeenCalled();
  });

  it("shows the Notes line only when a custom entry has a creator note", () => {
    renderCard({ entry: { ...talent, itemNotes: "Only for Guardsmen." } });
    openPickerCard(document.body, "Sound Constitution");

    expect(screen.getByText("Notes")).toBeInTheDocument();
  });

  it("shows the Draft status word of a custom trait", () => {
    renderCard({
      entry: { ...talent, uid: "picker-custom", talentId: "custom-trait:c1", name: "Homebrew" },
      libraryItem: { status: "draft" } as CampaignCustomItem<"trait">,
    });

    expect(screen.getByText("draft")).toBeInTheDocument();
  });

  it("shows the Published status word of a custom trait", () => {
    renderCard({
      entry: { ...talent, uid: "picker-custom", talentId: "custom-trait:c1", name: "Homebrew" },
      libraryItem: { status: "published" } as CampaignCustomItem<"trait">,
    });

    expect(screen.getByText("published")).toBeInTheDocument();
  });
});

describe("EliteSkillCard in a picker", () => {
  const skill: SkillWithComputed = {
    id: "s1",
    name: "Awareness",
    characteristic: "per",
    level: "untrained",
    category: "General",
    advanced: false,
    source: "CR",
    total: null,
  };

  it("shows the source, cost, the tier chip and a dash when it is given no total, once opened", () => {
    render(
      <EliteSkillCard
        skill={skill}
        tier="+10"
        editable={false}
        onRemove={noop}
        preview
        cost={100}
        onSelect={vi.fn()}
        pickerLines={<EntryDetailLine label="Unlocked by" value="The Cult" />}
      />
    );
    const card = openPickerCard(document.body, "Awareness");

    expect(within(card).getByText("CR")).toBeInTheDocument();
    expect(within(card).getByText("100 XP")).toBeInTheDocument();
    expect(within(card).getByText("Per —")).toBeInTheDocument();
    expect(within(card).getByText("+10")).toBeInTheDocument();
    expect(within(card).getByText("Unlocked by")).toBeInTheDocument();
    expect(within(card).queryByText("Gained from")).not.toBeInTheDocument();
  });

  it("chooses on a header tap and has no Remove", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <EliteSkillCard
        skill={skill}
        tier="trained"
        editable={false}
        onRemove={noop}
        preview
        onSelect={onSelect}
      />
    );

    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Select Awareness" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
