import { useState } from "react";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { FloatingSpot } from "../../src/ui/FloatingSpot";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { InsanityPanel } from "../../src/mechanics/insanity/InsanityPanel";
import { COUNTER_PATCH_OPTIONS } from "../../src/hooks/useOptimisticOverlay";
import type { InsanityBlock } from "../../src/types/Character";

function InsanityWiring({
  initial,
  editable = true,
}: {
  initial: InsanityBlock;
  editable?: boolean;
}) {
  const [insanity, setInsanity] = useState<InsanityBlock>(initial);
  return <InsanityPanel insanity={insanity} editable={editable} onUpdate={setInsanity} />;
}

function findButtonNear(labelText: string, buttonName: string): HTMLElement {
  return screen
    .getAllByRole("button", { name: buttonName })
    .find((btn) => btn.parentElement?.textContent?.includes(labelText))!;
}

describe("InsanityPanel points wiring", () => {
  it("updates the degree shown when the stepper crosses into a new band", async () => {
    const user = userEvent.setup();
    render(<InsanityWiring initial={{ points: 9, disorders: [] }} />);

    expect(screen.getByText("Stable")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Increase" }));

    expect(screen.getByText("Unsettled")).toBeInTheDocument();
    expect(screen.queryByText("Stable")).not.toBeInTheDocument();
  });

  it("shows the terminal message instead of thresholds at 100+ points", () => {
    render(<InsanityWiring initial={{ points: 100, disorders: [] }} />);
    expect(screen.getByText("Character retires from play")).toBeInTheDocument();
  });

  it("shows Chem Geld's acquisition point and its source in the Insanity Points pop-up", async () => {
    const user = userEvent.setup();
    render(
      <InsanityPanel
        insanity={{ points: 4, disorders: [] }}
        editable
        onUpdate={() => undefined}
        talents={{
          homeworld: "",
          talents: [{ uid: "c1", talentId: "chem-geld", name: "Chem Geld" }],
          traits: [],
        }}
      />
    );
    expect(screen.getByRole("button", { name: "Edit value, currently 5" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Show information about Insanity Point Adjustments" })
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Show information about Insanity Points" })
    );

    const dialog = within(screen.getByRole("dialog", { name: "Insanity Points" }));
    expect(dialog.getByText("Point Adjustments")).toBeInTheDocument();
    expect(dialog.getByText("Chem Geld (Talent): +1")).toBeInTheDocument();
    expect(dialog.getByText("Degree of Madness")).toBeInTheDocument();
  });
});

describe("InsanityPanel on mobile", () => {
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

  it("opens on Status and switches to the Temporary Trauma and Disorders lists", async () => {
    const user = userEvent.setup();
    render(<InsanityWiring initial={{ points: 0, disorders: [] }} />);

    const statusTab = screen.getByRole("tab", { name: "Status" });
    const traumaTab = screen.getByRole("tab", { name: "Temporary Trauma" });
    const disordersTab = screen.getByRole("tab", { name: "Disorders" });
    expect(statusTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Edit value, currently 0" })).toBeInTheDocument();

    await user.click(traumaTab);
    expect(traumaTab).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: "Increase" })).not.toBeInTheDocument();

    await user.click(disordersTab);

    expect(disordersTab).toHaveAttribute("aria-selected", "true");
    expect(traumaTab).toHaveAttribute("aria-selected", "false");
  });

  it("floats the active group's action without repeating the tab heading", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <FloatingSpot>
        <InsanityWiring initial={{ points: 0, disorders: [] }} />
      </FloatingSpot>
    );

    const spot = container.lastElementChild as HTMLElement;
    expect(within(spot).queryByRole("button")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Temporary Trauma" }));

    expect(within(spot).getByRole("button", { name: "Add Trauma" })).toBeInTheDocument();
    const panel = screen.getByRole("tabpanel", { name: "Temporary Trauma" });
    expect(
      within(panel).queryByRole("heading", { name: "Temporary Trauma" })
    ).not.toBeInTheDocument();
  });
});

describe("InsanityPanel picker wiring", () => {
  it("opens the Disorder picker from the Disorders + Add button", async () => {
    const user = userEvent.setup();
    render(<InsanityWiring initial={{ points: 0, disorders: [] }} />);

    await user.click(findButtonNear("Disorders", "Add Disorder"));

    expect(screen.getByRole("dialog", { name: "Add Disorder" })).toBeInTheDocument();
  });

  it("opens the Trauma picker from the Temporary Trauma + Add button", async () => {
    const user = userEvent.setup();
    render(<InsanityWiring initial={{ points: 0, disorders: [] }} />);

    await user.click(findButtonNear("Temporary Trauma", "Add Trauma"));

    expect(screen.getByRole("dialog", { name: "Add Trauma" })).toBeInTheDocument();
  });
});

describe("InsanityPanel editable=false", () => {
  it("hides Add/Remove actions and disables the stepper", () => {
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Minor",
            },
          ],
        }}
        editable={false}
      />
    );

    expect(screen.queryByRole("button", { name: "Add Disorder" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Trauma" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Increase" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(screen.getByRole("button", { name: "Decrease" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("includes already recorded entries in View Disorders", async () => {
    const user = userEvent.setup();
    render(
      <InsanityWiring
        initial={{
          points: 0,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Minor",
            },
          ],
        }}
        editable={false}
      />
    );

    await user.click(findButtonNear("Disorders", "View Disorders"));

    const dialog = within(screen.getByRole("dialog", { name: "View Disorders" }));
    expect(dialog.getByText("Fear of the Dead")).toBeInTheDocument();
  });

  it("includes already recorded entries in View Temporary Trauma", async () => {
    const user = userEvent.setup();
    render(
      <InsanityWiring
        initial={{
          points: 0,
          disorders: [],
          currentTrauma: [
            { id: "t1", referenceId: "01-40", roll: "01-40", name: "Withdrawn and Quiet" },
          ],
        }}
        editable={false}
      />
    );

    await user.click(findButtonNear("Temporary Trauma", "View Temporary Trauma"));

    const dialog = within(screen.getByRole("dialog", { name: "View Temporary Trauma" }));
    expect(dialog.getByText("Withdrawn and Quiet")).toBeInTheDocument();
  });
});

describe("InsanityPanel disorder severity escalation", () => {
  it("escalates a disorder to the next severity tier", async () => {
    const user = userEvent.setup();
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Minor",
            },
          ],
        }}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Escalate to Severe" })[0]);

    expect(screen.getByRole("dialog", { name: "Escalate to Severe" })).toBeInTheDocument();
    expect(screen.getByText("Escalate Fear of the Dead to Severe?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Escalate" }));

    expect(screen.getAllByText("Severe").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Escalate to Acute" }).length).toBeGreaterThan(0);
  });

  describe("escalation save", () => {
    const disorder: InsanityBlock = {
      points: 20,
      disorders: [
        {
          id: "d1",
          referenceId: "phobia-fear-of-the-dead",
          type: "Phobia",
          name: "Fear of the Dead",
          severity: "Minor",
        },
      ],
    };

    function renderWithPendingSave() {
      let settle: (saved: boolean) => void = () => undefined;
      const onUpdate = vi.fn(
        () =>
          new Promise<boolean>((resolve) => {
            settle = resolve;
          })
      );
      render(<InsanityPanel insanity={disorder} editable onUpdate={onUpdate} />);
      return { settle: (saved: boolean) => settle(saved) };
    }

    it("keeps the window open while the save is pending and closes it once saved", async () => {
      const user = userEvent.setup();
      const { settle } = renderWithPendingSave();

      await user.click(screen.getAllByRole("button", { name: "Escalate to Severe" })[0]);
      await user.click(screen.getByRole("button", { name: "Escalate" }));

      expect(screen.getByRole("dialog", { name: "Escalate to Severe" })).toBeInTheDocument();

      await act(async () => settle(true));

      expect(screen.queryByRole("dialog", { name: "Escalate to Severe" })).not.toBeInTheDocument();
    });

    it("keeps the window open when the save is refused", async () => {
      const user = userEvent.setup();
      const { settle } = renderWithPendingSave();

      await user.click(screen.getAllByRole("button", { name: "Escalate to Severe" })[0]);
      await user.click(screen.getByRole("button", { name: "Escalate" }));
      await act(async () => settle(false));

      expect(screen.getByRole("dialog", { name: "Escalate to Severe" })).toBeInTheDocument();
    });
  });

  it("cancels an escalation without changing severity", async () => {
    const user = userEvent.setup();
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Minor",
            },
          ],
        }}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Escalate to Severe" })[0]);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog", { name: "Escalate to Severe" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Escalate to Severe" }).length).toBeGreaterThan(0);
  });

  it("hides the escalate button once a disorder is at its highest severity", () => {
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Acute",
            },
          ],
        }}
      />
    );

    expect(screen.queryByRole("button", { name: /Escalate/ })).not.toBeInTheDocument();
  });

  it("caps a disorder type with no Acute tier at Severe", () => {
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              type: "Horrific Nightmares",
              name: "Recurring Dream",
              severity: "Severe",
              custom: true,
            },
          ],
        }}
      />
    );

    expect(screen.queryByRole("button", { name: /Escalate/ })).not.toBeInTheDocument();
  });

  it("offers only an escalate to Acute for The Flesh is Weak, which has no Minor tier", () => {
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "flesh-is-weak",
              type: "The Flesh is Weak",
              name: "The Flesh is Weak",
              severity: "Severe",
            },
          ],
        }}
      />
    );

    expect(screen.getAllByRole("button", { name: "Escalate to Acute" }).length).toBeGreaterThan(0);
  });

  it("hides the escalate button in read-only mode", () => {
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Minor",
            },
          ],
        }}
        editable={false}
      />
    );

    expect(screen.queryByRole("button", { name: /Escalate/ })).not.toBeInTheDocument();
  });
});

describe("InsanityPanel removal confirmation", () => {
  it("arms a confirm step on a disorder instead of removing immediately", async () => {
    const user = userEvent.setup();
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Minor",
            },
          ],
        }}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Fear of the Dead" })[0]);

    expect(screen.getByRole("dialog", { name: "Remove Disorder" })).toBeInTheDocument();
    expect(screen.getByText("Remove Fear of the Dead from this character?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.queryByText("Fear of the Dead", { selector: "span" })).not.toBeInTheDocument();
  });

  it("cancels a disorder removal without changing it", async () => {
    const user = userEvent.setup();
    render(
      <InsanityWiring
        initial={{
          points: 20,
          disorders: [
            {
              id: "d1",
              referenceId: "phobia-fear-of-the-dead",
              type: "Phobia",
              name: "Fear of the Dead",
              severity: "Minor",
            },
          ],
        }}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Fear of the Dead" })[0]);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog", { name: "Remove Disorder" })).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Remove Fear of the Dead" }).length
    ).toBeGreaterThan(0);
  });

  it("arms a confirm step on a trauma and removes only after confirming", async () => {
    const user = userEvent.setup();
    render(
      <InsanityWiring
        initial={{
          points: 0,
          disorders: [],
          currentTrauma: [
            { id: "t1", referenceId: "01-40", roll: "01-40", name: "Withdrawn and Quiet" },
          ],
        }}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Withdrawn and Quiet" })[0]);

    expect(screen.getByRole("dialog", { name: "Remove Trauma" })).toBeInTheDocument();
    expect(screen.getByText("Remove Withdrawn and Quiet from this character?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.queryByText("Withdrawn and Quiet", { selector: "span" })).not.toBeInTheDocument();
  });
});

describe("InsanityPanel optimistic saves", () => {
  const disorder = {
    id: "d1",
    referenceId: "phobia-fear-of-the-dead",
    type: "Phobia" as const,
    name: "Fear of the Dead",
    severity: "Minor" as const,
  };

  function renderPanel(insanity: InsanityBlock) {
    const onUpdate = vi.fn();
    render(<InsanityPanel insanity={insanity} editable onUpdate={onUpdate} />);
    return onUpdate;
  }

  it("waits for the server when a disorder is removed", async () => {
    const user = userEvent.setup();
    const onUpdate = renderPanel({ points: 20, disorders: [disorder] });

    await user.click(screen.getAllByRole("button", { name: "Remove Fear of the Dead" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ disorders: [] }));
  });

  it("waits for the server when a disorder is escalated", async () => {
    const user = userEvent.setup();
    const onUpdate = renderPanel({ points: 20, disorders: [disorder] });

    await user.click(screen.getAllByRole("button", { name: "Escalate to Severe" })[0]);
    await user.click(screen.getByRole("button", { name: "Escalate" }));

    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ disorders: [expect.objectContaining({ severity: "Severe" })] })
    );
    expect(onUpdate.mock.calls[0]).toHaveLength(1);
  });

  it("waits for the server when a trauma is removed", async () => {
    const user = userEvent.setup();
    const onUpdate = renderPanel({
      points: 0,
      disorders: [],
      currentTrauma: [
        { id: "t1", referenceId: "01-40", roll: "01-40", name: "Withdrawn and Quiet" },
      ],
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Withdrawn and Quiet" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ currentTrauma: [] }));
  });

  it("keeps the Remove pop-up open when removing a disorder is refused", async () => {
    const user = userEvent.setup();
    const onUpdate = renderPanel({ points: 20, disorders: [disorder] });
    onUpdate.mockResolvedValue(false);

    await user.click(screen.getAllByRole("button", { name: "Remove Fear of the Dead" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the Remove pop-up open when removing a trauma is refused", async () => {
    const user = userEvent.setup();
    const onUpdate = renderPanel({
      points: 0,
      disorders: [],
      currentTrauma: [
        { id: "t1", referenceId: "01-40", roll: "01-40", name: "Withdrawn and Quiet" },
      ],
    });
    onUpdate.mockResolvedValue(false);

    await user.click(screen.getAllByRole("button", { name: "Remove Withdrawn and Quiet" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("groups the points change into an instant counter save", async () => {
    const user = userEvent.setup();
    const onUpdate = renderPanel({ points: 9, disorders: [] });

    await user.click(screen.getByRole("button", { name: "Increase" }));

    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ points: 10 }),
      COUNTER_PATCH_OPTIONS
    );
  });
});

describe("InsanityPanel legacy free-text fallback", () => {
  it("shows legacy disorder notes as a text field when disorders is still the old string format", () => {
    render(<InsanityWiring initial={{ points: 0, disorders: "Some old disorder notes" }} />);

    expect(screen.getAllByText("Legacy Disorder Notes").length).toBeGreaterThanOrEqual(1);
  });
});
