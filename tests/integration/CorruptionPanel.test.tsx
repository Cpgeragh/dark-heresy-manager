import { useState } from "react";
import { afterEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { FloatingSpot } from "../../src/ui/FloatingSpot";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { CorruptionPanel } from "../../src/mechanics/corruption/CorruptionPanel";
import { COUNTER_PATCH_OPTIONS } from "../../src/hooks/useOptimisticOverlay";
import { CORRUPTION_MALIGNANCIES } from "../../src/mechanics/corruption/corruptionReference";
import { getRoll1d10Modifiers } from "../../src/mechanics/corruption/rollModifierValues";
import type { CorruptionBlock } from "../../src/types/Character";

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
});

describe("CorruptionPanel tab switching", () => {
  it("switches the active tab across all three entry groups", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} />);

    const malignanciesTab = screen.getByRole("tab", { name: "Malignancies" });
    const minorTab = screen.getByRole("tab", { name: "Minor Mutations" });
    const majorTab = screen.getByRole("tab", { name: "Major Mutations" });
    expect(malignanciesTab).toHaveAttribute("aria-selected", "true");

    await user.click(minorTab);
    expect(minorTab).toHaveAttribute("aria-selected", "true");
    expect(malignanciesTab).toHaveAttribute("aria-selected", "false");

    await user.click(majorTab);
    expect(majorTab).toHaveAttribute("aria-selected", "true");
    expect(minorTab).toHaveAttribute("aria-selected", "false");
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

    await user.click(screen.getByRole("tab", { name: "Major Mutations" }));
    await user.click(screen.getAllByRole("button", { name: "Remove Extra eye" })[0]);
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

    await user.click(screen.getByRole("tab", { name: "Major Mutations" }));
    await user.click(screen.getAllByRole("button", { name: "Remove Extra eye" })[0]);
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

  it("shows a View Malignancies button that opens the picker in read-only mode", async () => {
    const user = userEvent.setup();
    render(<CorruptionWiring initial={{ points: 0, malignancies: [] }} editable={false} />);

    await user.click(findButtonNear("Malignancies", "View Malignancies"));

    expect(screen.getByRole("dialog", { name: "View Malignancies" })).toBeInTheDocument();
  });
});

describe("CorruptionPanel legacy free-text fallback", () => {
  it("shows legacy malignancy notes as a text field when malignancies is still the old string format", () => {
    render(<CorruptionWiring initial={{ points: 0, malignancies: "Some old malignancy notes" }} />);

    expect(screen.getAllByText("Legacy Malignancy Notes").length).toBeGreaterThanOrEqual(1);
  });
});

describe("CorruptionPanel floating button", () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("floats one button on a phone, from the open group, and none from the wide columns", () => {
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
    const { container } = render(
      <FloatingSpot>
        <CorruptionWiring initial={{ points: 0, malignancies: [] }} />
      </FloatingSpot>
    );

    const spot = container.lastElementChild as HTMLElement;
    expect(within(spot).getAllByRole("button")).toHaveLength(1);
  });
});
