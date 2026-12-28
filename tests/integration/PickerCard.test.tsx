// tests/integration/PickerCard.test.tsx
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import { PickerList } from "../../src/ui/pickers/PickerModal";
import { PickerCard } from "../../src/ui/pickers/PickerCard";
import { AccordionCard } from "../../src/ui/AccordionCard";
import { uiDividedRowList, uiRoundedDividedSurface } from "../../src/ui/styles/editableStyles";
import { uiPickerListPadding } from "../../src/ui/styles/paddingStyles";

describe("PickerCard", () => {
  it("draws the shared borderless row with the name and no chevron", () => {
    render(<PickerCard name="Bolt pistol" onSelect={vi.fn()} />);

    const button = screen.getByRole("button", { name: "Bolt pistol" });
    const card = button.parentElement?.parentElement as HTMLElement;
    expect(card).toHaveClass(...uiRoundedDividedSurface.split(" "));
    expect(card).not.toHaveClass("border");
    expect(screen.getByText("Bolt pistol")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Expand / })).not.toBeInTheDocument();
  });

  it("shows its chips and lines straight away, with nothing to open", () => {
    render(
      <PickerCard name="Bolt pistol" onSelect={vi.fn()} chips={<span>Chip text</span>}>
        <p>Line text</p>
      </PickerCard>
    );

    expect(screen.getByText("Chip text")).toBeInTheDocument();
    expect(screen.getByText("Line text")).toBeInTheDocument();
  });

  it("chooses on a tap anywhere on the card", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<PickerCard name="Bolt pistol" onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: "Bolt pistol" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("uses the select label as the accessible name when one is given", () => {
    render(<PickerCard name="Bolt pistol" selectLabel="Pistol route" onSelect={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Pistol route" })).toBeInTheDocument();
  });

  it("shows the forward arrow only when choosing opens another screen", () => {
    const { rerender } = render(<PickerCard name="Bolt pistol" onSelect={vi.fn()} />);
    expect(document.querySelector("svg")).toBeNull();

    rerender(<PickerCard name="Bolt pistol" opensScreen onSelect={vi.fn()} />);
    expect(document.querySelector("svg")).not.toBeNull();
  });

  it("sets aria-pressed only for a card that is chosen or not chosen", () => {
    render(
      <>
        <PickerCard name="Chosen" selected onSelect={vi.fn()} />
        <PickerCard name="Not chosen" selected={false} onSelect={vi.fn()} />
        <PickerCard name="Acts" onSelect={vi.fn()} />
      </>
    );

    expect(screen.getByRole("button", { name: "Chosen" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Not chosen" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(screen.getByRole("button", { name: "Acts" })).not.toHaveAttribute("aria-pressed");
  });

  it("highlights the card that is chosen", () => {
    render(
      <>
        <PickerCard name="Chosen" selected onSelect={vi.fn()} />
        <PickerCard name="Not chosen" selected={false} onSelect={vi.fn()} />
      </>
    );

    const chosen = screen.getByRole("button", { name: "Chosen" }).parentElement?.parentElement;
    const other = screen.getByRole("button", { name: "Not chosen" }).parentElement?.parentElement;
    expect(chosen).toHaveClass("!bg-slate-800");
    expect(other).not.toHaveClass("!bg-slate-800");
  });

  it("only displays, with no select button, when there is no handler", () => {
    render(<PickerCard name="Bolt pistol" chips={<span>Chip text</span>} />);

    expect(screen.queryByRole("button", { name: "Bolt pistol" })).not.toBeInTheDocument();
    expect(screen.getByText("Bolt pistol")).toBeInTheDocument();
    expect(screen.getByText("Chip text")).toBeInTheDocument();
  });

  it("dims a disabled card and offers no way to choose it", () => {
    render(<PickerCard name="Bolt pistol" disabled onSelect={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Bolt pistol" })).not.toBeInTheDocument();
    expect(screen.getByText("Bolt pistol").closest(".overflow-hidden")).toHaveClass("opacity-60");
  });

  it("shows the information icon without choosing the card", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <PickerCard
        name="Frag Grenade"
        infoTitle="Frag Grenade"
        information="Blast radius."
        onSelect={onSelect}
      />
    );

    await user.click(screen.getByRole("button", { name: "Show information about Frag Grenade" }));

    expect(screen.getByText("Blast radius.")).toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows the empty message in the information window when nothing is recorded", async () => {
    const user = userEvent.setup();
    render(<PickerCard name="Frag Grenade" infoTitle="Frag Grenade" onSelect={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Show information about Frag Grenade" }));

    expect(screen.getByText("No description recorded.")).toBeInTheDocument();
  });

  it("shows the status word of a custom item and any other badges after the name", () => {
    render(
      <PickerCard
        name="Frag Grenade"
        status="draft"
        badges={<span>Extra</span>}
        onSelect={vi.fn()}
      />
    );

    expect(screen.getByText("draft")).toBeInTheDocument();
    expect(screen.getByText("Extra")).toBeInTheDocument();
  });

  it("shows a spinner and ignores taps while a promise-returning handler is pending", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onSelect = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    render(<PickerCard name="Bolt pistol" onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: "Bolt pistol" }));
    const busy = screen.getByRole("button", { name: "Bolt pistol" });
    expect(busy).toHaveAttribute("aria-busy", "true");
    expect(busy).toBeDisabled();
    expect(document.querySelector("span[aria-hidden='true']")).not.toBeNull();
    await user.click(busy);
    expect(onSelect).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    const recovered = screen.getByRole("button", { name: "Bolt pistol" });
    expect(recovered).not.toHaveAttribute("aria-busy");
  });

  it("does not go busy when the handler returns nothing", async () => {
    const user = userEvent.setup();
    render(<PickerCard name="Bolt pistol" onSelect={() => undefined} />);

    await user.click(screen.getByRole("button", { name: "Bolt pistol" }));

    expect(screen.getByRole("button", { name: "Bolt pistol" })).not.toHaveAttribute("aria-busy");
  });
});

describe("PickerList", () => {
  it("stacks its cards with spacing and padding and passes extra attributes through", () => {
    render(
      <PickerList data-testid="list" className="extra">
        <PickerCard name="One" onSelect={vi.fn()} />
        <PickerCard name="Two" onSelect={vi.fn()} />
      </PickerList>
    );

    expect(screen.getByTestId("list")).toHaveClass(
      ...uiDividedRowList.split(" "),
      ...uiPickerListPadding.split(" "),
      "extra"
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("uses the same row surface for expandable options in the picker", () => {
    render(
      <PickerList>
        <AccordionCard name="Example" label="Example" expanded onToggle={vi.fn()}>
          <p>Details</p>
        </AccordionCard>
      </PickerList>
    );
    const card = screen.getByRole("button", { name: "Collapse Example details" }).parentElement
      ?.parentElement;
    expect(card).toHaveClass(...uiRoundedDividedSurface.split(" "));
    expect(card).not.toHaveClass("border");
    expect(screen.getByText("Details")).toBeInTheDocument();
  });
});
