import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { FormField } from "../../src/components/FormField";
import { Button } from "../../src/ui/buttons/Button";
import { DisclosureButton } from "../../src/ui/buttons/DisclosureButton";
import { Chip } from "../../src/ui/chips/Chip";
import { CheckboxRow } from "../../src/ui/forms/CheckboxRow";
import { EntryDetailLine } from "../../src/ui/EntryDetailLine";
import { QuantityControl } from "../../src/ui/QuantityControl";
import { uiUnderLabel } from "../../src/ui/styles/editableStyles";
import { uiGapBeside, uiGapPair } from "../../src/ui/styles/gapStyles";
import { uiFieldLabelGap } from "../../src/ui/styles/marginStyles";

const has = (value: string) => value.split(" ");

describe("shared gaps on the screens that use them", () => {
  it("gives a button, a chip and a disclosure button the pair gap between icon and word", () => {
    render(
      <>
        <Button>Save</Button>
        <Chip colour="slate">Chip</Chip>
        <DisclosureButton expanded={false} onClick={vi.fn()}>
          More
        </DisclosureButton>
      </>
    );

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(...has(uiGapPair));
    expect(screen.getByText("Chip")).toHaveClass(...has(uiGapPair));
    expect(screen.getByRole("button", { name: /More/ })).toHaveClass(...has(uiGapPair));
  });

  it("gives a labelled line and the quantity control the pair gap", () => {
    const { container: line } = render(<EntryDetailLine label="Rules" value="Text" />);
    const { container: counter } = render(
      <QuantityControl quantity={2} editable onUpdate={vi.fn()} />
    );

    expect(line.firstElementChild).toHaveClass(...has(uiGapPair));
    expect(counter.firstElementChild).toHaveClass(...has(uiGapPair));
  });

  it("gives the checkbox row the gap for a box beside its text", () => {
    render(
      <CheckboxRow checked={false} onChange={vi.fn()}>
        Keep this
      </CheckboxRow>
    );

    expect(screen.getByText("Keep this").closest("label")).toHaveClass(...has(uiGapBeside));
  });

  it("puts the field label gap on the form field's label and holds no gap of its own", () => {
    const { container } = render(<FormField label="Name" value="" onChange={vi.fn()} editable />);

    expect(screen.getByText("Name").closest("label")).toHaveClass(...has(uiFieldLabelGap));
    expect(screen.getByRole("textbox", { name: "Name" })).not.toHaveClass(...has(uiUnderLabel));
    expect(container.firstElementChild?.className).not.toMatch(/(?:^|\s)gap-/);
  });
});
