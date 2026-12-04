import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormField } from "../../src/components/FormField";

describe("FormField", () => {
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
