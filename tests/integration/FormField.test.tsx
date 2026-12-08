import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormField } from "../../src/components/FormField";
import { colourMetadataLabelText } from "../../src/ui/styles/colourTokens";
import { uiUnderLabel } from "../../src/ui/styles/editableStyles";
import { uiFieldLabelGap } from "../../src/ui/styles/marginStyles";

describe("FormField", () => {
  it("puts the field label gap under the label and none on the box", () => {
    render(<FormField label="Display Name" value="" onChange={() => undefined} />);

    const label = screen.getByText("Display Name").closest("label")!;
    expect(label).toHaveClass(uiFieldLabelGap);
    expect(screen.getByRole("textbox", { name: "Display Name" })).not.toHaveClass(uiUnderLabel);
  });

  it("gives the multi-line box no gap of its own either", () => {
    render(<FormField label="Notes" type="textarea" value="" onChange={() => undefined} />);

    expect(screen.getByRole("textbox", { name: "Notes" })).not.toHaveClass(uiUnderLabel);
  });

  it("draws the label in the label blue", () => {
    render(<FormField label="Display Name" value="" onChange={() => undefined} />);

    expect(screen.getByText("Display Name").closest("label")).toHaveClass(colourMetadataLabelText);
  });

  it("keeps the tight gap above its description and its error line", () => {
    const { rerender } = render(
      <FormField
        label="Display Name"
        value=""
        onChange={() => undefined}
        description="Shown to GMs"
      />
    );
    expect(screen.getByText("Shown to GMs")).toHaveClass(uiUnderLabel);

    rerender(
      <FormField label="Display Name" value="" onChange={() => undefined} error="Required" />
    );
    expect(screen.getByRole("alert")).toHaveClass(uiUnderLabel);
  });

  it("asks the browser not to autofill single-line fields", () => {
    render(<FormField label="Character Name" value="" onChange={() => undefined} />);
    const input = screen.getByRole("textbox", { name: "Character Name" });
    expect(input).toHaveAttribute("autocomplete", "off");
    expect(input).toHaveAttribute("name", "field-character-name");
  });

  it("marks a required field on its label and on the control", () => {
    render(<FormField label="Display Name" value="" onChange={() => undefined} required />);

    const input = screen.getByRole("textbox", { name: "Display Name" });
    expect(input).toBeRequired();
    expect(screen.getByText("*")).toBeInTheDocument();
  });

  it("shows no required mark unless asked", () => {
    render(<FormField label="Inquisitor Name" value="" onChange={() => undefined} />);

    expect(screen.getByRole("textbox", { name: "Inquisitor Name" })).not.toBeRequired();
    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  it("takes the cursor and sets the phone capitals when asked", () => {
    render(
      <FormField
        label="Display Name"
        value=""
        onChange={() => undefined}
        autoFocus
        autoCapitalize="words"
      />
    );

    const input = screen.getByRole("textbox", { name: "Display Name" });
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("autocapitalize", "words");
  });

  it("applies the same settings to a multi-line field", () => {
    render(
      <FormField
        label="Notes"
        type="textarea"
        value=""
        onChange={() => undefined}
        required
        autoFocus
      />
    );

    const input = screen.getByRole("textbox", { name: "Notes" });
    expect(input).toBeRequired();
    expect(input).toHaveFocus();
  });

  it("asks the browser not to autofill multi-line fields", () => {
    render(<FormField label="Notes" type="textarea" value="" onChange={() => undefined} />);
    const input = screen.getByRole("textbox", { name: "Notes" });
    expect(input).toHaveAttribute("autocomplete", "off");
    expect(input).toHaveAttribute("name", "field-notes");
  });
});
