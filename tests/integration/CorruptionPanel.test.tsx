import { useState } from "react";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { FloatingSpot } from "../../src/ui/FloatingSpot";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { CorruptionPanel } from "../../src/mechanics/corruption/CorruptionPanel";
import { COUNTER_PATCH_OPTIONS } from "../../src/hooks/useOptimisticOverlay";
import { CORRUPTION_MALIGNANCIES } from "../../src/mechanics/corruption/corruptionReference";
import { getRoll1d10Modifiers } from "../../src/mechanics/corruption/rollModifierValues";
import type { CorruptionBlock } from "../../src/types/Character";
import { uiIconButtonBorderless } from "../../src/ui/styles/buttonStyles";
import { chipTextColours, colourFillRow, colourHeadingAccent } from "../../src/ui/styles/colourTokens";
import { uiDividerLeft } from "../../src/ui/styles/editableStyles";
import { uiCorner } from "../../src/ui/styles/shapeStyles";

function CorruptionWiring({
  initial,
  editable = true,
}: {
  initial: CorruptionBlock;
  editable?: boolean;
}) {
  const [corruption, setCorruption] = useState<CorruptionBlock>(initial);
  return <CorruptionPanel corruption={corruption} editable={editable} onUpdate={setCorruption} />;
}

function findButtonNear(labelText: string, buttonName: string): HTMLElement {
  return screen
    .getAllByRole("button", { name: buttonName })
    .find((btn) => btn.parentElement?.textContent?.includes(labelText))!;
}

describe("CorruptionPanel points wiring", () => {
  it("uses the slate stepper tile and keeps the centre value editable", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} />);

    const value = screen.getByRole("button", { name: "Edit value, currently 0" });
    expect(value.parentElement).toHaveClass(uiCorner, colourFillRow);
    for (const divider of [value.previousElementSibling, value.nextElementSibling]) {
      expect(divider).toHaveClass("self-stretch", "my-2", ...uiDividerLeft.split(" "));
    }
    for (const name of ["Decrease", "Increase"]) {
      expect(screen.getByRole("button", { name })).toHaveClass(
        colourHeadingAccent,
        ...uiIconButtonBorderless.split(" ")
      );
    }

    await user.click(value);
    await user.keyboard("31{Enter}");
    expect(screen.getByRole("button", { name: "Edit value, currently 31" })).toBeInTheDocument();
    expect(screen.getByText("Soiled")).toBeInTheDocument();
  });

  it("shows Untainted in green at zero and switches to blue Tainted at one point", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} />);

    expect(screen.getByText("Untainted")).toHaveClass(chipTextColours.green);
    expect(screen.getByText("Tainted").parentElement?.nextElementSibling).toHaveTextContent(
      "1 point away"
    );

    await user.click(screen.getByRole("button", { name: "Increase" }));

    expect(screen.getByText("Tainted")).toHaveClass(chipTextColours.sky);
    expect(screen.getByText("Soiled").parentElement?.nextElementSibling).toHaveTextContent(
      "30 points away"
    );
  });

  it("updates the degree shown when the stepper crosses into a new band", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 29, malignancies: [] }} />);

    expect(screen.getByText("Tainted")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Increase" }));
    await user.click(screen.getByRole("button", { name: "Increase" }));

    expect(screen.getByText("Soiled")).toBeInTheDocument();
    expect(screen.queryByText("Tainted")).not.toBeInTheDocument();
  });

  it("shows the terminal message instead of thresholds at 100+ points", () => {
    render(<CorruptionWiring initial={{ points: 100, malignancies: [] }} />);
    expect(screen.getByText("Character removed from play")).toBeInTheDocument();
  });

  it("centres the Malignancy Test info button beside the threshold text", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} />);

    const threshold = screen.getByText("Malignancy Test");
    const info = screen.getByRole("button", { name: "Show information about The Malignancy Test" });
    expect(threshold.parentElement).toHaveClass("flex", "items-center");
    expect(info.parentElement).toBe(threshold.parentElement);

    await user.click(info);
    expect(screen.getByRole("dialog", { name: "The Malignancy Test" })).toBeInTheDocument();
  });
});

describe("CorruptionPanel on mobile", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      }) as MediaQueryList;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("starts on the tracker and switches to each of the three entry lists", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 3, malignancies: [] }} />);

    const trackerTab = screen.getByRole("tab", { name: "Status" });
    const malignanciesTab = screen.getByRole("tab", { name: "Malignancies" });
    const minorTab = screen.getByRole("tab", { name: "Minor Mutations" });
    const majorTab = screen.getByRole("tab", { name: "Major Mutations" });
    expect(trackerTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Edit value, currently 3" })).toBeInTheDocument();

    await user.click(malignanciesTab);
    expect(malignanciesTab).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: "Increase" })).not.toBeInTheDocument();

    await user.click(minorTab);
    expect(minorTab).toHaveAttribute("aria-selected", "true");
    expect(malignanciesTab).toHaveAttribute("aria-selected", "false");

    await user.click(majorTab);
    expect(majorTab).toHaveAttribute("aria-selected", "true");
    expect(minorTab).toHaveAttribute("aria-selected", "false");
  });

  it("floats the active group's button without repeating the tab heading", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <FloatingSpot>
        <CorruptionWiring initial={{ points: 0, malignancies: [] }} />
      </FloatingSpot>
    );

    const spot = container.lastElementChild as HTMLElement;
    expect(within(spot).queryByRole("button")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Malignancies" }));

    expect(within(spot).getByRole("button", { name: "Add Malignancy" })).toBeInTheDocument();
    const panel = screen.getByRole("tabpanel", { name: "Malignancies" });
    expect(within(panel).queryByRole("heading", { name: "Malignancies" })).not.toBeInTheDocument();
  });
});

describe("CorruptionPanel picker wiring", () => {
  it("opens the Malignancy picker from the Malignancies Add button", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} />);

    await user.click(findButtonNear("Malignancies", "Add Malignancy"));

    expect(screen.getByRole("dialog", { name: "Add Malignancy" })).toBeInTheDocument();
  });

  it("opens the Minor Mutation picker from the Minor Mutations Add button", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} />);

    await user.click(findButtonNear("Minor Mutations", "Add Minor Mutation"));

    expect(screen.getByRole("dialog", { name: "Add Minor Mutation" })).toBeInTheDocument();
  });

  it("opens the Major Mutation picker from the Major Mutations Add button", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} />);

    await user.click(findButtonNear("Major Mutations", "Add Major Mutation"));

    expect(screen.getByRole("dialog", { name: "Add Major Mutation" })).toBeInTheDocument();
  });
});

describe("CorruptionPanel optimistic saves", () => {
  const malignancy = { id: "m1", name: "Witch-mark", effect: "Custom effect.", custom: true };
  const mutation = { id: "mm1", name: "Extra eye", effect: "Custom effect.", custom: true };

  it("waits for the server when a malignancy is removed", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <CorruptionPanel
        corruption={{ points: 20, malignancies: [malignancy] }}
        editable
        onUpdate={onUpdate}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Witch-mark" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ malignancies: [] }));
  });

  it("waits for the server when a minor mutation is removed", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <CorruptionPanel
        corruption={{ points: 20, malignancies: [], minorMutations: [mutation] }}
        editable
        onUpdate={onUpdate}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Extra eye" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ minorMutations: [] }));
  });

  it("waits for the server when a major mutation is removed", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <CorruptionPanel
        corruption={{ points: 20, malignancies: [], majorMutations: [mutation] }}
        editable
        onUpdate={onUpdate}
      />
    );

    await user.click(screen.getByRole("button", { name: "Remove Extra eye" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ majorMutations: [] }));
  });

  it("keeps the Remove pop-up open when removing a malignancy is refused", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn().mockResolvedValue(false);
    render(
      <CorruptionPanel
        corruption={{ points: 20, malignancies: [malignancy] }}
        editable
        onUpdate={onUpdate}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Witch-mark" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing a minor mutation is refused", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn().mockResolvedValue(false);
    render(
      <CorruptionPanel
        corruption={{ points: 20, malignancies: [], minorMutations: [mutation] }}
        editable
        onUpdate={onUpdate}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Extra eye" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing a major mutation is refused", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn().mockResolvedValue(false);
    render(
      <CorruptionPanel
        corruption={{ points: 20, malignancies: [], majorMutations: [mutation] }}
        editable
        onUpdate={onUpdate}
      />
    );

    await user.click(screen.getByRole("button", { name: "Remove Extra eye" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("asks for an optimistic save when a malignancy without rolls is added", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const reference = CORRUPTION_MALIGNANCIES.find(
      (entry) => getRoll1d10Modifiers(entry.modifiers).length === 0
    )!;
    render(
      <CorruptionPanel corruption={{ points: 0, malignancies: [] }} editable onUpdate={onUpdate} />
    );

    await user.click(findButtonNear("Malignancies", "Add Malignancy"));
    await user.click(screen.getByText(reference.name));

    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        malignancies: [expect.objectContaining({ referenceId: reference.id })],
      }),
      { optimistic: true }
    );
  });

  it("groups the points change into an instant counter save", async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <CorruptionPanel corruption={{ points: 10, malignancies: [] }} editable onUpdate={onUpdate} />
    );

    await user.click(screen.getByRole("button", { name: "Increase" }));

    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ points: 11 }),
      COUNTER_PATCH_OPTIONS
    );
  });
});

describe("CorruptionPanel editable=false", () => {
  it("hides Remove actions and disables the stepper", () => {
    render(
      <CorruptionWiring
        initial={{
          points: 20,
          malignancies: [{ id: "m1", referenceId: "witch-mark", name: "Witch-mark" }],
        }}
        editable={false}
      />
    );

    expect(screen.queryByRole("button", { name: "Add Malignancy" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Witch-mark" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Increase" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(screen.getByRole("button", { name: "Decrease" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it.each([
    ["Malignancies", "Witch-mark"],
    ["Minor Mutations", "Grotesque"],
    ["Major Mutations", "Vile Deformity"],
  ])("includes already recorded entries in View %s", async (group, entryName) => {
    const user = userEvent.setup();
    render(
      <CorruptionWiring
        initial={{
          points: 0,
          malignancies: [{ id: "m1", referenceId: "witch-mark", name: "Witch-mark" }],
          minorMutations: [{ id: "m2", referenceId: "grotesque", name: "Grotesque" }],
          majorMutations: [{ id: "m3", referenceId: "vile-deformity", name: "Vile Deformity" }],
        }}
        editable={false}
      />
    );

    const name = `View ${group}`;
    await user.click(findButtonNear(group, name));

    const dialog = within(screen.getByRole("dialog", { name }));
    expect(dialog.getByText(entryName)).toBeInTheDocument();
  });
});

describe("CorruptionPanel legacy free-text fallback", () => {
  it("shows legacy malignancy notes as a text field when malignancies is still the old string format", () => {
    render(<CorruptionWiring initial={{ points: 0, malignancies: "Some old malignancy notes" }} />);

    expect(screen.getAllByText("Legacy Malignancy Notes").length).toBeGreaterThanOrEqual(1);
  });
});
